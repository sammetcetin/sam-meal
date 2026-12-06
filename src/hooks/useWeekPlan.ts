import { calculateTargets, type CalorieTargets } from '@/core/calories';
import { generateWeekPlan, type WeekPlan } from '@/core/planner';
import { planFilters, type Preferences } from '@/core/preferences';
import { recipes } from '@/data/catalog';
import { completeProfile, useProfileStore } from '@/store/profile';

/** Planın istediği tekrar sınırı; tarif azsa üretici bunu gevşetebilir. */
export const REQUESTED_REPEAT_LIMIT = 2;

/** Hedeflere, tercihlere ve tohuma göre haftalık plan; uygun tarif yoksa null. (~2 ms; React Compiler önbelleğe alır.) */
function buildPlan(targets: CalorieTargets, prefs: Preferences, seed: number): WeekPlan | null {
  try {
    return generateWeekPlan(recipes, targets, {
      seed,
      maxRepeatsPerWeek: REQUESTED_REPEAT_LIMIT,
      ...planFilters(prefs),
    });
  } catch {
    return null;
  }
}

/** Kayıtlı profil ve tercihlerden hedefler ve haftalık plan. Plan ve market sekmeleri aynı planı görür. */
export function useWeekPlan(): {
  targets: CalorieTargets | null;
  plan: WeekPlan | null;
  planSeed: number;
  planStart: string;
} {
  const draft = useProfileStore((s) => s.draft);
  const planSeed = useProfileStore((s) => s.planSeed);
  const prefs = useProfileStore((s) => s.prefs);
  const planStart = useProfileStore((s) => s.planStart);
  const profile = completeProfile(draft);
  const targets = profile ? calculateTargets(profile) : null;
  const plan = targets ? buildPlan(targets, prefs, planSeed) : null;
  return { targets, plan, planSeed, planStart };
}
