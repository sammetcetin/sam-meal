/**
 * Haftalık plan üretici (ilk, basit sürüm).
 *
 * Her gün için öğün yuvalarını uygun türde tariflerle doldurur, porsiyonları günlük kaloriye
 * oturtur ve birçok aday gün arasından en iyisini seçer:
 *   puan = kalori sapması + protein açığı + haftalık tekrar cezası (küçük olan iyi)
 *
 * Saf TypeScript; tarifler dışarıdan verilir (testler gerçek recipes.json ile çalışır).
 * Rastgelelik tohumludur: aynı girdi her zaman aynı planı verir.
 */
import type { Allergen, Diet, Meal, Recipe, RecipeKind } from '../data/types.ts';
import { fitsDiet } from '../data/diet.ts';

export type PlanTargets = { kcal: number; kcalRange: [number, number]; proteinG: number };

export type PlanOptions = {
  days?: number;
  meals?: Meal[];
  diets?: Diet[];
  excludeAllergens?: Allergen[];
  /**
   * Bir tarif haftada en fazla kaç kez çıkabilir. Filtrelerden sonra yeterli tarif kalmazsa
   * plan yine kurulur, sınır gerektiği kadar gevşetilir (`WeekPlan.repeatLimitUsed`).
   */
  maxRepeatsPerWeek?: number;
  /** Her gün için denenecek aday sayısı (çok olursa yavaşlar, az olursa sonuç kötüleşir). */
  candidatesPerDay?: number;
  seed?: number;
};

export type PlannedDish = {
  recipeId: string;
  /** Kişinin yediği porsiyon sayısı (0,5–2, 0,25 adımla). */
  servings: number;
  kcal: number;
  protein: number;
};

export type PlannedMeal = { meal: Meal; dishes: PlannedDish[] };

export type DayPlan = {
  meals: PlannedMeal[];
  kcal: number;
  protein: number;
  /** Günlük kalori hedef aralığında mı? */
  kcalOk: boolean;
  /** Protein hedefinin en az %90'ı karşılandı mı? */
  proteinOk: boolean;
};

export type WeekPlan = {
  days: DayPlan[];
  /** Kullanılan tekrar sınırı. İstenenden büyükse tarif azlığı yüzünden gevşetildi (arayüz söyleyebilir). */
  repeatLimitUsed: number;
};

export class PlanError extends Error {}

/** Öğüne göre ana tabağın olabileceği türler. */
const MAIN_KINDS: Record<Meal, RecipeKind[]> = {
  kahvalti: ['kahvaltilik'],
  ogle: ['ana-yemek', 'tek-kap'],
  aksam: ['ana-yemek', 'tek-kap'],
  ara: ['atistirmalik', 'meze', 'tatli'],
};
/** Ana yemeğin yanına eklenebilecek türler. */
const SIDE_KINDS: RecipeKind[] = ['yan-yemek', 'salata', 'corba'];

export const SERVING_MIN = 0.5;
export const SERVING_MAX = 2;
const SERVING_STEP = 0.25;
const PROTEIN_OK_SHARE = 0.9;

/** Küçük, tohumlu rastgele sayı üreteci (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(list: T[], r: () => number): T => list[Math.floor(r() * list.length)];
const roundServing = (s: number) =>
  Math.min(SERVING_MAX, Math.max(SERVING_MIN, Math.round(s / SERVING_STEP) * SERVING_STEP));

export function generateWeekPlan(recipes: Recipe[], targets: PlanTargets, options: PlanOptions = {}): WeekPlan {
  const {
    days = 7,
    meals = ['kahvalti', 'ogle', 'aksam'],
    diets = [],
    excludeAllergens = [],
    maxRepeatsPerWeek = 2,
    candidatesPerDay = 60,
    seed = 1,
  } = options;

  const allowed = recipes.filter(
    (r) =>
      diets.every((d) => fitsDiet(r.contentTags, d)) && !r.allergens.some((a) => excludeAllergens.includes(a)),
  );
  const byMeal = (meal: Meal, kinds: RecipeKind[]) =>
    allowed.filter((r) => r.meals.includes(meal) && kinds.includes(r.kind));

  const mains = Object.fromEntries(meals.map((m) => [m, byMeal(m, MAIN_KINDS[m])])) as Record<Meal, Recipe[]>;
  for (const m of meals) if (!mains[m].length) throw new PlanError(`"${m}" öğünü için uygun tarif yok`);
  const sides = Object.fromEntries(meals.map((m) => [m, byMeal(m, SIDE_KINDS)])) as Record<Meal, Recipe[]>;

  const r = rng(seed);
  const used = new Map<string, number>();
  const plan: DayPlan[] = [];
  let repeatLimit = maxRepeatsPerWeek;

  /** Verilen tekrar sınırıyla en iyi aday gün; hiçbiri kurulamazsa null. */
  const bestDay = (limit: number): DayPlan | null => {
    let best: DayPlan | null = null;
    let bestScore = Infinity;
    for (let c = 0; c < candidatesPerDay; c++) {
      const day = buildDay(meals, mains, sides, used, limit, targets, r);
      if (!day) continue;
      const score = scoreDay(day, targets, used);
      if (score < bestScore) {
        best = day;
        bestScore = score;
      }
    }
    return best;
  };

  for (let d = 0; d < days; d++) {
    let day = bestDay(repeatLimit);
    // Sınırla kurulamıyorsa (az tarif kaldıysa) sınırı bir artırıp yeniden dene.
    while (!day && repeatLimit < days) day = bestDay(++repeatLimit);
    if (!day) throw new PlanError(`Gün ${d + 1} için plan kurulamadı`);
    for (const m of day.meals) for (const dish of m.dishes) used.set(dish.recipeId, (used.get(dish.recipeId) ?? 0) + 1);
    plan.push(day);
  }
  return { days: plan, repeatLimitUsed: repeatLimit };
}

