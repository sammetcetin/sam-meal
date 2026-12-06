/**
 * Günlük takip: tarih anahtarları, planın bugünkü günü, yenen öğünlerin toplamı ve seri.
 * Saf TypeScript; tarih hesapları yerel saatle yapılır ("bugün" kullanıcının günüdür).
 */
import type { Meal } from '../data/types.ts';
import type { DayPlan } from './planner.ts';

/** Yerel tarihten "YYYY-AA-GG". */
export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** "YYYY-AA-GG" → yerel gece yarısı. */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** İki tarih anahtarı arasındaki gün farkı (b − a); yaz saati geçişlerinden etkilenmez. */
export function daysBetween(a: string, b: string): number {
  const utc = (k: string) => {
    const [y, m, d] = k.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(b) - utc(a)) / 86_400_000);
}

export function addDays(key: string, days: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

/** Planın başladığı günden bu yana bugünün plan günü (0..planLength-1); plan haftalık döner. */
export function planDayIndex(planStart: string, today: string, planLength = 7): number {
  const diff = daysBetween(planStart, today);
  return ((diff % planLength) + planLength) % planLength;
}

/** O gün işaretlenen öğünler. */
export type EatenMeals = Partial<Record<Meal, true>>;
/** Tarih anahtarı → işaretlenen öğünler. */
export type EatenLog = Record<string, EatenMeals>;

/** Planın günündeki işaretli öğünlerin kalori ve proteini (plandaki porsiyonlarla). */
export function eatenTotals(day: DayPlan, eaten: EatenMeals | undefined): { kcal: number; protein: number } {
  let kcal = 0;
  let protein = 0;
  for (const m of day.meals) {
    if (!eaten?.[m.meal]) continue;
    for (const d of m.dishes) {
      kcal += d.kcal;
      protein += d.protein;
    }
  }
  return { kcal, protein: Math.round(protein * 10) / 10 };
}

/**
 * Seri: en az bir öğünün işaretlendiği ardışık gün sayısı. Bugün henüz işaretlenmediyse
 * seri dünden sayılır (gün bitmeden seri bozulmuş sayılmaz).
 */
export function streak(log: EatenLog, today: string): number {
  const marked = (k: string) => Object.values(log[k] ?? {}).some(Boolean);
  let day = marked(today) ? today : addDays(today, -1);
  let n = 0;
  while (marked(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}
