/**
 * Malzeme kaynak dosyalarından uygulamanın okuduğu malzeme verisini üretir.
 *
 *   data/ingredients/src/*.txt + data/usda/foods.json  →  src/data/ingredients.json
 *                                                       →  data/ingredients/report.md
 *
 * Kullanım: node scripts/build-ingredients.ts   (veya: npm run build:ingredients)
 *
 * Kaynak satır biçimi:
 *   @aisle <reyon>
 *   [~]<usdaFdcId> | <Türkçe ad> | <TL/kg> | <+etiket -etiket ...>
 *
 * Alerjenler ve içerik etiketleri anahtar kelimelerle bulunur:
 *   - Türkçe ad her zaman taranır.
 *   - USDA açıklaması alerjenler için her zaman, içerik etiketleri (et, domuz, alkol...)
 *     için yalnız birebir eşleşmede (~ yoksa) taranır. Yaklaşık eşleşmede USDA kaydı başka bir
 *     ürünü anlatıyor olabilir (örn. sucuk ≈ domuz sosisi).
 *   - Birebir eşleşmede USDA kategorisi de kullanılır (Sığır, Kümes hayvanı, Domuz...).
 *   - Satırdaki `+etiket` ekler, `-etiket` siler. Bunlar en son uygulanır.
 * Tüm sonuçlar gözden geçirilmek üzere report.md'ye yazılır.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  AISLES,
  ALLERGENS,
  CONTENT_TAGS,
  type Aisle,
  type Allergen,
  type ContentTag,
  type Ingredient,
  type IngredientsFile,
  type Nutrients,
} from '../src/data/types.ts';
import { jsonLines, slugify } from './lib/text.ts';

const SRC_DIR = 'data/ingredients/src';
const USDA_FILE = 'data/usda/foods.json';
const OUT_FILE = 'src/data/ingredients.json';
const REPORT_FILE = 'data/ingredients/report.md';
const PRICE_MONTH = '2026-12';

type Label = Allergen | ContentTag;
const LABELS: readonly Label[] = [...ALLERGENS, ...CONTENT_TAGS];

type UsdaFood = {
  fdcId: number;
  description: string;
  categoryId: string;
  per100g: Partial<Nutrients> & { kcal: number; protein: number };
  portions: { label: string; grams: number }[];
};

// ---------------------------------------------------------------------------
// Anahtar kelime kuralları
// ---------------------------------------------------------------------------

/**
 * Her desen bir RegExp parçasıdır. Solunda harf olmamalı (kelime başı); `$` ile biterse
 * sağında da harf olmamalı (tam kelime). Türkçe ekler yüzünden çoğu desen kelime başıdır:
 * "peynir" → "peynirli", "peyniri".
 * `not` desenleri eşleşmeden önce metinden silinir (örn. "hindistan cevizi" ceviz değildir).
 */
type Rule = {
  tr?: string[];
  trNot?: string[];
  en?: string[];
  enNot?: string[];
  /** Türkçe ad bununla eşleşirse USDA açıklamasına bakılmaz (örn. "Hindi jambon" domuz değildir). */
  guard?: string;
};

