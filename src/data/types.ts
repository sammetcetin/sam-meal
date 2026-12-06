/**
 * Uygulamanın salt okunur tohum verisinin (malzemeler, ileride tarifler) veri modeli.
 *
 * Bu dosya hem uygulamada hem de `scripts/` altındaki Node betiklerinde kullanılır.
 * Node `.ts` dosyalarını tipleri silerek çalıştırdığı için burada yalnız silinebilir
 * TypeScript sözdizimi kullanılır (enum, namespace, parametre özelliği yok) ve
 * başka bir modül içe aktarılmaz.
 */

/** Market reyonları: alışveriş listesi bu sırayla gruplanır. */
export const AISLES = [
  'meyve-sebze',
  'et-tavuk-balik',
  'balik-deniz',
  'sarkuteri',
  'sut-kahvaltilik',
  'yumurta',
  'kahvaltilik',
  'firin',
  'temel-gida',
  'bakliyat',
  'makarna',
  'baharat-sos',
  'konserve',
  'kuru-meyve-kuruyemis',
  'dondurulmus',
  'atistirmalik',
  'icecek',
  'saglikli-yasam',
  'hazir-yemek',
  'pismis',
] as const;
export type Aisle = (typeof AISLES)[number];

/** Onboarding'deki alerji adımında seçilebilenler (AB'nin 14 alerjeninden uyarlandı, + mısır). */
export const ALLERGENS = [
  'sut',
  'yumurta',
  'gluten',
  'yer-fistigi',
  'kuruyemis',
  'soya',
  'balik',
  'kabuklu-deniz',
  'susam',
  'kereviz',
  'hardal',
  'misir',
] as const;
export type Allergen = (typeof ALLERGENS)[number];

/** Diyet filtrelerinin dayandığı içerik etiketleri. */
export const CONTENT_TAGS = [
  'hayvansal', // hayvandan gelen her şey (et, süt, yumurta, bal, jelatin...)
  'et', // kırmızı et, kümes hayvanı veya domuz
  'kirmizi-et',
  'kumes',
  'deniz-urunu', // balık veya kabuklu deniz ürünü
  'domuz',
  'alkol',
  'bal',
  'jelatin', // vejetaryen değil; helal sayılıp sayılmaması kaynağına bağlı, filtrelenmez
] as const;
export type ContentTag = (typeof CONTENT_TAGS)[number];

export const DIETS = ['vegan', 'vejetaryen', 'pesketaryen', 'helal'] as const;
export type Diet = (typeof DIETS)[number];

/** 100 g yenilebilir kısım başına besin değerleri (USDA FoodData Central). */
export type Nutrients = {
  kcal: number;
  protein: number; // g
  fat: number; // g
  carbs: number; // g
  fiber?: number; // g
  sugar?: number; // g
  satFat?: number; // g
  sodiumMg?: number; // mg
};

/** Ev ölçüsü: "1 cup" = 240 g gibi. Etiketler şimdilik USDA'daki İngilizce hâliyle. */
export type Portion = { label: string; grams: number };

export type Ingredient = {
  /** Türkçe addan üretilen kalıcı kimlik, örn. "sut-tam-yagli-3". Tarifler buna başvurur. */
  id: string;
  /** `en` şimdilik USDA açıklaması; İngilizce arayüz aşamasında elle düzeltilecek. */
  name: { tr: string; en: string };
  aisle: Aisle;
  /** `approx`: birebir USDA kaydı yok, besin değeri en yakın kayıttan alındı. */
  usda: { fdcId: number; approx: boolean };
  per100g: Nutrients;
  portions: Portion[];
  allergens: Allergen[];
  tags: ContentTag[];
  /** Tahmini fiyat, TL/kg (sıvılarda TL/L, 1 L ≈ 1 kg sayılır). Markette alınmıyorsa null. */
  estPricePerKg: number | null;
  /** false: pişmiş hâl, restoran yemeği gibi markette alınmayan kayıt (kalori takibi için var). */
  purchasable: boolean;
};

