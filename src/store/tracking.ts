import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import Storage from 'expo-sqlite/kv-store';
import type { EatenLog } from '@/core/tracking';
import type { Meal } from '@/data/types';

/** Hangi gün hangi öğünlerin yendiği ("Yedim" işaretleri). Tarihe göre kalıcı. */
type TrackingState = {
  eaten: EatenLog;
  toggleMeal: (date: string, meal: Meal) => void;
};

export const useTrackingStore = create<TrackingState>()(
  persist(
    (set) => ({
      eaten: {},
      toggleMeal: (date, meal) =>
        set((s) => {
          const day = { ...s.eaten[date] };
          if (day[meal]) delete day[meal];
          else day[meal] = true;
          return { eaten: { ...s.eaten, [date]: day } };
        }),
    }),
    { name: 'tracking', version: 1, storage: createJSONStorage(() => Storage) },
  ),
);