const RULES: Partial<Record<Label, Rule>> = {
  sut: {
    tr: ['süt', 'peynir', 'yoğurt', 'yogurt', 'ayran', 'kefir', 'tereyağ', 'kaymak', 'krema', 'labne', 'lor$',
      'kaşar', 'dondurma', 'muhallebi', 'mozzarella', 'parmesan', 'ricotta', 'mascarpone', 'çökelek', 'tulum$',
      'hellim', 'cheddar', 'gouda', 'brie$', 'camembert', 'rokfor', 'feta$', 'whey', 'kazein', 'ghee', 'sade yağ',
      'kazandibi', 'puding', 'keşkül', 'güllaç', 'trileçe', 'cheesecake', 'profiterol', 'ekler$', 'beşamel',
      'milkshake', 'latte$', 'kapuçino', 'cappuccino', 'paneer', 'burrata', 'halloumi'],
    trNot: ['hindistan ?cevizi (sütü|kreması)', '(badem|soya|yulaf|pirinç|fındık|kaju|bitkisel) (sütü|kreması|yoğurdu|peyniri)',
      'süt otu', 'sütlüce', 'süte katılan', 'tereyağlı marul'],
    en: ['milk', 'cheese', 'yogurt', 'butter$', 'buttermilk', 'cream$', 'creams$', 'creamed', 'whey', 'casein', 'dairy', 'ghee', 'custard',
      'pudding', 'kefir', 'cheesecake', 'eggnog', 'latte', 'cappuccino', 'mocha', 'ice cream'],
    enNot: ['(peanut|almond|cashew|nut|seed|sesame|cocoa|apple|shea|sunflower) butter', 'butter ?beans?', 'butternut',
      'butterhead', 'coconut (milk|cream)', 'soy ?milk', 'soymilk', '(almond|rice|oat|cashew|hemp) milk',
      'imitation', 'non-?dairy', 'nondairy', 'dairy-free', 'cream of (tartar|wheat|rice)', 'cream[- ]style',
      'creamed corn', 'cream substitute', 'coffee whitener', 'vegan', 'milkfish', 'soy (yogurt|cheese)',
      'milk-free', 'without milk', 'cream soda', 'cream cracker', 'bread and butter', 'marshmallow cream'],
  },
  yumurta: {
    tr: ['yumurta', 'mayonez', 'beze$', 'omlet', 'menemen', 'erişte', 'krep', 'pankek', 'waffle', 'kek$', 'keki$',
      'pandispanya', 'kurabiye', 'börek', 'poğaça', 'tiramisu', 'sufle', 'aioli', 'profiterol', 'ekler$', 'brioche',
      'çılbır'],
    trNot: ['yumurtasız', 'balık yumurta\\S*', 'kek (unu|baharatı)', 'pankek şurubu', '\\S*börek (yufkası|unu)',
      '\\(böreklik\\)', 'pirinç keki'],
    en: ['eggs?$', 'omelet', 'omelette', 'mayonnaise', 'meringue', 'custard', 'eggnog', 'french toast', 'quiche',
      'waffles?$', 'pancakes?$', 'crepes?$', 'souffl', 'hollandaise', 'brioche', 'challah', 'cake', 'cakes$',
      'cupcake', 'cheesecake', 'cookies?$', 'muffins?$', 'doughnuts?$', 'brownies?$', 'eclair', 'cream puff',
      'tiramisu', 'aioli', 'egg ?noodles?'],
    enNot: ['eggless', 'egg-free', 'without eggs?', 'vegan', 'eggplant', '(rice|corn|popcorn|fish) cakes?'],
  },
  gluten: {
    tr: ['un$', 'buğday', 'ekmek', 'makarna', 'erişte', 'şehriye', 'bulgur', 'irmik', 'kuskus',
      'arpa$', 'arpası', 'çavdar', 'yulaf', 'lavaş', 'yufka', 'simit', 'poğaça', 'börek', 'pide', 'baklava', 'kadayıf',
      'kek$', 'keki$', 'kurabiye', 'bisküvi', 'galeta', 'kraker', 'gofret', 'mantı', 'lahmacun', 'bira$', 'birası',
      'malt$', 'maltlı', 'seitan', 'firik', 'tarhana', 'gözleme', 'pizza', 'sandviç', 'hamburger', 'burger',
      'krep', 'pankek', 'waffle', 'kruvasan', 'croissant', 'bagel', 'muffin', 'donut', 'çörek$', 'çöreği', 'açma$',
      'pişi$', 'katmer', 'içli köfte', 'kısır', 'çiğ köfte', 'tulumba', 'lokma$', 'revani', 'şekerpare', 'panko', 'pane$', 'tortilla', 'tost$', 'spagetti',
      'lazanya', 'noodle', 'ramen', 'udon', 'kepek', 'müsli', 'granola', 'gevrek', 'soya sosu', 'güllaç', 'siyez',
      'kavılca', 'kamut', 'spelt', 'külah', 'pandispanya', 'tiramisu', 'brioche', 'profiterol', 'ekler$',
      'kete$', 'bazlama', 'gnocchi', 'beşamel', 'eriştesi', 'pastası', 'yaş pasta', 'pasta$'],
    trNot: ['.*glutensiz.*', '.*patlağı.*', '(mısır|pirinç|mercimek|nohut) (tortilla|makarna|eriştesi|eriste|noodle|krakeri|galetası|gevreği)\\S*',
      'mısır galetası', 'mısır tortilla\\S*', 'tortilla, mısır', 'mısır cipsi.*', 'pirinç kepeği', 'tortilla cipsi',
      '(domates|biber) pastası', 'pasta kreması\\S*', 'karides kraker\\S*', 'kek baharatı', 'pankek şurubu',
      'çörek ?otu\\S*', '(makarna|pizza) (sos|peynir)\\S*', 'spagetti kabağ\\S*', 'cam şehriye\\S*',
      'soya şehriye\\S*', 'kök birası', 'pirinç keki', 'burger köfte\\S*', 'tostada'],
    guard: '(pirinç|mısır|nohut|badem|fındık|fıstık|karabuğday|hindistan cevizi|patates|tapyoka|mercimek|kestane|keçiboynuzu|muz|amarant|ararot|darı|kinoa|manyok|sorgum|soya|teff|bezelye|maş) unu|tahin|susam',
    en: ['wheat', 'flour', 'breads?$', 'cornbread', 'gingerbread', 'shortbread', 'pasta', 'macaroni', 'spaghetti',
      'noodles?$', 'couscous', 'bulgur', 'semolina', 'barley', 'rye$', 'oats?$', 'oatmeal', 'oat bran', 'malt', 'beer',
      'seitan', 'crackers?$', 'biscuits?$', 'cake', 'cakes$', 'pancakes?$', 'cupcake', 'cheesecake', 'shortcake',
      'coffeecake', 'cookies?$', 'pastry', 'pastries', 'pies?$', 'croissant', 'bagel', 'muffin', 'doughnut', 'pretzel',
      'pizza', 'waffle', 'tortillas?$', 'breaded', 'batter', 'dumpling', 'wonton', 'buns?$', 'rolls?$', 'sandwich',
      'burger', 'hamburger', 'cheeseburger', 'toast$', 'crouton', 'granola', 'bran$', 'farina', 'spelt', 'triticale',
      'kamut', 'graham', 'matzo', 'pita$', 'focaccia', 'brioche', 'stuffing', 'teriyaki', 'durum', 'udon', 'ramen',
      'gnocchi', 'lasagna', 'ravioli', 'tortellini', 'biscotti', 'brownie', 'eclair', 'cream puff', 'phyllo', 'filo$',
      'strudel', 'baklava', 'churro', 'empanada', 'burrito', 'shoyu', 'soy sauce made from soy and wheat',
      'egg ?noodles?', 'muesli', 'tiramisu', 'cracker'],
    enNot: ['buckwheat', '(rice|corn|potato|soy|soya|peanut|chickpea|almond|coconut|arrowroot|cassava|tapioca|sorghum|millet|teff|quinoa|amaranth|carob|lupin|bean|pea|lentil|sesame|sunflower|banana|hazelnut|walnut|acorn|mesquite|masa) (flour|meal|bran|starch)',
      'masa harina', 'tapioca', 'arrowroot', 'gluten-free', 'rice (noodles?|cakes?|crackers?|pasta|paper)',
      'corn tortillas?', 'tortillas?, (ready-to-bake or -fry, )?corn', 'tortilla chips', 'corn chips', 'tamari',
      'wheat-free', 'breadfruit', 'sweetbreads?', 'corn bran', 'rice bran', 'oat milk', 'root beer', 'ginger beer',
      'birch beer', 'bread and butter', 'pie (fillings?|mix)', 'shrimp crackers?', 'glass noodles', 'maltodextrin', 'maltitol', 'maltose', 'cellophane noodles', 'potato pancakes?', 'fish cakes?'],
  },
  'yer-fistigi': {
    tr: ['yer ?fıstı', 'yerfıstı', 'fıstık ezmesi', 'fıstık yağı', 'satay'],
    trNot: ['antep fıstığı ezmesi', 'fıstık ezmesi \\(antep\\)'],
    en: ['peanuts?', 'groundnuts?', 'satay'],
  },
  kuruyemis: {
    tr: ['badem', 'acıbadem', 'ceviz', 'fındık', 'kaju', 'antep fıstı', 'şam fıstı', 'fıstık$', 'fıstıklı', 'pekan',
      'makadamya', 'çam fıstı', 'brezilya cevizi', 'pralin', 'nutella', 'baklava$', 'baklavası', 'marzipan', 'pesto', 'cevizli',
      'bademli', 'fındıklı', 'kuruyemiş'],
    trNot: ['hindistan ?ceviz\\S*', 'yer ?fıstı\\S*', 'yerfıstı\\S*', 'fıstık (ezme|sos|un|yağ)\\S*', 'muskat\\S*'],
    en: ['almonds?', 'walnuts?', 'hazelnuts?', 'filberts?', 'cashews?', 'pistachios?', 'pecans?', 'macadamia',
      'brazil ?nuts?', 'brazilnuts?', 'pine ?nuts?', 'pinyon', 'pignolia', 'praline', 'marzipan', 'nougat',
      'gianduja', 'nutella', 'pesto', 'mixed nuts', 'baklava$'],
    enNot: ['coconut', 'nutmeg', 'water ?chestnut', 'butternut', 'almond milk'],
  },
  soya: {
    tr: ['soya', 'soy$', 'tofu', 'edamame', 'miso', 'tempeh', 'tamari$', 'natto', 'teriyaki', 'yuba'],
    trNot: ['soya yağı'],
    guard: 'demirhindi',
    en: ['soy', 'soya', 'soybeans?', 'tofu', 'edamame', 'miso', 'tempeh', 'tamari$', 'natto', 'yuba', 'teriyaki',
      'okara', 'textured vegetable protein'],
    enNot: ['oil, soybean', 'soybean oil', 'soy(bean)? lecithin'],
  },
  balik: {
    tr: ['balık', 'balığı', 'alabalık', 'somon', 'levrek', 'levreğ', 'akya$', 'kraça', 'lagos', 'orfoz', 'çipura', 'hamsi', 'sardalya', 'sardalye', 'uskumru',
      'palamut', 'lüfer', 'mezgit', 'istavrit', 'kalkan', 'barbun$', 'barbunu$', 'havyar', 'lakerda', 'çiroz',
      'orkinos', 'morina', 'tilapya', 'pangasius', 'sazan', 'kefal', 'ringa', 'ançüez', 'torik', 'kolyoz', 'tirsi',
      'zargana', 'kılıç', 'mercan$', 'surimi', 'worcestershire', 'tarama', 'ton$', 'tonbalığı',
      'somonlu', 'trança', 'sudak', 'lahoz', 'fangri', 'sinarit', 'karagöz', 'izmarit',
      'bonito', 'anşuvez', 'balıklı'],
    trNot: ['mürekkep balığı', 'balık yağı kapsülü', 'yengeç çubuğu', 'gümüş folyo'],
    en: ['fish', 'salmon', 'tuna', 'cod$', 'codfish', 'trout', 'sardines?', 'anchov', 'mackerel', 'herring',
      'halibut', 'tilapia', 'haddock', 'pollock', 'bass$', 'carp$', 'catfish', 'flounder', 'sole$', 'swordfish',
      'snapper', 'perch$', 'pike$', 'whitefish', 'roe$', 'caviar', 'surimi', 'bream', 'mullet', 'turbot', 'bluefish',
      'whiting', 'hake', 'pompano', 'sturgeon', 'eel$', 'shad$', 'smelt', 'grouper', 'mahimahi', 'monkfish', 'roughy',
      'rockfish', 'sablefish', 'croaker', 'dolphinfish', 'lingcod', 'milkfish', 'worcestershire', 'lox$',
      'gefilte', 'kipper', 'bonito', 'barramundi', 'branzino', 'pangasius', 'basa$', 'tilefish', 'butterfish',
      'wolffish', 'burbot', 'scup$'],
  },
  'kabuklu-deniz': {
    tr: ['karides', 'yengeç', 'ıstakoz', 'istakoz', 'midye', 'istiridye', 'tarak$', 'deniz tarağı', 'kalamar',
      'ahtapot', 'mürekkep balığı', 'salyangoz', 'kerevit', 'deniz ürün', 'deniz mahsul', 'langust', 'deniz kestanesi'],
    trNot: ['istiridye mantarı', 'mantar, (kral )?istiridye'],
    en: ['shrimp', 'prawns?', 'crab', 'lobster', 'crayfish', 'crawfish', 'langoustine', 'clams?$', 'mussels?',
      'oysters?', 'scallops?', 'squid', 'octopus', 'calamari', 'cuttlefish', 'snails?$', 'escargot', 'whelk',
      'abalone', 'conch', 'shellfish', 'krill', 'sea urchin', 'periwinkle', 'mollusks?', 'crustaceans?'],
    enNot: ['oyster mushrooms?', 'crab ?apples?', 'mushrooms, oyster', 'oyster crackers?', 'crackers, .*oyster'],
  },
  susam: {
    tr: ['susam', 'tahin', 'simit', 'humus', 'gomasio', 'zahter', 'zaatar', 'halva'],
    en: ['sesame', 'tahini', 'tahina', 'halvah', 'halva', 'hummus', 'gomasio', "za'?atar"],
  },
  kereviz: {
    tr: ['kereviz'],
    en: ['celery', 'celeriac'],
  },
  hardal: {
    tr: ['hardal'],
    en: ['mustard'],
    enNot: ['mustard spinach'],
  },
  misir: {
    tr: ['mısır', 'polenta', 'popcorn', 'nachos', 'tortilla cipsi', 'kornflex', 'corn ?flakes'],
    en: ['corns?$', 'maize', 'cornmeal', 'cornstarch', 'corn ?starch', 'polenta', 'grits', 'hominy', 'popcorn',
      'masa$', 'tortilla chips', 'corn ?chips', 'corn ?flakes', 'corn syrup', 'corn oil', 'nachos', 'tamales?',
      'taco shells?', 'succotash', 'cornbread', 'corn flour', 'high[- ]fructose', 'corn bran'],
    enNot: ['corn salad', 'tortillas?, (ready-to-bake or -fry, )?flour'],
  },

  'kirmizi-et': {
    tr: ['dana', 'sığır', 'kuzu', 'koyun eti', 'keçi eti', 'oğlak', 'kıyma', 'sucuk', 'pastırma', 'kavurma', 'köfte',
      'salam$', 'salamı', 'sosis', 'jambon', 'bonfile', 'antrikot', 'pirzola', 'kuşbaşı', 'biftek', 'ciğer', 'işkembe',
      'böbrek', 'yürek', 'paça$', 'kelle', 'beyin', 'uykuluk', 'kokoreç', 'döner', 'kebap', 'kebab', 'lahmacun', 'mantı',
      'hamburger', 'geyik', 'manda eti', 'deve eti', 'iç yağı', 'kuyruk yağı', 'kemik suyu', 'et suyu', 'etsuyu',
      'et bulyon', 'tandır', 'kaburga', 'incik', 'gerdan', 'kontrfile', 'rosto', 'şinitzel',
      'karnıyarık', 'içli köfte', 'kuşbaşılı', 'kıymalı', 'etli', 'et$', 'eti$', 'beef', 'füme et', 'bresaola',
      'kavurmalı', 'sucuklu', 'pastırmalı', 'mumbar', 'bumbar', 'kuru et'],
    trNot: ['(tavuk|hindi|piliç|ördek|kaz|bıldırcın|tavşan|balık|balığı|somon|ton|karides|yengeç|kalamar|morina|mercimek|sebze|nohut|patates|kabak|bulgur|soya|vegan|bitkisel|çiğ|ıspanak|pırasa|mantar)\\S* (kıyma|köfte|sosis|salam|jambon|döner|ciğer|but|göğsü|kebap|kebabı|pirzola|bonfile|eti|kavurma|sucuk|sucuğu|bulyon|suyu|füme|burger|şiş|tandır|kaburga|kanat)\\S*',
      // Kümes hayvanı ya da deniz ürünü adı geçiyorsa (Tavuk şinitzel, Ton balığı biftek) kırmızı et değildir.
      '.*(tavuk|hindi|piliç|ördek|bıldırcın|deve ?kuşu|balık|balığı|somon|karides|yengeç).*', '.*baharatı.*',
      'hamur köfte\\S*', 'hindistan ?cevizi eti', 'meyve eti', 'kabak eti', 'falafel', 'kuzu ?kulağı\\S*',
      'kuzu ?göbeği\\S*', 'tandır ekme\\S*', 'hamburger ekme\\S*', 'cevizli sucuk.*'],
    guard: 'tavuk|hindi|piliç|soya|balık|somon|mercimek|sebze|peynir|süt|yoğurt',
    en: ['beef', 'veal', 'lamb$', 'lamb,', 'mutton', 'goat', 'venison', 'bison', 'buffalo', 'elk$', 'moose', 'caribou',
      'deer', 'antelope', 'brisket', 'steak', 'pastrami', 'jerky', 'meatballs?', 'meatloaf', 'oxtail', 'tripe',
      'tallow', 'suet', 'frankfurter', 'bologna', 'hamburger', 'cheeseburger', 'beefburger'],
    enNot: ['meatless', 'vegetarian', 'veggie', 'imitation', 'beefsteak tomato\\S*', 'tomatoes, .*beefsteak',
      'buffalo sauce', 'buffalo wings?', 'steak sauce', '.*(chicken|turkey).*'],
  },
  kumes: {
    tr: ['tavuk', 'piliç', 'hindi$', 'ördek', 'kaz$', 'kaz eti', 'bıldırcın', 'beç tavuğu', 'keklik', 'sülün',
      'güvercin', 'tavuklu', 'hindili'],
    trNot: ['.*yumurta.*', '.*baharatı.*', 'tavuk aromalı', 'güvercin bezelye\\S*', 'ördek sosu'],
    guard: 'yumurta',
    en: ['chicken', 'turkey', 'duck', 'goose', 'quail', 'poultry', 'cornish game hens?', 'squab', 'pheasant',
      'guinea hen', 'ostrich', 'emu$', 'grouse', 'capon'],
    enNot: ['^eggs?,.*$', 'meatless', 'vegetarian', 'chicken-flavor\\S*', 'flavored with chicken', 'gooseberr\\S*'],
  },
  domuz: {
    tr: ['domuz', 'prosciutto', 'pancetta', 'chorizo', 'guanciale', 'lard$', 'bacon', 'beykın'],
    trNot: ['(hindi|tavuk|dana|sığır|vegan|bitkisel)\\S* (bacon|jambon|beykın|salam|sucuk|sosis)\\S*',
      '(bacon|jambon|beykın)\\S* \\((hindi|tavuk|dana)\\)'],
    guard: 'hindi|tavuk|piliç|dana|sığır|kuzu|soya',
    en: ['pork', 'bacon', 'hams?$', 'lard$', 'prosciutto', 'pancetta', 'chorizo', 'pepperoni', 'salami', 'bratwurst',
      'kielbasa', 'chitterlings', 'hog', 'boar', 'guanciale', 'mortadella', 'braunschweiger', 'liverwurst',
      'pork rinds', 'cracklings'],
    enNot: ['turkey (bacon|ham|salami|pepperoni|kielbasa)\\S*', '(bacon|ham|salami|pepperoni), turkey',
      'beef (bacon|salami|pepperoni)', 'meatless', 'vegetarian', 'imitation', 'bacon bits, meatless',
      'hamburger', 'chicken'],
  },
  alkol: {
    tr: ['şarap', 'bira$', 'birası', 'rakı', 'votka', 'viski', 'likör', 'cin$', 'rom$', 'konyak', 'tekila', 'sake$',
      'şampanya', 'alkol', 'brendi', 'vermut', 'mirin', 'ouzo', 'martini', 'sangria', 'şaraplı'],
    trNot: ['.*alkolsüz.*', '.*sirke.*', 'kök birası'],
    en: ['alcoholic', 'wine', 'beer', 'liqueur', 'vodka', 'whiskey', 'whisky', 'rum$', 'gin$', 'brandy', 'cognac',
      'tequila', 'sake$', 'champagne', 'vermouth', 'mirin', 'sherry$', 'margarita', 'martini', 'daiquiri', 'liquor',
      'bourbon', 'eggnog-flavor'],
    enNot: ['.*non-?alcoholic.*', '.*alcohol-free.*', '.*vinegar.*', 'root beer', 'ginger beer', 'birch beer'],
  },
  bal: {
    tr: ['bal$', 'balı$', 'ballı', 'bal kaymak'],
    trNot: ['(hurma|agave|keçiboynuzu|harnup|akçaağaç|elma|üzüm|incir|dut) balı', 'bal ?kabağ\\S*', 'bal badem\\S*'],
    en: ['honey$', 'honeyed'],
  },
  jelatin: {
    tr: ['jelatin', 'jelibon', 'marshmallow'],
    trNot: ['bitkisel jelatin', 'agar\\S*'],
    en: ['gelatin', 'gelatine', 'marshmallows?', 'gummy', 'gummies', 'jell-o'],
    enNot: ['gelatin-free'],
  },
  hayvansal: {
    tr: ['kolajen', 'kemik suyu', 'karmin', 'arı sütü', 'polen$'],
    en: ['collagen', 'bone broth', 'animal fat', 'carmine', 'royal jelly'],
  },
};

