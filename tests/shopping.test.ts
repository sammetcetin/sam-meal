import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { calculateTargets } from '../src/core/calories.ts';
import { generateWeekPlan, type WeekPlan } from '../src/core/planner.ts';
import { buildShoppingList } from '../src/core/shopping.ts';
import { AISLES, type Ingredient, type IngredientsFile, type Recipe, type RecipesFile } from '../src/data/types.ts';

const { recipes }: RecipesFile = JSON.parse(readFileSync('src/data/recipes.json', 'utf8'));
const { ingredients }: IngredientsFile = JSON.parse(readFileSync('src/data/ingredients.json', 'utf8'));
const recipeById = new Map<string, Recipe>(recipes.map((r) => [r.id, r]));
const ingredientById = new Map<string, Ingredient>(ingredients.map((i) => [i.id, i]));

/** Elle kurulmuş tek günlük plan. */
function onePlan(dishes: { recipeId: string; servings: number }[]): WeekPlan {
  return {
    repeatLimitUsed: 2,
    days: [
      {
        meals: [{ meal: 'ogle', dishes: dishes.map((d) => ({ ...d, kcal: 0, protein: 0 })) }],
        kcal: 0,
        protein: 0,
        kcalOk: true,
        proteinOk: true,
      },
    ],
  };
}

describe('buildShoppingList', () => {
  it('malzemeyi yenen porsiyona göre ölçekler (4 porsiyonluk tarifin 1 porsiyonu = dörtte biri)', () => {
    const list = buildShoppingList(onePlan([{ recipeId: 'mercimek-corbasi', servings: 1 }]), recipeById, ingredientById);
    const item = list.aisles.flatMap((a) => a.items).find((i) => i.ingredientId === 'kirmizi-mercimek');
    assert.equal(item?.grams, 50); // 200 g / 4 × 1
  });

  it('aynı malzemeyi farklı tariflerden toplar', () => {
    const list = buildShoppingList(
      onePlan([
        { recipeId: 'mercimek-corbasi', servings: 2 }, // kuru soğan 100 / 4 × 2 = 50
        { recipeId: 'bulgur-pilavi', servings: 1 }, // kuru soğan 80 / 4 × 1 = 20
      ]),
      recipeById,
      ingredientById,
    );
    const onion = list.aisles.flatMap((a) => a.items).find((i) => i.ingredientId === 'kuru-sogan');
    assert.equal(onion?.grams, 70);
  });

  it('tutar = kg fiyatı × miktar; toplam kalemlerin toplamı', () => {
    const list = buildShoppingList(onePlan([{ recipeId: 'bulgur-pilavi', servings: 4 }]), recipeById, ingredientById);
    const items = list.aisles.flatMap((a) => a.items);
    const bulgur = items.find((i) => i.ingredientId === 'bulgur-pilavlik')!;
    assert.equal(bulgur.estCost, (ingredientById.get('bulgur-pilavlik')!.estPricePerKg! * 250) / 1000);
    const sum = items.reduce((s, i) => s + (i.estCost ?? 0), 0);
    assert.ok(Math.abs(sum - list.totalCost) < 0.01);
  });

  it('reyonlar AISLES sırasında; reyon içinde çoktan aza', () => {
    const t = calculateTargets({ sex: 'kadin', ageYears: 30, heightCm: 165, weightKg: 60, activity: 'hafif', goal: 'koru' });
    const list = buildShoppingList(generateWeekPlan(recipes, t, { seed: 1 }), recipeById, ingredientById);
    const order = list.aisles.map((a) => AISLES.indexOf(a.aisle));
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
    for (const a of list.aisles) {
      for (let i = 1; i < a.items.length; i++) assert.ok(a.items[i - 1].grams >= a.items[i].grams);
      for (const it of a.items) assert.equal(ingredientById.get(it.ingredientId)!.aisle, a.aisle);
    }
    // Haftalık plan: makul bir liste ve tutar.
    const count = list.aisles.reduce((s, a) => s + a.items.length, 0);
    assert.ok(count > 20, `${count} kalem`);
    assert.ok(list.totalCost > 100, `${list.totalCost} TL`);
  });

  it('bilinmeyen tarifte hata verir', () => {
    assert.throws(() => buildShoppingList(onePlan([{ recipeId: 'yok', servings: 1 }]), recipeById, ingredientById));
  });
});
