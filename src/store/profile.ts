import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import Storage from 'expo-sqlite/kv-store';
import type { ActivityLevel, Goal, Profile, Sex } from '@/core/calories';
import { DEFAULT_PREFERENCES, toggleAllergen, type EatingStyle, type Preferences } from '@/core/preferences';
import { dateKey } from '@/core/tracking';
import type { Allergen } from '@/data/types';

/**
 * Kullanıcının profili: onboarding boyunca doldurulur, cihazda kalıcı saklanır.
 * Depolama: expo-sqlite'ın anahtar-değer deposu (telefonda SQLite dosyası, web'de wa-sqlite).
 * Plan ve alışveriş listesi gibi tablolu veriler için ileride Drizzle eklenecek.
 */
type ProfileDraft = Partial<Profile>;

type ProfileState = {
  draft: ProfileDraft;
  /** Onboarding sonunda hedefler onaylandı mı? true ise uygulama doğrudan plana açılır. */
  onboarded: boolean;
  /** Beslenme tipi, helal ve alerjiler: planın filtreleri. */
  prefs: Preferences;
  /** Haftalık planın tohumu: aynı tohum aynı planı verir; "Planı yenile" artırır. */
  planSeed: number;
  /** Planın 1. gününün tarihi ("YYYY-AA-GG"); bugün planın hangi günü, buradan hesaplanır. */
  planStart: string;
  setGoal: (goal: Goal) => void;
  setSex: (sex: Sex) => void;
  setBody: (body: Partial<Pick<Profile, 'ageYears' | 'heightCm' | 'weightKg'>>) => void;
  setActivity: (activity: ActivityLevel) => void;
  setEating: (eating: EatingStyle) => void;
  setHalal: (halal: boolean) => void;
  toggleAllergen: (allergen: Allergen) => void;
  clearAllergens: () => void;
  finishOnboarding: () => void;
  regeneratePlan: () => void;
  reset: () => void;
};

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      draft: {},
      onboarded: false,
      prefs: DEFAULT_PREFERENCES,
      planSeed: 1,
      planStart: dateKey(new Date()),
      setGoal: (goal) => set((s) => ({ draft: { ...s.draft, goal } })),
      setSex: (sex) => set((s) => ({ draft: { ...s.draft, sex } })),
      setBody: (body) => set((s) => ({ draft: { ...s.draft, ...body } })),
      setActivity: (activity) => set((s) => ({ draft: { ...s.draft, activity } })),
      setEating: (eating) => set((s) => ({ prefs: { ...s.prefs, eating } })),
      setHalal: (halal) => set((s) => ({ prefs: { ...s.prefs, halal } })),
      toggleAllergen: (a) => set((s) => ({ prefs: { ...s.prefs, allergens: toggleAllergen(s.prefs.allergens, a) } })),
      clearAllergens: () => set((s) => ({ prefs: { ...s.prefs, allergens: [] } })),
      finishOnboarding: () => set({ onboarded: true, planStart: dateKey(new Date()) }),
      regeneratePlan: () => set((s) => ({ planSeed: s.planSeed + 1, planStart: dateKey(new Date()) })),
      reset: () =>
        set({ draft: {}, onboarded: false, prefs: DEFAULT_PREFERENCES, planSeed: 1, planStart: dateKey(new Date()) }),
    }),
    {
      name: 'profile',
      // 2: planStart eklendi. Eski kayıtlarda yoksa bir kez bugüne ayarlanır (ve kaydedilir).
      version: 2,
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<ProfileState>;
        if (version < 2 && !state.planStart) return { ...state, planStart: dateKey(new Date()) } as ProfileState;
        return state as ProfileState;
      },
      storage: createJSONStorage(() => Storage),
      partialize: (s) => ({
        draft: s.draft,
        onboarded: s.onboarded,
        prefs: s.prefs,
        planSeed: s.planSeed,
        planStart: s.planStart,
      }),
    },
  ),
);

/** Kayıtlı profil depodan okunana kadar false; ilk ekran buna göre karar verir. */
export function useProfileHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useProfileStore.persist.onFinishHydration(onChange),
    () => useProfileStore.persist.hasHydrated(),
    () => false,
  );
}

/** Taslak tüm alanları içeriyorsa tam profil, yoksa null. */
export function completeProfile(d: ProfileDraft): Profile | null {
  const { sex, ageYears, heightCm, weightKg, activity, goal } = d;
  if (!sex || !activity || !goal || ageYears == null || heightCm == null || weightKg == null) return null;
  return { sex, ageYears, heightCm, weightKg, activity, goal };
}