/** Birebir eşleşmede USDA kategorisinden gelen işaretler. */
const CATEGORY_LABELS: Record<string, Label> = {
  '5': 'kumes', // Poultry Products
  '10': 'domuz', // Pork Products
  '13': 'kirmizi-et', // Beef Products
  '15': 'deniz-urunu', // Finfish and Shellfish Products
  '17': 'kirmizi-et', // Lamb, Veal, and Game Products
};

/** İçerik etiketleri için USDA açıklaması yalnız birebir eşleşmede kullanılır. */
const CONTENT_ONLY_EXACT = new Set<Label>(CONTENT_TAGS);

/** Adında bunlar geçen ürünler hayvansal etiket almaz ("Vegan mayonez", "Bitkisel krema"). */
const PLANT_BASED = /vegan|bitkisel/u;
const ANIMAL_LABELS = new Set<Label>([
  'sut', 'yumurta', 'balik', 'kabuklu-deniz', 'hayvansal', 'et', 'kirmizi-et', 'kumes', 'deniz-urunu', 'domuz', 'bal',
  'jelatin',
]);

const L = '\\p{L}';
function compile(list: string[] | undefined): RegExp | null {
  if (!list?.length) return null;
  const parts = list.map((p) => (p.endsWith('$') ? `${p.slice(0, -1)}(?!${L})` : p));
  return new RegExp(`(?<!${L})(?:${parts.join('|')})`, 'gu');
}
type Compiled = { tr: RegExp | null; trNot: RegExp | null; en: RegExp | null; enNot: RegExp | null; guard: RegExp | null };
const COMPILED = Object.fromEntries(
  Object.entries(RULES).map(([label, r]) => [
    label,
    {
      tr: compile(r.tr),
      trNot: compile(r.trNot),
      en: compile(r.en),
      enNot: compile(r.enNot),
      guard: r.guard ? new RegExp(r.guard, 'u') : null,
    },
  ]),
) as Partial<Record<Label, Compiled>>;