function buildDay(
  meals: Meal[],
  mains: Record<Meal, Recipe[]>,
  sides: Record<Meal, Recipe[]>,
  used: Map<string, number>,
  maxRepeats: number,
  targets: PlanTargets,
  r: () => number,
): DayPlan | null {
  const today = new Set<string>();
  const usable = (x: Recipe) => !today.has(x.id) && (used.get(x.id) ?? 0) < maxRepeats;
  const chosen: { meal: Meal; recipes: Recipe[] }[] = [];

  for (const meal of meals) {
    const options = mains[meal].filter(usable);
    if (!options.length) return null;
    const main = pick(options, r);
    today.add(main.id);
    const dishes = [main];
    if (main.kind === 'ana-yemek') {
      const sideOptions = sides[meal].filter(usable);
      if (sideOptions.length) {
        const side = pick(sideOptions, r);
        today.add(side.id);
        dishes.push(side);
      }
    }
    chosen.push({ meal, recipes: dishes });
  }

  // Tüm tabakları aynı oranda ölçekleyip günlük hedefe oturt; sonra porsiyonları yuvarla.
  const base = chosen.flatMap((c) => c.recipes).reduce((s, x) => s + x.perServing.kcal, 0);
  const factor = base > 0 ? targets.kcal / base : 1;

  const items = chosen.flatMap(({ recipes }) => recipes.map((x) => ({ recipe: x, servings: roundServing(factor) })));

  // İnce ayar: 0,25'lik yuvarlama günlüğü hedeften uzaklaştırdıysa, farkı en çok kapatan tabağın
  // porsiyonunu bir adım oynat; iyileşme kalmayana kadar tekrarla.
  const total = () => items.reduce((s, it) => s + it.recipe.perServing.kcal * it.servings, 0);
  for (let i = 0; i < 12; i++) {
    const diff = targets.kcal - total();
    let bestIdx = -1;
    let bestStep = 0;
    let bestGap = Math.abs(diff);
    items.forEach((it, idx) => {
      for (const step of [SERVING_STEP, -SERVING_STEP]) {
        const next = it.servings + step;
        if (next < SERVING_MIN || next > SERVING_MAX) continue;
        const gap = Math.abs(diff - it.recipe.perServing.kcal * step);
        if (gap < bestGap) {
          bestGap = gap;
          bestIdx = idx;
          bestStep = step;
        }
      }
    });
    if (bestIdx < 0) break;
    items[bestIdx].servings += bestStep;
  }

  // Protein ayarı: protein hedefin altındaysa, günlük kalori aralığını bozmadan proteini yoğun bir
  // tabağı bir adım artırıp proteini zayıf bir tabağı bir adım azalt; en çok protein kazandıran
  // değişimi seç, kazanç kalmayana kadar tekrarla.
  const sum = (key: 'kcal' | 'protein') =>
    items.reduce((s, it) => s + it.recipe.perServing[key] * it.servings, 0);
  for (let i = 0; i < 12 && sum('protein') < targets.proteinG; i++) {
    const kcalNow = sum('kcal');
    let best: { up: number; down: number; gain: number } | null = null;
    items.forEach((up, u) => {
      if (up.servings + SERVING_STEP > SERVING_MAX) return;
      items.forEach((down, d) => {
        if (u === d || down.servings - SERVING_STEP < SERVING_MIN) return;
        const kcalNext =
          kcalNow + (up.recipe.perServing.kcal - down.recipe.perServing.kcal) * SERVING_STEP;
        if (kcalNext < targets.kcalRange[0] || kcalNext > targets.kcalRange[1]) return;
        const gain = (up.recipe.perServing.protein - down.recipe.perServing.protein) * SERVING_STEP;
        if (gain > 0.5 && (!best || gain > best.gain)) best = { up: u, down: d, gain };
      });
    });
    if (!best) break;
    const { up, down } = best as { up: number; down: number; gain: number };
    items[up].servings += SERVING_STEP;
    items[down].servings -= SERVING_STEP;
  }

  let kcal = 0;
  let protein = 0;
  let k = 0;
  const plannedMeals: PlannedMeal[] = chosen.map(({ meal, recipes }) => ({
    meal,
    dishes: recipes.map((x) => {
      const servings = items[k++].servings;
      const dish = {
        recipeId: x.id,
        servings,
        kcal: Math.round(x.perServing.kcal * servings),
        protein: Math.round(x.perServing.protein * servings * 10) / 10,
      };
      kcal += dish.kcal;
      protein += dish.protein;
      return dish;
    }),
  }));

  protein = Math.round(protein * 10) / 10;
  return {
    meals: plannedMeals,
    kcal,
    protein,
    kcalOk: kcal >= targets.kcalRange[0] && kcal <= targets.kcalRange[1],
    proteinOk: protein >= targets.proteinG * PROTEIN_OK_SHARE,
  };
}

function scoreDay(day: DayPlan, targets: PlanTargets, used: Map<string, number>): number {
  const kcalDev = Math.abs(day.kcal - targets.kcal) / targets.kcal;
  const proteinGap = Math.max(0, targets.proteinG - day.protein) / targets.proteinG;
  const repeats = day.meals.flatMap((m) => m.dishes).reduce((s, x) => s + (used.get(x.recipeId) ?? 0), 0);
  return kcalDev * 3 + proteinGap * 2 + repeats * 0.15;
}