export type IngredientsFile = {
  /** Biçim sürümü: alan eklenir/değişirse artar. */
  version: 1;
  /** Tahmini fiyatların ait olduğu ay, örn. "2026-12". */
  priceMonth: string;
  /** Uygulamada gösterilecek kaynak atfı. */
  attribution: string;
  ingredients: Ingredient[];
};

// ---------------------------------------------------------------------------
// Tarifler
// ---------------------------------------------------------------------------

/** Onboarding'deki "mutfak tarzı" adımının seçenekleri. */
export const CUISINES = [
  'turk',
  'balkan',
  'kafkas',
  'yunan',
  'italyan',
  'ispanyol',
  'fransiz',
  'orta-avrupa',
  'ortadogu',
  'iran',
  'kuzey-afrika',
  'hint',
  'cin',
  'japon',
  'kore',
  'tay',
  'vietnam',
  'meksika',
  'latin-amerika',
  'amerikan',
] as const;
export type Cuisine = (typeof CUISINES)[number];

export const MEALS = ['kahvalti', 'ogle', 'aksam', 'ara'] as const;
export type Meal = (typeof MEALS)[number];

/** Yemeğin türü: plan üretici bir öğünü kurarken kullanır (örn. çorba + ana yemek). */
export const RECIPE_KINDS = [
  'kahvaltilik',
  'corba',
  'ana-yemek',
  'tek-kap', // tek başına öğün olur: makarna, pilav üstü, wrap, kase...
  'yan-yemek', // pilav, püre, garnitür
  'salata',
  'meze',
  'tatli',
  'atistirmalik',
  'icecek',
] as const;
export type RecipeKind = (typeof RECIPE_KINDS)[number];

/** Onboarding'deki "mutfak aletleri" adımı. Tarif yalnız bunlar varsa yapılabilir. */
export const EQUIPMENT = [
  'ocak',
  'firin',
  'mikrodalga',
  'airfryer',
  'blender', // el blenderı veya sürahi blender
  'mutfak-robotu',
  'duduklu',
  'tost-makinesi',
  'izgara', // ızgara tava veya mangal
] as const;
export type Equipment = (typeof EQUIPMENT)[number];

/** Elle verilen tarif etiketleri (diyet ve alerjenler malzemelerden türetilir). */
export const RECIPE_TAGS = [
  'toplu-pisirme', // 3-4 gün buzdolabında bozulmadan durur, ısıtılarak yenir
  'dondurulabilir',
  'soguk-yenir', // ısıtmadan yenir: iş yerine götürülebilir
  'pisirmesiz',
] as const;
export type RecipeTag = (typeof RECIPE_TAGS)[number];

export type RecipeIngredient = {
  ingredientId: string;
  /** Markette alındığı hâliyle, yenilebilir kısmın gramı (tüm tarif için). */
  grams: number;
  /** Ev ölçüsü, örn. "2 yemek kaşığı". Gösterim içindir, hesap gram üzerinden yapılır. */
  note?: string;
};

export type Recipe = {
  id: string;
  name: { tr: string; en?: string };
  cuisine: Cuisine;
  meals: Meal[];
  kind: RecipeKind;
  prepMin: number;
  cookMin: number;
  servings: number;
  equipment: Equipment[];
  tags: RecipeTag[];
  ingredients: RecipeIngredient[];
  steps: string[];

  // --- Malzemelerden türetilenler (build-recipes.ts hesaplar) ---
  /** Bir porsiyonun besin değeri. */
  perServing: Nutrients;
  allergens: Allergen[];
  contentTags: ContentTag[];
  /** Bir porsiyonun tahmini maliyeti, TL (tam paket değil, kullanılan miktar). */
  estCostPerServing: number;
};

export type RecipesFile = {
  version: 1;
  recipes: Recipe[];
};
