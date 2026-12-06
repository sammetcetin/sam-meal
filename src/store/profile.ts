import { create } from 'zustand';
import type { ActivityLevel, Goal, Profile, Sex } from '@/core/calories';

/**
 * Onboarding boyunca doldurulan profil taslağı.
 * Şimdilik yalnız bellekte; kalıcı kayıt (expo-sqlite) sonraki adımda eklenecek.
 */
type ProfileDraft = Partial<Profile>;

type ProfileState = {
  draft: ProfileDraft;
  setGoal: (goal: Goal) => void;
  setSex: (sex: Sex) => void;
  setBody: (body: Partial<Pick<Profile, 'ageYears' | 'heightCm' | 'weightKg'>>) => void;
  setActivity: (activity: ActivityLevel) => void;
  reset: () => void;
};

export const useProfileStore = create<ProfileState>()((set) => ({
  draft: {},
  setGoal: (goal) => set((s) => ({ draft: { ...s.draft, goal } })),
  setSex: (sex) => set((s) => ({ draft: { ...s.draft, sex } })),
  setBody: (body) => set((s) => ({ draft: { ...s.draft, ...body } })),
  setActivity: (activity) => set((s) => ({ draft: { ...s.draft, activity } })),
  reset: () => set({ draft: {} }),
}));

/** Taslak tüm alanları içeriyorsa tam profil, yoksa null. */
export function completeProfile(d: ProfileDraft): Profile | null {
  const { sex, ageYears, heightCm, weightKg, activity, goal } = d;
  if (!sex || !activity || !goal || ageYears == null || heightCm == null || weightKg == null) return null;
  return { sex, ageYears, heightCm, weightKg, activity, goal };
}
