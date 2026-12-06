/**
 * Haftalık plandan market listesi.
 *
 * Her tabak için tarifin malzemeleri, kişinin yediği porsiyona göre ölçeklenir:
 *   gram = tarif gramı / tarifin porsiyon sayısı × plandaki porsiyon
 * Aynı malzeme toplanır, reyonlara göre (AISLES sırasıyla) gruplanır, tahmini tutar hesaplanır.
 *
 * İlk sürüm "bu hafta yediklerin" miktarını verir; paket boyutuna yuvarlama ve hane
 * üyeleri sonra eklenecek.
 */
import { AISLES, type Aisle, type Ingredient, type Recipe } from '../data/types.ts';
import type { WeekPlan } from './planner.ts';

export type ShoppingItem = {
  ingredientId: string;
  grams: number;
  /** Tahmini tutar, TL; fiyatı bilinmiyorsa null. */
  estCost: number | null;
};

export type ShoppingAisle = { aisle: Aisle; items: ShoppingItem[] };

export type ShoppingList = {
  aisles: ShoppingAisle[];
  /** Fiyatı bilinen kalemlerin tahmini toplamı, TL. */
  totalCost: number;
  /** Fiyatı bilinmeyen kalem sayısı (toplama girmez). */
  unpricedCount: number;
};

export function buildShoppingList(
  plan: WeekPlan,
  recipeById: ReadonlyMap<string, Recipe>,
  ingredientById: ReadonlyMap<string, Ingredient>,
): ShoppingList {
  const grams = new Map<string, number>();
  for (const day of plan.days) {
    for (const meal of day.meals) {
      for (const dish of meal.dishes) {
        const recipe = recipeById.get(dish.recipeId);
        if (!recipe) throw new Error(`Bilinmeyen tarif: ${dish.recipeId}`);
        const factor = dish.servings / recipe.servings;
        for (const it of recipe.ingredients) {
          grams.set(it.ingredientId, (grams.get(it.ingredientId) ?? 0) + it.grams * factor);
        }
      }
    }
  }

  const byAisle = new Map<Aisle, ShoppingItem[]>();
  let totalCost = 0;
  let unpricedCount = 0;
  for (const [ingredientId, g] of grams) {
    const ing = ingredientById.get(ingredientId);
    if (!ing) throw new Error(`Bilinmeyen malzeme: ${ingredientId}`);
    const estCost = ing.estPricePerKg == null ? null : Math.round(((ing.estPricePerKg * g) / 1000) * 100) / 100;
    if (estCost == null) unpricedCount++;
    else totalCost += estCost;
    const list = byAisle.get(ing.aisle) ?? [];
    list.push({ ingredientId, grams: Math.round(g * 10) / 10, estCost });
    byAisle.set(ing.aisle, list);
  }

  // Reyon içinde en çok alınan üstte.
  const aisles = AISLES.filter((a) => byAisle.has(a)).map((aisle) => ({
    aisle,
    items: byAisle.get(aisle)!.sort((x, y) => y.grams - x.grams),
  }));
  return { aisles, totalCost: Math.round(totalCost * 100) / 100, unpricedCount };
}
