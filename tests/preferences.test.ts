import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { calculateTargets } from '../src/core/calories.ts';
import { generateWeekPlan } from '../src/core/planner.ts';
import { DEFAULT_PREFERENCES, planFilters, toggleAllergen } from '../src/core/preferences.ts';
import type { Recipe, RecipesFile } from '../src/data/types.ts';

describe('planFilters', () => {
  it('varsayılan ve "hepsi": kısıt yok', () => {
    assert.deepEqual(planFilters(DEFAULT_PREFERENCES), { diets: [], excludeAllergens: [] });
    assert.deepEqual(planFilters({ ...DEFAULT_PREFERENCES, eating: 'hepsi' }).diets, []);
  });

  it('beslenme tipi ve helal birlikte diyet listesine girer', () => {
    assert.deepEqual(planFilters({ eating: 'vejetaryen', halal: true, allergens: [] }).diets, ['vejetaryen', 'helal']);
    assert.deepEqual(planFilters({ eating: 'hepsi', halal: true, allergens: [] }).diets, ['helal']);
  });

  it('alerjenler aynen dışlanır', () => {
    assert.deepEqual(planFilters({ halal: false, allergens: ['gluten', 'susam'] }).excludeAllergens, ['gluten', 'susam']);
  });
});

describe('toggleAllergen', () => {
  it('yoksa ekler, varsa çıkarır', () => {
    assert.deepEqual(toggleAllergen([], 'sut'), ['sut']);
    assert.deepEqual(toggleAllergen(['sut', 'gluten'], 'sut'), ['gluten']);
  });
});

describe('tercihlerle plan', () => {
  const { recipes }: RecipesFile = JSON.parse(readFileSync('src/data/recipes.json', 'utf8'));
  const byId = new Map<string, Recipe>(recipes.map((r) => [r.id, r]));
  const t = calculateTargets({ sex: 'kadin', ageYears: 30, heightCm: 165, weightKg: 60, activity: 'hafif', goal: 'koru' });

  it('vejetaryen + helal + glutensiz: plandaki her tarif uyar', () => {
    const filters = planFilters({ eating: 'vejetaryen', halal: true, allergens: ['gluten'] });
    const plan = generateWeekPlan(recipes, t, { seed: 1, ...filters });
    for (const day of plan.days) {
      for (const dish of day.meals.flatMap((m) => m.dishes)) {
        const r = byId.get(dish.recipeId)!;
        assert.ok(!r.contentTags.some((x) => ['et', 'deniz-urunu', 'jelatin', 'domuz', 'alkol'].includes(x)), r.id);
        assert.ok(!r.allergens.includes('gluten'), r.id);
      }
    }
  });
});
