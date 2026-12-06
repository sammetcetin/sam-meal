import { calculateTargets, type CalorieTargets } from '@/core/calories';
import { generateWeekPlan, type WeekPlan } from '@/core/planner';
import { recipes } from '@/data/catalog';
import { completeProfile, useProfileStore } from '@/store/profile';

/** Planın istediği tekrar sınırı; tarif azsa üretici bunu gevşetebilir. */
export const REQUESTED_REPEAT_LIMIT = 2;

/** Hedeflere ve tohuma göre haftalık plan; tarif bulunamazsa null. (~2 ms; React Compiler önbelleğe alır.) */
function buildPlan(targets: CalorieTargets, seed: number): WeekPlan | null {
  try {
    return generateWeekPlan(recipes, targets, { seed, maxRepeatsPerWeek: REQUESTED_REPEAT_LIMIT });
  } catch {
    return null;
  }
}

/** Kayıtlı profilden hedefler ve haftalık plan. Plan ve market sekmeleri aynı planı görür. */
export function useWeekPlan(): { targets: CalorieTargets | null; plan: WeekPlan | null; planSeed: number } {
  const draft = useProfileStore((s) => s.draft);
  const planSeed = useProfileStore((s) => s.planSeed);
  const profile = completeProfile(draft);
  const targets = profile ? calculateTargets(profile) : null;
  const plan = targets ? buildPlan(targets, planSeed) : null;
  return { targets, plan, planSeed };
}
