import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateTargets, portionFactor, validateProfile, type Profile } from '../src/core/calories.ts';

// Beklenen değerler elle hesaplandı (Mifflin-St Jeor).
const kadin: Profile = { sex: 'kadin', ageYears: 30, heightCm: 165, weightKg: 60, activity: 'hafif', goal: 'koru' };
const erkek: Profile = { sex: 'erkek', ageYears: 40, heightCm: 180, weightKg: 90, activity: 'orta', goal: 'kilo-ver' };

describe('calculateTargets', () => {
  it('kadın, koru: BMR = 10·60 + 6,25·165 − 5·30 − 161 = 1320,25', () => {
    const t = calculateTargets(kadin);
    assert.equal(t.bmr, 1320);
    assert.deepEqual(
      [t.breakdown.weightTerm, t.breakdown.heightTerm, t.breakdown.ageTerm, t.breakdown.sexConstant],
      [600, 1031.3, 150, -161],
    );
    assert.equal(t.tdee, 1815); // 1320,25 × 1,375 = 1815,3
    assert.equal(t.kcal, 1820); // 10'a yuvarlı
    assert.deepEqual(t.kcalRange, [1730, 1910]); // ± %5
    assert.equal(t.breakdown.floorApplied, false);
  });

  it('kadın, koru: protein 1,2 g/kg; yağ %30; kalan karbonhidrat', () => {
    const t = calculateTargets(kadin);
    assert.equal(t.breakdown.bmi, 22);
    assert.equal(t.proteinG, 72); // 60 × 1,2
    assert.equal(t.fatG, 61); // 1820 × 0,3 / 9 = 60,7
    assert.equal(t.carbsG, 246); // (1820 − 72·4 − 61·9) / 4 = 245,75
  });

  it('erkek, kilo ver: %20 açık', () => {
    const t = calculateTargets(erkek);
    assert.equal(t.bmr, 1830); // 900 + 1125 − 200 + 5
    assert.equal(t.tdee, 2837); // 1830 × 1,55 = 2836,5
    assert.equal(t.kcal, 2270); // 2836,5 × 0,8 = 2269,2
  });

  it('BMI 25 üstünde protein, BMI 25 kilosuna göre hesaplanır', () => {
    const t = calculateTargets(erkek);
    assert.equal(t.breakdown.bmi, 27.8);
    assert.equal(t.breakdown.proteinWeightKg, 81); // 25 × 1,8²
    assert.equal(t.proteinG, 130); // 81 × 1,6 = 129,6
  });

  it('hedef cinsiyete göre alt sınırın altına inmez', () => {
    const t = calculateTargets({ sex: 'kadin', ageYears: 60, heightCm: 150, weightKg: 45, activity: 'hareketsiz', goal: 'kilo-ver' });
    assert.equal(t.breakdown.floorApplied, true); // 926,5 × 1,2 × 0,8 = 889
    assert.equal(t.kcal, 1200);
  });

  it('kas yap: %10 fazla ve 1,8 g/kg protein', () => {
    const t = calculateTargets({ ...kadin, goal: 'kas-yap' });
    assert.equal(t.kcal, 2000); // 1815,3 × 1,1 = 1996,9
    assert.equal(t.proteinG, 108); // 60 × 1,8
  });

  it('makroların enerjisi hedef kaloriyle tutarlı (±5 kcal)', () => {
    for (const goal of ['kilo-ver', 'koru', 'kas-yap'] as const) {
      for (const activity of ['hareketsiz', 'orta', 'cok-yuksek'] as const) {
        const t = calculateTargets({ ...erkek, goal, activity });
        const fromMacros = t.proteinG * 4 + t.fatG * 9 + t.carbsG * 4;
        assert.ok(Math.abs(fromMacros - t.kcal) <= 5, `${goal}/${activity}: ${fromMacros} ≠ ${t.kcal}`);
      }
    }
  });

  it('geçersiz profilde hata fırlatır', () => {
    assert.throws(() => calculateTargets({ ...kadin, ageYears: 10 }), RangeError);
  });
});

describe('validateProfile', () => {
  it('geçerli profil için boş dizi döner', () => {
    assert.deepEqual(validateProfile(kadin), []);
  });

  it('aralık dışı ve sayı olmayan alanları bildirir', () => {
    const errors = validateProfile({ ...kadin, heightCm: 90, weightKg: Number.NaN });
    assert.deepEqual(
      errors.map((e) => e.field),
      ['heightCm', 'weightKg'],
    );
    assert.deepEqual(errors[0], { field: 'heightCm', min: 120, max: 230 });
  });
});

describe('portionFactor', () => {
  it('yaşa göre yetişkin porsiyonunun payını verir', () => {
    assert.deepEqual([2, 5, 10, 14, 40].map(portionFactor), [0.4, 0.6, 0.8, 1, 1]);
  });
});
