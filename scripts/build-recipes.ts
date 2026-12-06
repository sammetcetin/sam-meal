/**
 * Tarif kaynak dosyalarını doğrular ve uygulamanın okuduğu tarif verisini üretir.
 *
 *   data/recipes/src/*.txt + src/data/ingredients.json  →  src/data/recipes.json
 *                                                        →  data/recipes/report.md
 *
 * Kullanım: node scripts/build-recipes.ts   (veya: npm run build:recipes)
 * Hata varsa hiçbir şey yazılmaz ve çıkış kodu 1 olur.
 *
 * Kaynak biçimi (her dosya genelde bir mutfak):
 *
 *   @mutfak turk                       # sonraki tariflerin varsayılan mutfağı
 *
 *   # Mercimek Çorbası                 # tarif başlığı: yeni tarif başlar
 *   ogun: ogle, aksam                  # MEALS
 *   tur: corba                         # RECIPE_KINDS
 *   sure: 10 + 30                      # hazırlık + pişirme, dakika
 *   porsiyon: 4
 *   alet: ocak, blender                # EQUIPMENT (pişirmesizde boş bırakılabilir)
 *   etiket: toplu-pisirme              # RECIPE_TAGS (isteğe bağlı)
 *   mutfak: italyan                    # isteğe bağlı: @mutfak'ı ezer
 *   id: ozel-kimlik                    # isteğe bağlı: varsayılan başlıktan üretilir
 *   en: Red Lentil Soup                # isteğe bağlı İngilizce ad
 *   - kirmizi-mercimek 200 | 1 su bardağı   # malzeme kimliği, gram (tüm tarif), ev ölçüsü
 *   - kuru-sogan 100
 *   1. Soğanı doğrayıp yağda kavurun.  # adımlar
 *
 * Gramlar markette alınan hâliyle yenilebilir kısımdır (çiğ et, kuru bakliyat, soyulmuş sebze).
 * Su yazılmaz; adımlarda geçer.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ALLERGENS,
  CONTENT_TAGS,
  CUISINES,
  EQUIPMENT,
  MEALS,
  RECIPE_KINDS,
  RECIPE_TAGS,
  type Cuisine,
  type Ingredient,
  type IngredientsFile,
  type Nutrients,
  type Recipe,
  type RecipeIngredient,
  type RecipeKind,
  type RecipesFile,
} from '../src/data/types.ts';
import { dietsFor } from '../src/data/diet.ts';
import { jsonLines, slugify } from './lib/text.ts';

const SRC_DIR = 'data/recipes/src';
const OUT_FILE = 'src/data/recipes.json';
const REPORT_FILE = 'data/recipes/report.md';

/** Porsiyon başına kcal için makul aralık; dışı uyarıdır, hata değil. */
const KCAL_RANGE: Record<RecipeKind, [number, number]> = {
  kahvaltilik: [120, 900],
  corba: [60, 550],
  'ana-yemek': [200, 1000],
  'tek-kap': [300, 1100],
  'yan-yemek': [80, 600],
  salata: [40, 700],
  meze: [40, 500],
  tatli: [100, 700],
  atistirmalik: [50, 500],
  icecek: [0, 500],
};
const MAX_SODIUM_MG = 2300; // porsiyon başına (günlük üst sınır kadar)

const { ingredients }: IngredientsFile = JSON.parse(readFileSync('src/data/ingredients.json', 'utf8'));
const byId = new Map<string, Ingredient>(ingredients.map((i) => [i.id, i]));

const errors: string[] = [];
const warnings: string[] = [];

type Draft = {
  where: string;
  title: string;
  fields: Map<string, string>;
  ingredients: { line: number; text: string }[];
  steps: string[];
  cuisine: string;
};

