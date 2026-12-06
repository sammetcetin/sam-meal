import i18n from './index';

/** Sayıyı arayüz diline göre biçimlendirir: tr "1.815" ve "1,375", en "1,815" ve "1.375". */
export function formatNumber(value: number, maxFractionDigits = 2): string {
  const locale = i18n.language === 'en' ? 'en-US' : 'tr-TR';
  return value.toLocaleString(locale, { maximumFractionDigits: maxFractionDigits });
}