function matches(text: string, yes: RegExp | null, no: RegExp | null): string | null {
  if (!yes) return null;
  const cleaned = no ? text.replace(no, ' ') : text;
  const m = cleaned.match(yes);
  return m ? m[0] : null;
}

// ---------------------------------------------------------------------------
// Yardımcılar
// ---------------------------------------------------------------------------

type Source = 'tr' | 'en' | 'kategori' | 'elle' | 'türetildi';
type Row = {
  file: string;
  line: number;
  fdcId: number;
  approx: boolean;
  name: string;
  price: number;
  aisle: Aisle;
  plus: Label[];
  minus: Label[];
};

const errors: string[] = [];
const warnings: string[] = [];

function parseSources(): Row[] {
  const rows: Row[] = [];
  for (const file of readdirSync(SRC_DIR).filter((f) => f.endsWith('.txt')).sort()) {
    let aisle: Aisle | null = null;
    readFileSync(join(SRC_DIR, file), 'utf8')
      .split(/\r?\n/)
      .forEach((raw, i) => {
        const where = `${file}:${i + 1}`;
        const line = raw.trim();
        if (!line || line.startsWith('#')) return;
        if (line.startsWith('@aisle')) {
          const a = line.slice('@aisle'.length).trim();
          if (!(AISLES as readonly string[]).includes(a)) errors.push(`${where}: bilinmeyen reyon "${a}"`);
          aisle = a as Aisle;
          return;
        }
        const cols = line.split('|').map((c) => c.trim());
        if (cols.length < 3 || cols.length > 4) return void errors.push(`${where}: 3 veya 4 sütun olmalı`);
        const [idCol, name, priceCol, tagCol = ''] = cols;
        const approx = idCol.startsWith('~');
        const fdcId = Number(idCol.replace('~', ''));
        const price = Number(priceCol.replace(',', '.'));
        if (!Number.isInteger(fdcId)) errors.push(`${where}: geçersiz USDA id "${idCol}"`);
        if (!Number.isFinite(price) || price < 0) errors.push(`${where}: geçersiz fiyat "${priceCol}"`);
        if (!name) errors.push(`${where}: ad boş`);
        if (!aisle) errors.push(`${where}: satırdan önce @aisle yok`);
        const plus: Label[] = [];
        const minus: Label[] = [];
        for (const tok of tagCol.split(/\s+/).filter(Boolean)) {
          const label = tok.slice(1) as Label;
          if (!'+-'.includes(tok[0]) || !LABELS.includes(label)) {
            errors.push(`${where}: bilinmeyen etiket "${tok}" (geçerli: ${LABELS.join(', ')})`);
            continue;
          }
          (tok[0] === '+' ? plus : minus).push(label);
        }
        rows.push({ file, line: i + 1, fdcId, approx, name, price, aisle: aisle!, plus, minus });
      });
  }
  return rows;
}