function parseFiles(): Draft[] {
  const drafts: Draft[] = [];
  for (const file of readdirSync(SRC_DIR).filter((f) => f.endsWith('.txt')).sort()) {
    let cuisine = '';
    let cur: Draft | null = null;
    readFileSync(join(SRC_DIR, file), 'utf8')
      .split(/\r?\n/)
      .forEach((raw, i) => {
        const where = `${file}:${i + 1}`;
        const line = raw.trim();
        if (!line || line.startsWith('//')) return;
        if (line.startsWith('@mutfak')) {
          cuisine = line.slice('@mutfak'.length).trim();
          return;
        }
        if (line.startsWith('# ')) {
          cur = { where, title: line.slice(2).trim(), fields: new Map(), ingredients: [], steps: [], cuisine };
          drafts.push(cur);
          return;
        }
        if (!cur) return void errors.push(`${where}: tarif başlığından (# ...) önce satır`);
        if (line.startsWith('- ')) return void cur.ingredients.push({ line: i + 1, text: line.slice(2).trim() });
        const step = line.match(/^(\d+)\.\s+(.+)$/);
        if (step) {
          if (Number(step[1]) !== cur.steps.length + 1) warnings.push(`${where}: adım numarası sırasız`);
          return void cur.steps.push(step[2]);
        }
        const kv = line.match(/^([a-zğüşıöç]+):\s*(.*)$/);
        if (kv) {
          if (cur.fields.has(kv[1])) errors.push(`${where}: "${kv[1]}" iki kez yazılmış`);
          return void cur.fields.set(kv[1], kv[2].trim());
        }
        errors.push(`${where}: anlaşılmayan satır: ${line}`);
      });
  }
  return drafts;
}

const list = (s: string | undefined) => (s ?? '').split(',').map((x) => x.trim()).filter(Boolean);

function oneOf<T extends string>(values: readonly T[], v: string, what: string, where: string): v is T {
  if ((values as readonly string[]).includes(v)) return true;
  errors.push(`${where}: bilinmeyen ${what} "${v}" (geçerli: ${values.join(', ')})`);
  return false;
}

