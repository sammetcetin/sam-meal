/**
 * Onboarding'deki beslenme ve alerji tercihleri, ve bunların plan filtrelerine çevrilmesi.
 * Saf TypeScript (testler Node ile doğrudan çalıştırır).
 */
import type { Allergen, Diet } from '../data/types.ts';

/** Beslenme tipi: tek seçim. "hepsi" kısıt yok demektir. Helal ayrı, birlikte seçilebilir. */
export const EATING_STYLES = ['hepsi', 'pesketaryen', 'vejetaryen', 'vegan'] as const;
export type EatingStyle = (typeof EATING_STYLES)[number];

export type Preferences = {
  eating?: EatingStyle;
  halal: boolean;
  allergens: Allergen[];
};

export const DEFAULT_PREFERENCES: Preferences = { halal: false, allergens: [] };

/** Plan üreticinin `diets` ve `excludeAllergens` seçenekleri. */
export function planFilters(p: Preferences): { diets: Diet[]; excludeAllergens: Allergen[] } {
  const diets: Diet[] = [];
  if (p.eating && p.eating !== 'hepsi') diets.push(p.eating);
  if (p.halal) diets.push('helal');
  return { diets, excludeAllergens: [...p.allergens] };
}

/** Alerjeni ekler ya da çıkarır (sırayı korur, tekrar eklemez). */
export function toggleAllergen(list: readonly Allergen[], a: Allergen): Allergen[] {
  return list.includes(a) ? list.filter((x) => x !== a) : [...list, a];
}
