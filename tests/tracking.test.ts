import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { DayPlan } from '../src/core/planner.ts';
import { addDays, dateKey, daysBetween, eatenTotals, planDayIndex, streak } from '../src/core/tracking.ts';

describe('tarih anahtarları', () => {
  it('yerel tarihi YYYY-AA-GG yapar', () => {
    assert.equal(dateKey(new Date(2026, 11, 6, 23, 59)), '2026-12-06');
    assert.equal(dateKey(new Date(2027, 0, 1)), '2027-01-01');
  });

  it('gün farkı ve gün ekleme; ay ve yıl sınırları, yaz saati', () => {
    assert.equal(daysBetween('2026-12-30', '2027-01-02'), 3);
    assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2); // Avrupa yaz saati geçişi
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  });
});

describe('planDayIndex', () => {
  it('başlangıçtan bugüne günü verir, 7 günde başa döner', () => {
    assert.equal(planDayIndex('2026-12-06', '2026-12-06'), 0);
    assert.equal(planDayIndex('2026-12-06', '2026-12-09'), 3);
    assert.equal(planDayIndex('2026-12-06', '2026-12-13'), 0);
    assert.equal(planDayIndex('2026-12-06', '2026-12-05'), 6); // saat geri alınmış cihaz
  });
});

describe('eatenTotals', () => {
  const day: DayPlan = {
    kcal: 1800,
    protein: 90,
    kcalOk: true,
    proteinOk: true,
    meals: [
      { meal: 'kahvalti', dishes: [{ recipeId: 'a', servings: 1, kcal: 400, protein: 20 }] },
      {
        meal: 'ogle',
        dishes: [
          { recipeId: 'b', servings: 1, kcal: 500, protein: 30.5 },
          { recipeId: 'c', servings: 1, kcal: 200, protein: 5 },
        ],
      },
      { meal: 'aksam', dishes: [{ recipeId: 'd', servings: 1, kcal: 700, protein: 34.5 }] },
    ],
  };

  it('yalnız işaretli öğünleri toplar', () => {
    assert.deepEqual(eatenTotals(day, undefined), { kcal: 0, protein: 0 });
    assert.deepEqual(eatenTotals(day, { kahvalti: true, ogle: true }), { kcal: 1100, protein: 55.5 });
    assert.deepEqual(eatenTotals(day, { kahvalti: true, ogle: true, aksam: true }), { kcal: 1800, protein: 90 });
  });
});

describe('streak', () => {
  it('ardışık işaretli günleri sayar; bugün boşsa dünden başlar', () => {
    const log = {
      '2026-12-03': { kahvalti: true as const },
      '2026-12-04': { aksam: true as const },
      '2026-12-05': { ogle: true as const },
    };
    assert.equal(streak(log, '2026-12-05'), 3);
    assert.equal(streak(log, '2026-12-06'), 3); // bugün henüz işaretlenmedi
    assert.equal(streak({ ...log, '2026-12-06': { kahvalti: true } }, '2026-12-06'), 4);
    assert.equal(streak(log, '2026-12-07'), 0); // dün boş: seri bozuldu
    assert.equal(streak({}, '2026-12-06'), 0);
  });
});