/** Bilinmeyen malzeme kimliği için öneriler: kelimelerin çoğunu içeren kimlikler. */
function suggest(id: string): string {
  const parts = id.split('-').filter((p) => p.length > 2);
  const scored = ingredients
    .map((i) => ({ id: i.id, s: parts.filter((p) => i.id.includes(p)).length }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.id.length - b.id.length)
    .slice(0, 4);
  return scored.length ? ` Belki: ${scored.map((x) => x.id).join(', ')}` : '';
}

const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

function build(d: Draft): Recipe | null {
  const at = `${d.where} "${d.title}"`;
  const errCount = errors.length;
  const f = d.fields;
  for (const k of f.keys())
    if (!['ogun', 'tur', 'sure', 'porsiyon', 'alet', 'etiket', 'mutfak', 'id', 'en'].includes(k))
      errors.push(`${at}: bilinmeyen alan "${k}"`);

  const cuisine = f.get('mutfak') ?? d.cuisine;
  oneOf(CUISINES, cuisine, 'mutfak', at);
  const meals = list(f.get('ogun'));
  if (!meals.length) errors.push(`${at}: ogun yok`);
  meals.forEach((m) => oneOf(MEALS, m, 'öğün', at));
  const kind = f.get('tur') ?? '';
  oneOf(RECIPE_KINDS, kind, 'tür', at);
  const equipment = list(f.get('alet'));
  equipment.forEach((e) => oneOf(EQUIPMENT, e, 'alet', at));
  const tags = list(f.get('etiket'));
  tags.forEach((t) => oneOf(RECIPE_TAGS, t, 'etiket', at));

  const time = (f.get('sure') ?? '').match(/^(\d+)\s*\+\s*(\d+)$/);
  if (!time) errors.push(`${at}: sure "hazırlık + pişirme" biçiminde olmalı, örn. "10 + 30"`);
  const prepMin = time ? Number(time[1]) : 0;
  const cookMin = time ? Number(time[2]) : 0;
  if (time && prepMin + cookMin === 0) errors.push(`${at}: süre 0 olamaz`);
  if (cookMin > 0 && !equipment.length) errors.push(`${at}: pişirme süresi var ama alet yok`);
  if (cookMin === 0 && !tags.includes('pisirmesiz') && !equipment.length)
    warnings.push(`${at}: pişirmesiz görünüyor, "etiket: pisirmesiz" eklenmeli mi?`);

  const servings = Number(f.get('porsiyon'));
  if (!Number.isInteger(servings) || servings < 1 || servings > 12) errors.push(`${at}: porsiyon 1-12 arası tam sayı olmalı`);
  if (!d.steps.length) errors.push(`${at}: adım yok`);
  if (!d.ingredients.length) errors.push(`${at}: malzeme yok`);

  const items: RecipeIngredient[] = [];
  for (const { line, text } of d.ingredients) {
    const where = `${d.where.split(':')[0]}:${line}`;
    const m = text.match(/^([a-z0-9-]+)\s+(\d+(?:[.,]\d+)?)\s*(?:\|\s*(.+))?$/);
    if (!m) {
      errors.push(`${where}: malzeme satırı "- <kimlik> <gram> | <ev ölçüsü>" olmalı: ${text}`);
      continue;
    }
    const [, id, gramsRaw, note] = m;
    const ing = byId.get(id);
    if (!ing) {
      errors.push(`${where}: bilinmeyen malzeme "${id}".${suggest(id)}`);
      continue;
    }
    if (!ing.purchasable) errors.push(`${where}: "${ing.name.tr}" markette alınmaz; çiğ/alınan hâlini kullanın`);
    if (items.some((x) => x.ingredientId === id)) errors.push(`${where}: "${id}" iki kez yazılmış`);
    const grams = Number(gramsRaw.replace(',', '.'));
    if (!(grams > 0)) errors.push(`${where}: gram 0'dan büyük olmalı`);
    items.push(note ? { ingredientId: id, grams, note } : { ingredientId: id, grams });
  }

  if (errors.length > errCount) return null;

  // --- Türetilenler ---
  const sum: Required<Nutrients> = { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sugar: 0, satFat: 0, sodiumMg: 0 };
  let cost = 0;
  const allergens = new Set<string>();
  const contentTags = new Set<string>();
  for (const it of items) {
    const ing = byId.get(it.ingredientId)!;
    const k = it.grams / 100;
    for (const key of Object.keys(sum) as (keyof Nutrients)[]) sum[key] += (ing.per100g[key] ?? 0) * k;
    cost += ((ing.estPricePerKg ?? 0) * it.grams) / 1000;
    ing.allergens.forEach((a) => allergens.add(a));
    ing.tags.forEach((t) => contentTags.add(t));
  }
  const perServing: Nutrients = {
    kcal: Math.round(sum.kcal / servings),
    protein: round(sum.protein / servings),
    fat: round(sum.fat / servings),
    carbs: round(sum.carbs / servings),
    fiber: round(sum.fiber / servings),
    sugar: round(sum.sugar / servings),
    satFat: round(sum.satFat / servings),
    sodiumMg: Math.round(sum.sodiumMg / servings),
  };

  const [lo, hi] = KCAL_RANGE[kind as RecipeKind];
  if (perServing.kcal < lo || perServing.kcal > hi)
    warnings.push(`${at}: porsiyon ${perServing.kcal} kcal, "${kind}" için beklenen ${lo}-${hi}`);
  if ((perServing.sodiumMg ?? 0) > MAX_SODIUM_MG)
    warnings.push(`${at}: porsiyon ${perServing.sodiumMg} mg sodyum (tuz fazla mı?)`);

  const name = f.get('en') ? { tr: d.title, en: f.get('en')! } : { tr: d.title };
  return {
    id: f.get('id') ?? slugify(d.title),
    name,
    cuisine: cuisine as Cuisine,
    meals: meals as Recipe['meals'],
    kind: kind as RecipeKind,
    prepMin,
    cookMin,
    servings,
    equipment: equipment as Recipe['equipment'],
    tags: tags as Recipe['tags'],
    ingredients: items,
    steps: d.steps,
    perServing,
    allergens: ALLERGENS.filter((a) => allergens.has(a)),
    contentTags: CONTENT_TAGS.filter((t) => contentTags.has(t)),
    estCostPerServing: round(cost / servings),
  };
}

// --- Ana akış ---
const recipes: Recipe[] = [];
const ids = new Map<string, string>();
for (const d of parseFiles()) {
  const r = build(d);
  if (!r) continue;
  if (ids.has(r.id)) errors.push(`${d.where}: kimlik "${r.id}" ${ids.get(r.id)} ile çakışıyor (id: ile değiştirin)`);
  ids.set(r.id, d.where);
  recipes.push(r);
}

if (errors.length) {
  console.error(`${errors.length} hata:\n  ` + errors.join('\n  '));
  if (warnings.length) console.error(`${warnings.length} uyarı:\n  ` + warnings.join('\n  '));
  process.exit(1);
}

const file: RecipesFile = { version: 1, recipes };
writeFileSync(OUT_FILE, jsonLines({ version: file.version }, 'recipes', file.recipes));

// --- Rapor ---
const count = (pred: (r: Recipe) => boolean) => recipes.filter(pred).length;
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};
const usedCuisines = CUISINES.filter((c) => count((r) => r.cuisine === c));
const r: string[] = [
  '# Tarif verisi raporu',
  '',
  '`node scripts/build-recipes.ts` üretir; elle düzenlemeyin.',
  '',
  '## Özet',
  '',
  `- Tarif: **${recipes.length}**, mutfak: ${usedCuisines.length}/${CUISINES.length}`,
  `- Öğün: ${MEALS.map((m) => `${m} ${count((x) => x.meals.includes(m))}`).join(', ')}`,
  `- Diyet: ${(['vegan', 'vejetaryen', 'pesketaryen', 'helal'] as const).map((d) => `${d} ${count((x) => dietsFor(x.contentTags).includes(d))}`).join(', ')}`,
  `- Alerjensiz (12 alerjenin hiçbiri yok): ${count((x) => !x.allergens.length)}`,
  `- Medyan porsiyon: ${median(recipes.map((x) => x.perServing.kcal))} kcal, ${median(recipes.map((x) => x.perServing.protein))} g protein, ${median(recipes.map((x) => x.estCostPerServing))} TL, ${median(recipes.map((x) => x.prepMin + x.cookMin))} dk`,
  '',
  '## Mutfak × tür',
  '',
  `| Mutfak | ${RECIPE_KINDS.join(' | ')} | Toplam |`,
  `|---|${RECIPE_KINDS.map(() => '---:').join('|')}|---:|`,
  ...CUISINES.map(
    (c) =>
      `| ${c} | ${RECIPE_KINDS.map((k) => count((x) => x.cuisine === c && x.kind === k) || '').join(' | ')} | ${count((x) => x.cuisine === c)} |`,
  ),
  '',
  '## Uyarılar',
  '',
  ...(warnings.length ? warnings.map((w) => `- ${w}`) : ['Yok.']),
  '',
  '## Tarifler (porsiyon başına)',
  '',
  '| Tarif | Mutfak | Tür | kcal | Protein | Yağ | Karb | TL | dk | Diyet | Alerjen |',
  '|---|---|---|---:|---:|---:|---:|---:|---:|---|---|',
  ...recipes.map(
    (x) =>
      `| ${x.name.tr} | ${x.cuisine} | ${x.kind} | ${x.perServing.kcal} | ${x.perServing.protein} | ${x.perServing.fat} | ${x.perServing.carbs} | ${x.estCostPerServing} | ${x.prepMin + x.cookMin} | ${dietsFor(x.contentTags).join(', ')} | ${x.allergens.join(', ')} |`,
  ),
  '',
];
writeFileSync(REPORT_FILE, r.join('\n'));

console.log(`${recipes.length} tarif → ${OUT_FILE}`);
console.log(`Rapor → ${REPORT_FILE} (${warnings.length} uyarı)`);
if (warnings.length) console.log('  ' + warnings.join('\n  '));
