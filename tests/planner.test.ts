import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { calculateTargets, type Profile } from '../src/core/calories.ts';
import { generateWeekPlan, PlanError, SERVING_MAX, SERVING_MIN, type WeekPlan } from '../src/core/planner.ts';
import type { Recipe, RecipesFile } from '../src/data/types.ts';

// Gerçek tarif verisiyle: tarifler değiştikçe planın hâlâ hedefleri tuttuğunu da denetler.
const { recipes }: RecipesFile = JSON.parse(readFileSync('src/data/recipes.json', 'utf8'));
const byId = new Map<string, Recipe>(recipes.map((r) => [r.id, r]));

const profiles: Record<string, Profile> = {
  kadin: { sex: 'kadin', ageYears: 30, heightCm: 165, weightKg: 60, activity: 'hafif', goal: 'koru' },
  erkek: { sex: 'erkek', ageYears: 40, heightCm: 180, weightKg: 90, activity: 'orta', goal: 'kilo-ver' },
  minimum: { sex: 'kadin', ageYears: 60, heightCm: 150, weightKg: 45, activity: 'hareketsiz', goal: 'kilo-ver' },
};
const targets = calculateTargets(profiles.kadin);
const dishes = (plan: WeekPlan) => plan.days.flatMap((d) => d.meals.flatMap((m) => m.dishes));

describe('generateWeekPlan', () => {
  it('aynı tohum aynı planı verir, farklı tohum farklı', () => {
    const a = generateWeekPlan(recipes, targets, { seed: 3 });
    assert.deepEqual(generateWeekPlan(recipes, targets, { seed: 3 }), a);
    assert.notDeepEqual(generateWeekPlan(recipes, targets, { seed: 4 }), a);
  });

  it('7 gün × 3 öğün; öğünler doğru türde, ana yemeğin yanında bir yan tabak', () => {
    const plan = generateWeekPlan(recipes, targets, { seed: 1 });
    assert.equal(plan.days.length, 7);
    for (const day of plan.days) {
      assert.deepEqual(
        day.meals.map((m) => m.meal),
        ['kahvalti', 'ogle', 'aksam'],
      );
      for (const m of day.meals) {
        const [main, ...rest] = m.dishes.map((d) => byId.get(d.recipeId)!);
        assert.ok(main.meals.includes(m.meal), `${main.id} ${m.meal} öğününe uygun değil`);
        if (m.meal === 'kahvalti') assert.equal(main.kind, 'kahvaltilik');
        else assert.ok(['ana-yemek', 'tek-kap'].includes(main.kind));
        if (main.kind === 'ana-yemek') assert.equal(rest.length, 1);
        for (const side of rest) assert.ok(['yan-yemek', 'salata', 'corba'].includes(side.kind));
      }
    }
  });

  it('bir gün içinde aynı tarif iki kez çıkmaz; haftalık tekrar sınırına uyar', () => {
    for (const maxRepeatsPerWeek of [1, 2]) {
      const plan = generateWeekPlan(recipes, targets, { seed: 2, maxRepeatsPerWeek });
      assert.equal(plan.repeatLimitUsed, maxRepeatsPerWeek);
      for (const day of plan.days) {
        const ids = day.meals.flatMap((m) => m.dishes.map((d) => d.recipeId));
        assert.equal(new Set(ids).size, ids.length);
      }
      const counts = new Map<string, number>();
      for (const d of dishes(plan)) counts.set(d.recipeId, (counts.get(d.recipeId) ?? 0) + 1);
      assert.ok(Math.max(...counts.values()) <= maxRepeatsPerWeek);
    }
  });

  it('porsiyonlar 0,5–2 aralığında ve 0,25 adımlı; gün toplamı tabakların toplamı', () => {
    const plan = generateWeekPlan(recipes, targets, { seed: 5 });
    for (const d of dishes(plan)) {
      assert.ok(d.servings >= SERVING_MIN && d.servings <= SERVING_MAX);
      assert.equal(d.servings % 0.25, 0);
      assert.equal(d.kcal, Math.round(byId.get(d.recipeId)!.perServing.kcal * d.servings));
    }
    for (const day of plan.days) {
      assert.equal(day.kcal, day.meals.flatMap((m) => m.dishes).reduce((s, d) => s + d.kcal, 0));
    }
  });

  it('her profilde ve tohumda bütün günler kalori aralığında; protein en az 6 gün', () => {
    for (const [name, p] of Object.entries(profiles)) {
      const t = calculateTargets(p);
      for (let seed = 1; seed <= 10; seed++) {
        const plan = generateWeekPlan(recipes, t, { seed });
        const kcalOk = plan.days.filter((d) => d.kcalOk).length;
        const proteinOk = plan.days.filter((d) => d.proteinOk).length;
        assert.equal(kcalOk, 7, `${name} tohum ${seed}: kalori ${kcalOk}/7`);
        assert.ok(proteinOk >= 6, `${name} tohum ${seed}: protein ${proteinOk}/7`);
      }
    }
  });

  it('diyet ve alerjen filtrelerine uyar', () => {
    const vegan = generateWeekPlan(recipes, targets, { seed: 1, diets: ['vegan'] });
    for (const d of dishes(vegan)) assert.ok(!byId.get(d.recipeId)!.contentTags.includes('hayvansal'), d.recipeId);
    assert.equal(vegan.days.filter((d) => d.kcalOk).length, 7);

    const noGluten = generateWeekPlan(recipes, targets, { seed: 1, excludeAllergens: ['gluten'] });
    for (const d of dishes(noGluten)) assert.ok(!byId.get(d.recipeId)!.allergens.includes('gluten'), d.recipeId);
    assert.equal(noGluten.repeatLimitUsed, 2);
  });

  it('az tarif kalınca hata vermez, tekrar sınırını gevşetip bildirir', () => {
    // Yalnız 2 kahvaltılık bırakılmış set: 7 güne 2 tekrarla yetmez.
    const twoBreakfasts = new Set(['menemen', 'tofu-menemen']);
    const sparse = recipes.filter((r) => r.kind !== 'kahvaltilik' || twoBreakfasts.has(r.id));
    const plan = generateWeekPlan(sparse, targets, { seed: 1 });
    assert.equal(plan.days.length, 7);
    assert.ok(plan.repeatLimitUsed > 2, `sınır ${plan.repeatLimitUsed}`);
    for (const day of plan.days) assert.ok(twoBreakfasts.has(day.meals[0].dishes[0].recipeId));
  });

  it('veri açıkları kapalı: kısıtlı diyetlerde de tekrar sınırı gevşemez', () => {
    // Tarif setinden bir kahvaltı silinirse ya da etiketler değişirse bu test uyarır.
    const filters = [
      { diets: ['vegan' as const] },
      { diets: ['vegan' as const, 'helal' as const], excludeAllergens: ['gluten' as const] },
      { excludeAllergens: ['gluten' as const, 'sut' as const] },
    ];
    for (const f of filters) {
      const plan = generateWeekPlan(recipes, targets, { seed: 1, ...f });
      assert.equal(plan.repeatLimitUsed, 2, JSON.stringify(f));
      assert.equal(plan.days.filter((d) => d.kcalOk).length, 7, JSON.stringify(f));
    }
  });

  it('bir öğün için uygun tarif yoksa PlanError fırlatır', () => {
    const noBreakfast = recipes.filter((r) => r.kind !== 'kahvaltilik');
    assert.throws(() => generateWeekPlan(noBreakfast, targets), PlanError);
  });
});
