/**
 * USDA FoodData Central (CC0) CSV'lerinden sade bir besin tablosu çıkarır.
 *
 * Kullanım:
 *   node scripts/usda-extract.ts <sr_legacy_klasörü> <foundation_klasörü>
 *
 * Çıktı: data/usda/foods.json  (100 g başına değerler + porsiyon gramajları)
 * Kaynak: U.S. Department of Agriculture, FoodData Central — https://fdc.nal.usda.gov
 */
import { createReadStream, mkdirSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { join } from 'node:path';

const [srDir, fndDir] = process.argv.slice(2);
if (!srDir || !fndDir) {
  console.error('Kullanım: node scripts/usda-extract.ts <sr_dir> <foundation_dir>');
  process.exit(1);
}

// Uygulamada işe yaramayan kategoriler: bebek maması,
// yerli Amerikan gıdaları, markalı, kalite kontrol. (Fast food / restoran / hazır yemek
// kategorileri kalori takibinde kayıt için tutulur.)
const EXCLUDED_CATEGORIES = new Set(['3', '24', '26', '27']);

const NUTRIENTS: Record<string, keyof Nutrients> = {
  '1008': 'kcal',
  '2047': 'kcalAtwater',
  '2048': 'kcalAtwaterSpecific',
  '1003': 'protein',
  '1004': 'fat',
  '1005': 'carbs',
  '1079': 'fiber',
  '2000': 'sugar',
  '1093': 'sodium',
  '1258': 'satFat',
};

type Nutrients = {
  kcal?: number;
  kcalAtwater?: number;
  kcalAtwaterSpecific?: number;
  protein?: number;
  fat?: number;
  carbs?: number;
  fiber?: number;
  sugar?: number;
  sodium?: number;
  satFat?: number;
};

type Food = {
  fdcId: number;
  source: 'sr' | 'foundation';
  description: string;
  categoryId: string;
  n: Nutrients;
  portions: { label: string; grams: number }[];
};

/** Tırnaklı basit CSV satırı ayrıştırıcı (USDA dosyaları için yeterli). */
function parseLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out;
}

async function* rows(file: string): AsyncGenerator<Record<string, string>> {
  const rl = createInterface({ input: createReadStream(file, 'utf8'), crlfDelay: Infinity });
  let header: string[] | null = null;
  for await (const line of rl) {
    if (!line) continue;
    const cells = parseLine(line);
    if (!header) {
      header = cells;
      continue;
    }
    const r: Record<string, string> = {};
    header.forEach((h, i) => (r[h] = cells[i] ?? ''));
    yield r;
  }
}

async function loadMeasureUnits(dir: string) {
  const m = new Map<string, string>();
  for await (const r of rows(join(dir, 'measure_unit.csv'))) m.set(r.id, r.name);
  return m;
}

async function load(dir: string, source: Food['source'], foods: Map<number, Food>) {
  // Foundation klasöründe yalnız "foundation_food" tipindeki kayıtlar alınır.
  const wanted = (r: Record<string, string>) =>
    source === 'sr' ? r.data_type === 'sr_legacy_food' : r.data_type === 'foundation_food';

  for await (const r of rows(join(dir, 'food.csv'))) {
    if (!wanted(r) || EXCLUDED_CATEGORIES.has(r.food_category_id)) continue;
    const id = Number(r.fdc_id);
    foods.set(id, { fdcId: id, source, description: r.description, categoryId: r.food_category_id, n: {}, portions: [] });
  }

  for await (const r of rows(join(dir, 'food_nutrient.csv'))) {
    const f = foods.get(Number(r.fdc_id));
    const key = NUTRIENTS[r.nutrient_id];
    if (f && key && r.amount !== '') f.n[key] = Number(r.amount);
  }

  const units = await loadMeasureUnits(dir);
  for await (const r of rows(join(dir, 'food_portion.csv'))) {
    const f = foods.get(Number(r.fdc_id));
    if (!f || !r.gram_weight) continue;
    const unit = r.measure_unit_id === '9999' ? '' : units.get(r.measure_unit_id) ?? '';
    const label = [r.amount, unit, r.portion_description, r.modifier].filter(Boolean).join(' ').trim();
    f.portions.push({ label, grams: Number(r.gram_weight) });
  }
}

const round = (v: number | undefined, d = 1) => (v === undefined ? undefined : Math.round(v * 10 ** d) / 10 ** d);

async function main() {
  const foods = new Map<number, Food>();
  await load(srDir, 'sr', foods);
  await load(fndDir, 'foundation', foods);

  const out = [...foods.values()]
    .map((f) => {
      const kcal = f.n.kcal ?? f.n.kcalAtwaterSpecific ?? f.n.kcalAtwater;
      return {
        fdcId: f.fdcId,
        source: f.source,
        description: f.description,
        categoryId: f.categoryId,
        per100g: {
          kcal: round(kcal, 0),
          protein: round(f.n.protein),
          fat: round(f.n.fat),
          carbs: round(f.n.carbs),
          fiber: round(f.n.fiber),
          sugar: round(f.n.sugar),
          sodiumMg: round(f.n.sodium, 0),
          satFat: round(f.n.satFat),
        },
        portions: f.portions.slice(0, 6),
      };
    })
    // Enerji ve protein bilinmeyen kayıtlar planlamada kullanılamaz.
    .filter((f) => f.per100g.kcal !== undefined && f.per100g.protein !== undefined)
    .sort((a, b) => Number(a.categoryId) - Number(b.categoryId) || a.description.localeCompare(b.description));

  mkdirSync('data/usda', { recursive: true });
  writeFileSync('data/usda/foods.json', JSON.stringify(out));
  const byCat = new Map<string, number>();
  out.forEach((f) => byCat.set(f.categoryId, (byCat.get(f.categoryId) ?? 0) + 1));
  console.log(`Toplam ${out.length} gıda (SR: ${out.filter((f) => f.source === 'sr').length}, Foundation: ${out.filter((f) => f.source === 'foundation').length})`);
  console.log('Kategori dağılımı:', Object.fromEntries([...byCat].sort((a, b) => Number(a[0]) - Number(b[0]))));
}

main();
