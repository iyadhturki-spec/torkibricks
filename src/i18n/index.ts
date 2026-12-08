import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';

import type { Language } from '@/state/store';

import { ar } from './ar';
import { en } from './en';

export const LANGUAGES: Language[] = ['en', 'ar'];

export function deviceLanguage(): Language {
  try {
    return getLocales()[0]?.languageCode === 'ar' ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

export function initI18n(language: Language): void {
  if (i18n.isInitialized) {
    void i18n.changeLanguage(language);
    return;
  }
  void i18n.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: language,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    returnObjects: true,
    initAsync: false,
  });
}

export function isRtl(language: string): boolean {
  return language === 'ar';
}

export function useT() {
  const { t, i18n: instance } = useTranslation();
  const language = instance.language as Language;
  const rtl = isRtl(language);
  return { t, language, rtl };
}

export { i18n };
