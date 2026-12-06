/**
 * data/usda/foods.json içinden malzeme seçimi için sadeleştirilmiş aday listesi üretir.
 * Kullanım: node scripts/usda-candidates.ts [kategoriId...]
 * Çıktı (stdout): kategori başlığı + "fdcId|açıklama|kcal|protein" satırları
 */
import { readFileSync } from 'node:fs';

type Food = {
  fdcId: number;
  source: string;
  description: string;
  categoryId: string;
  per100g: { kcal: number; protein: number };
};

const foods: Food[] = JSON.parse(readFileSync('data/usda/foods.json', 'utf8'));
const cats = process.argv.slice(2);

const MEAT = new Set(['5', '10', '13', '17', '15']);
const PRODUCE = new Set(['9', '11']);

function keep(f: Food): boolean {
  // Marka adları USDA'da BÜYÜK HARFLE yazılır (KELLOGG'S, KRAFT...): Türkiye'de karşılığı yok.
  if (/\b[A-Z][A-Z'&-]{2,}\b/.test(f.description)) return false;
  const d = f.description.toLowerCase();
  if (MEAT.has(f.categoryId)) {
    if (!/\braw\b/.test(d)) return false;
    if (/separable lean only|trimmed to 1\/8|select|choice|prime|variety meats|by-products/.test(d)) return false;
    return true;
  }
  if (PRODUCE.has(f.categoryId)) {
    if (/with salt|without salt|drained|heavy syrup|light syrup|extra heavy|microwaved|stir-fried/.test(d)) return false;
    return /\braw\b|frozen, unprepared|canned|dried|juice|frozen/.test(d) || f.source === 'foundation';
  }
  return true;
}

/** Aynı ilk iki virgül parçasına sahip kayıtların ilkini (tercihen foundation) tutar. */
function dedupe(list: Food[]): Food[] {
  const seen = new Map<string, Food>();
  for (const f of list) {
    const key = f.description.toLowerCase().split(',').slice(0, MEAT.has(f.categoryId) ? 3 : 4).join(',').trim();
    const prev = seen.get(key);
    if (!prev || (f.source === 'foundation' && prev.source !== 'foundation')) seen.set(key, f);
  }
  return [...seen.values()];
}

const byCat = new Map<string, Food[]>();
for (const f of foods) {
  if (cats.length && !cats.includes(f.categoryId)) continue;
  if (!keep(f)) continue;
  (byCat.get(f.categoryId) ?? byCat.set(f.categoryId, []).get(f.categoryId)!).push(f);
}

let total = 0;
for (const [cat, list] of [...byCat].sort((a, b) => Number(a[0]) - Number(b[0]))) {
  const d = dedupe(list);
  total += d.length;
  console.log(`## ${cat} (${d.length})`);
  for (const f of d) console.log(`${f.fdcId}|${f.description}|${f.per100g.kcal}|${f.per100g.protein}`);
}
console.error(`toplam aday: ${total}`);