// ---------------------------------------------------------------------------
// Ana akış
// ---------------------------------------------------------------------------

const usda = new Map<number, UsdaFood>(
  (JSON.parse(readFileSync(USDA_FILE, 'utf8')) as UsdaFood[]).map((f) => [f.fdcId, f]),
);
const rows = parseSources();

const usedSlugs = new Map<string, number>();
const seenNames = new Map<string, string>();
const exactIds = new Map<number, string>();
/** Gözden geçirme raporu için: etiket → [ad, kaynak, eşleşen kelime]. */
const evidence = new Map<Label, { name: string; source: Source; hit: string; approx: boolean }[]>();
const ingredients: Ingredient[] = [];

for (const row of rows) {
  const where = `${row.file}:${row.line}`;
  const food = usda.get(row.fdcId);
  if (!food) {
    errors.push(`${where}: USDA kaydı yok (${row.fdcId})`);
    continue;
  }

  const key = row.name.toLocaleLowerCase('tr-TR');
  if (seenNames.has(key)) errors.push(`${where}: "${row.name}" iki kez var (ilki ${seenNames.get(key)})`);
  seenNames.set(key, where);
  if (!row.approx) {
    if (exactIds.has(row.fdcId))
      warnings.push(`${where}: USDA ${row.fdcId} birebir olarak ${exactIds.get(row.fdcId)} için de kullanılmış; biri yaklaşık (~) olmalı mı?`);
    else exactIds.set(row.fdcId, `"${row.name}"`);
  }

  const base = slugify(row.name);
  const n = (usedSlugs.get(base) ?? 0) + 1;
  usedSlugs.set(base, n);
  const id = n === 1 ? base : `${base}-${n}`;

  // --- Etiket çıkarımı ---
  const found = new Map<Label, { source: Source; hit: string }>();
  const add = (label: Label, source: Source, hit: string) => {
    if (!found.has(label)) found.set(label, { source, hit });
  };
  const tr = row.name.toLocaleLowerCase('tr-TR');
  const en = food.description.toLowerCase();
  const plantBased = PLANT_BASED.test(tr);
  for (const label of LABELS) {
    const c = COMPILED[label];
    if (!c || (plantBased && ANIMAL_LABELS.has(label))) continue;
    const hTr = matches(tr, c.tr, c.trNot);
    if (hTr) add(label, 'tr', hTr);
    // Türkçe ad bir istisnaya takıldıysa ("pirinç unu", "soya yoğurdu") USDA açıklaması sorulmaz.
    else if (
      !(row.approx && CONTENT_ONLY_EXACT.has(label)) &&
      !c.guard?.test(tr) &&
      !(c.trNot && new RegExp(c.trNot.source, 'u').test(tr))
    ) {
      const hEn = matches(en, c.en, c.enNot);
      if (hEn) add(label, 'en', hEn);
    }
  }
  if (!row.approx && CATEGORY_LABELS[food.categoryId]) {
    const label = CATEGORY_LABELS[food.categoryId];
    // Vegan/bitkisel ürünler ve yumurtalar kategoriye rağmen et sayılmaz.
    if (!/vegan|bitkisel|yumurta/.test(tr)) add(label, 'kategori', `USDA kategori ${food.categoryId}`);
  }
  if (found.has('deniz-urunu') && !found.has('balik') && !found.has('kabuklu-deniz'))
    add('balik', 'türetildi', 'deniz ürünü');
  for (const l of row.plus) found.set(l, { source: 'elle', hit: '+' + l });
  for (const l of row.minus) found.delete(l);

  // Türetilen etiketler (yalnız eklenir).
  const derive = (to: Label, ...from: Label[]) => {
    const f = from.find((l) => found.has(l));
    if (f && !found.has(to)) found.set(to, { source: 'türetildi', hit: f });
  };
  derive('kirmizi-et', 'domuz');
  derive('deniz-urunu', 'balik', 'kabuklu-deniz');
  derive('et', 'kirmizi-et', 'kumes', 'domuz');
  derive('hayvansal', 'et', 'deniz-urunu', 'sut', 'yumurta', 'bal', 'jelatin');
  for (const l of row.minus) found.delete(l); // elle silme türetmeyi de bastırır

  for (const [label, { source, hit }] of found) {
    if (source === 'türetildi') continue;
    (evidence.get(label) ?? evidence.set(label, []).get(label)!).push({ name: row.name, source, hit, approx: row.approx });
  }

  const p = food.per100g;
  const per100g: Nutrients = { kcal: p.kcal, protein: p.protein, fat: p.fat ?? 0, carbs: p.carbs ?? 0 };
  if (p.fiber !== undefined) per100g.fiber = p.fiber;
  if (p.sugar !== undefined) per100g.sugar = p.sugar;
  if (p.satFat !== undefined) per100g.satFat = p.satFat;
  if (p.sodiumMg !== undefined) per100g.sodiumMg = p.sodiumMg;

  ingredients.push({
    id,
    name: { tr: row.name, en: food.description },
    aisle: row.aisle,
    usda: { fdcId: row.fdcId, approx: row.approx },
    per100g,
    portions: food.portions,
    allergens: ALLERGENS.filter((a) => found.has(a)),
    tags: CONTENT_TAGS.filter((t) => found.has(t)),
    estPricePerKg: row.price > 0 ? row.price : null,
    purchasable: row.price > 0,
  });
}

