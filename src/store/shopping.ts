import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import Storage from 'expo-sqlite/kv-store';

/**
 * Market listesinde işaretlenen ("alındı") kalemler. Liste plana bağlı olduğu için işaretler
 * planın tohumuyla saklanır; plan yenilenince (tohum değişince) işaretler sıfırlanır.
 */
type ShoppingState = {
  planSeed: number | null;
  checked: Record<string, true>;
  toggle: (planSeed: number, ingredientId: string) => void;
  clear: () => void;
};

export const useShoppingStore = create<ShoppingState>()(
  persist(
    (set) => ({
      planSeed: null,
      checked: {},
      toggle: (planSeed, id) =>
        set((s) => {
          const checked = s.planSeed === planSeed ? { ...s.checked } : {};
          if (checked[id]) delete checked[id];
          else checked[id] = true;
          return { planSeed, checked };
        }),
      clear: () => set({ checked: {} }),
    }),
    { name: 'shopping', version: 1, storage: createJSONStorage(() => Storage) },
  ),
);

/** Bu planın işaretli kalemleri (başka planın işaretleri sayılmaz). */
export function useCheckedItems(planSeed: number): Record<string, true> {
  const seed = useShoppingStore((s) => s.planSeed);
  const checked = useShoppingStore((s) => s.checked);
  return seed === planSeed ? checked : EMPTY;
}
const EMPTY: Record<string, true> = {};
