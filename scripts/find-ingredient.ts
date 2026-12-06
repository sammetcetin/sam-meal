/**
 * Tarif yazarken malzeme kimliği bulmak için: adında tüm kelimeler geçen malzemeleri listeler.
 * Kullanım: node scripts/find-ingredient.ts <kelime...> [, <kelime...>]...
 *   node scripts/find-ingredient.ts zeytinyağı , kuru soğan , domates salça
 * Çıktı: id | Türkçe ad | kcal/100g | protein | fiyat (yoksa "—": markette alınmaz)
 */
import { readFileSync } from 'node:fs';
import type { IngredientsFile } from '../src/data/types.ts';

const { ingredients }: IngredientsFile = JSON.parse(readFileSync('src/data/ingredients.json', 'utf8'));
const lower = (s: string) => s.toLocaleLowerCase('tr-TR');

const queries = process.argv
  .slice(2)
  .join(' ')
  .split(',')
  .map((q) => lower(q).split(/\s+/).filter(Boolean))
  .filter((q) => q.length);

if (!queries.length) {
  console.error('Kullanım: node scripts/find-ingredient.ts <kelime...> [, <kelime...>]...');
  process.exit(1);
}

for (const words of queries) {
  const hits = ingredients.filter((i) => words.every((w) => lower(i.name.tr).includes(w) || i.id.includes(w)));
  console.log(`## ${words.join(' ')} (${hits.length})`);
  for (const i of hits.slice(0, 15))
    console.log(`${i.id} | ${i.name.tr} | ${i.per100g.kcal} | ${i.per100g.protein} | ${i.estPricePerKg ?? '—'}`);
}
