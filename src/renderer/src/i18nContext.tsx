import { createContext, useContext, type ReactNode } from 'react';
import { getDirection, getTranslations, type AppLanguage, type Translations } from '@shared/i18n';

interface I18nContextValue {
  language: AppLanguage;
  dir: 'ltr' | 'rtl';
  t: Translations;
}

const I18nContext = createContext<I18nContextValue>({
  language: 'en',
  dir: 'ltr',
  t: getTranslations('en'),
});

export function I18nProvider({
  language,
  children,
}: {
  language: AppLanguage;
  children: ReactNode;
}) {
  const value: I18nContextValue = {
    language,
    dir: getDirection(language),
    t: getTranslations(language),
  };
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
