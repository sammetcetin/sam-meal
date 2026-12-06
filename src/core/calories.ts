/**
 * Kalori motoru: profilden günlük enerji ve makro hedeflerini hesaplar.
 *
 * Saf TypeScript; React/Expo'ya bağımlı değildir (Node testleri doğrudan çalıştırır).
 * Ekrandaki "Formül, açık açık" dökümü için her ara değer `breakdown` içinde döner;
 * metne çevirmek arayüzün işidir (i18n).
 *
 * Kaynak: Mifflin MD, St Jeor ST ve ark. (1990), Am J Clin Nutr 51:241-247.
 */

export const SEXES = ['kadin', 'erkek'] as const;
export type Sex = (typeof SEXES)[number];

export const ACTIVITY_LEVELS = ['hareketsiz', 'hafif', 'orta', 'yuksek', 'cok-yuksek'] as const;
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];

export const GOALS = ['kilo-ver', 'koru', 'kas-yap'] as const;
export type Goal = (typeof GOALS)[number];

export type Profile = {
  sex: Sex;
  ageYears: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel;
  goal: Goal;
};

/** Toplam günlük harcama = BMR × katsayı. */
export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  hareketsiz: 1.2, // masa başı, egzersiz yok
  hafif: 1.375, // haftada 1-3 gün hafif egzersiz
  orta: 1.55, // haftada 3-5 gün orta egzersiz
  yuksek: 1.725, // haftada 6-7 gün yoğun egzersiz
  'cok-yuksek': 1.9, // ağır fiziksel iş veya günde iki antrenman
};

/** Hedefe göre harcamanın çarpanı. */
export const GOAL_FACTORS: Record<Goal, number> = {
  'kilo-ver': 0.8, // %20 açık: haftada ~0,5 kg
  koru: 1,
  'kas-yap': 1.1, // %10 fazla
};

/** Kilogram başına günlük protein (g). */
export const PROTEIN_PER_KG: Record<Goal, number> = {
  'kilo-ver': 1.6, // açıkta kas kaybını azaltmak için yüksek
  koru: 1.2,
  'kas-yap': 1.8,
};

/** Uzman gözetimi olmadan inilmemesi önerilen günlük alt sınır. */
export const KCAL_FLOOR: Record<Sex, number> = { kadin: 1200, erkek: 1500 };

/** Enerjinin yağdan gelen payı; kalan karbonhidrata gider. */
export const FAT_SHARE = 0.3;

/** BMI bunun üstündeyse protein, bu BMI'deki kiloya göre hesaplanır (aşırı yüksek hedefi önler). */
export const PROTEIN_REFERENCE_BMI = 25;

/** Planın günlük tutturmaya çalıştığı aralık: hedef ± bu oran. */
export const KCAL_TOLERANCE = 0.05;

export const LIMITS = {
  ageYears: [16, 100],
  heightCm: [120, 230],
  weightKg: [30, 300],
} as const;

export type ProfileError = { field: keyof typeof LIMITS; min: number; max: number };

/** Formülün geçerli olduğu aralık dışındaki alanlar. Boş dizi: profil geçerli. */
export function validateProfile(p: Profile): ProfileError[] {
  return (Object.keys(LIMITS) as (keyof typeof LIMITS)[])
    .filter((f) => !(Number.isFinite(p[f]) && p[f] >= LIMITS[f][0] && p[f] <= LIMITS[f][1]))
    .map((field) => ({ field, min: LIMITS[field][0], max: LIMITS[field][1] }));
}

export type CalorieTargets = {
  /** Bazal metabolizma hızı, kcal. */
  bmr: number;
  /** Toplam günlük enerji harcaması, kcal. */
  tdee: number;
  /** Günlük hedef, kcal (10'a yuvarlı). */
  kcal: number;
  /** Planın kabul ettiği aralık, kcal. */
  kcalRange: [number, number];
  proteinG: number;
  fatG: number;
  carbsG: number;
  breakdown: {
    /** BMR = weightTerm + heightTerm − ageTerm + sexConstant */
    weightTerm: number; // 10 × kilo
    heightTerm: number; // 6,25 × boy
    ageTerm: number; // 5 × yaş
    sexConstant: number; // erkek +5, kadın −161
    activityFactor: number;
    goalFactor: number;
    /** Hedef alt sınıra çekildiyse true. */
    floorApplied: boolean;
    bmi: number;
    proteinPerKg: number;
    /** Proteinin hesaplandığı kilo (BMI 25 üstündeyse düzeltilmiş). */
    proteinWeightKg: number;
  };
};

/** Tam sayıya ya da `step` katına (10, 50...) yuvarlar. */
const round = (v: number, step = 1) => Math.round(v / step) * step;
/** Bir ondalık basamağa yuvarlar (kayan nokta artığı bırakmadan). */
const round1 = (v: number) => Math.round(v * 10) / 10;

export function calculateTargets(p: Profile): CalorieTargets {
  const errors = validateProfile(p);
  if (errors.length) throw new RangeError(`Geçersiz profil: ${errors.map((e) => e.field).join(', ')}`);

  const weightTerm = 10 * p.weightKg;
  const heightTerm = 6.25 * p.heightCm;
  const ageTerm = 5 * p.ageYears;
  const sexConstant = p.sex === 'erkek' ? 5 : -161;
  const bmr = weightTerm + heightTerm - ageTerm + sexConstant;

  const activityFactor = ACTIVITY_FACTORS[p.activity];
  const goalFactor = GOAL_FACTORS[p.goal];
  const tdee = bmr * activityFactor;
  const raw = tdee * goalFactor;
  const floor = KCAL_FLOOR[p.sex];
  const floorApplied = raw < floor;
  const kcal = round(Math.max(raw, floor), 10);

  const heightM = p.heightCm / 100;
  const bmi = p.weightKg / (heightM * heightM);
  const proteinWeightKg = bmi > PROTEIN_REFERENCE_BMI ? PROTEIN_REFERENCE_BMI * heightM * heightM : p.weightKg;
  const proteinPerKg = PROTEIN_PER_KG[p.goal];
  const proteinG = round(proteinWeightKg * proteinPerKg);

  const fatG = round((kcal * FAT_SHARE) / 9);
  const carbsG = Math.max(0, round((kcal - proteinG * 4 - fatG * 9) / 4));

  return {
    bmr: round(bmr),
    tdee: round(tdee),
    kcal,
    kcalRange: [round(kcal * (1 - KCAL_TOLERANCE), 10), round(kcal * (1 + KCAL_TOLERANCE), 10)],
    proteinG,
    fatG,
    carbsG,
    breakdown: {
      weightTerm: round1(weightTerm),
      heightTerm: round1(heightTerm),
      ageTerm,
      sexConstant,
      activityFactor,
      goalFactor,
      floorApplied,
      bmi: round1(bmi),
      proteinPerKg,
      proteinWeightKg: round1(proteinWeightKg),
    },
  };
}

/**
 * Hane üyesinin yetişkin porsiyonuna göre payı (plan miktarlarını ve market listesini ölçekler).
 * Çocukların enerji ihtiyacının yetişkinin (~2000 kcal) yaklaşık oranı.
 */
export function portionFactor(ageYears: number): number {
  if (ageYears < 4) return 0.4;
  if (ageYears < 9) return 0.6;
  if (ageYears < 14) return 0.8;
  return 1;
}