// --- Çıktı ---
if (errors.length) {
  console.error(`${errors.length} hata:\n  ` + errors.join('\n  '));
  process.exit(1);
}

const file: IngredientsFile = {
  version: 1,
  priceMonth: PRICE_MONTH,
  attribution:
    'Besin değerleri: U.S. Department of Agriculture, Agricultural Research Service. FoodData Central, 2019. fdc.nal.usda.gov (kamu malı, CC0).',
  ingredients,
};
writeFileSync(OUT_FILE, jsonLines({ version: file.version, priceMonth: file.priceMonth, attribution: file.attribution }, 'ingredients', file.ingredients));

// --- Rapor ---
const count = (pred: (i: Ingredient) => boolean) => ingredients.filter(pred).length;
const r: string[] = [
  '# Malzeme verisi raporu',
  '',
  '`node scripts/build-ingredients.ts` üretir; elle düzenlemeyin. Etiketleri gözden geçirip',
  'yanlışları kaynak satırda `+etiket` / `-etiket` ile düzeltin.',
  '',
  '## Özet',
  '',
  `- Malzeme: **${ingredients.length}** (markette alınan: ${count((i) => i.purchasable)}, yalnız kalori kaydı: ${count((i) => !i.purchasable)})`,
  `- Yaklaşık USDA eşleşmesi (~): ${count((i) => i.usda.approx)}`,
  `- Lif değeri olmayan: ${count((i) => i.per100g.fiber === undefined)}, şeker değeri olmayan: ${count((i) => i.per100g.sugar === undefined)}`,
  `- Vegan: ${count((i) => !i.tags.includes('hayvansal'))}, vejetaryen: ${count((i) => !i.tags.some((t) => t === 'et' || t === 'deniz-urunu' || t === 'jelatin'))}, helal dışı: ${count((i) => i.tags.includes('domuz') || i.tags.includes('alkol'))}`,
  '',
  '| Reyon | Adet |',
  '|---|---|',
  ...AISLES.map((a) => `| ${a} | ${count((i) => i.aisle === a)} |`),
  '',
  '## Uyarılar',
  '',
  ...(warnings.length ? warnings.map((w) => `- ${w}`) : ['Yok.']),
  '',
  '## Etiketler',
  '',
  'Kaynak: `tr` Türkçe ad, `en` USDA açıklaması, `kategori` USDA kategorisi, `elle` kaynak satır.',
  '**⚠** işareti: yalnız USDA açıklamasıyla bulundu ve eşleşme yaklaşık. En çok bunlar yanlış olabilir.',
  '',
];
for (const label of LABELS) {
  const ev = (evidence.get(label) ?? []).sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  r.push(`### ${label} (${count((i) => i.allergens.includes(label as Allergen) || i.tags.includes(label as ContentTag))} malzeme, ${ev.length} doğrudan)`, '');
  if (ev.length)
    r.push(ev.map((e) => `${e.source === 'en' && e.approx ? '**⚠** ' : ''}${e.name} _(${e.source}: ${e.hit})_`).join(' · '), '');
}
writeFileSync(REPORT_FILE, r.join('\n'));

console.log(`${ingredients.length} malzeme → ${OUT_FILE}`);
console.log(`Rapor → ${REPORT_FILE} (${warnings.length} uyarı)`);
for (const label of LABELS)
  console.log(`  ${label.padEnd(14)} ${count((i) => i.allergens.includes(label as Allergen) || i.tags.includes(label as ContentTag))}`);
