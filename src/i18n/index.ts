import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';

import tr from './locales/tr.json';
import en from './locales/en.json';

export const supportedLanguages = ['tr', 'en'] as const;
export type Language = (typeof supportedLanguages)[number];

function detectLanguage(): Language {
  const code = getLocales()[0]?.languageCode;
  return code === 'en' ? 'en' : 'tr'; // varsayılan Türkçe
}

// i18next'in ayrı `use` dışa aktarımı örneğe bağlı değil; örnek üzerinden çağırmak doğru kullanım.
// eslint-disable-next-line import/no-named-as-default-member
i18n.use(initReactI18next).init({
  resources: { tr: { translation: tr }, en: { translation: en } },
  lng: detectLanguage(),
  fallbackLng: 'tr',
  interpolation: { escapeValue: false },
});

export default i18n;
