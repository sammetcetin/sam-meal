import i18n from './index';

/** Sayıyı arayüz diline göre biçimlendirir: tr "1.815" ve "1,375", en "1,815" ve "1.375". */
export function formatNumber(value: number, maxFractionDigits = 2): string {
  const locale = i18n.language === 'en' ? 'en-US' : 'tr-TR';
  return value.toLocaleString(locale, { maximumFractionDigits: maxFractionDigits });
}

/** 1500 → "1,5 kg", 250 → "250 g", 2,5 → "2,5 g". */
export function formatGrams(g: number): string {
  if (g >= 1000) return `${formatNumber(g / 1000, 2)} kg`;
  if (g < 10) return `${formatNumber(g, 1)} g`;
  return `${formatNumber(Math.round(g))} g`;
}

/**
 * Dile göre büyük harf: Türkçede "i" → "İ" ("Deniz" → "DENİZ"). CSS'in `textTransform: 'uppercase'`
 * tarayıcıda Türkçe kuralını uygulamadığı için başlıklarda bunu kullanın.
 */
export function formatUpper(text: string): string {
  return text.toLocaleUpperCase(i18n.language === 'en' ? 'en-US' : 'tr-TR');
}

/** "6 Aralık Cumartesi" / "Saturday, December 6". */
export function formatDayDate(date: Date): string {
  const locale = i18n.language === 'en' ? 'en-US' : 'tr-TR';
  return date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
}
