'use client';

import {
  createContext,
  useContext,
  type ReactNode,
} from 'react';
import en from './en.json';
import ru from './ru.json';

export type Locale = 'en' | 'ru';

const dictionaries: Record<Locale, typeof en> = { en, ru };
interface LanguageContextType {
  locale: Locale;
  prefix: string;
  t: typeof en;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({ children, locale }: { children: ReactNode; locale: Locale }) {
  const prefix = locale === 'ru' ? '/ru' : '';
  return (
    <LanguageContext.Provider value={{ locale, prefix, t: dictionaries[locale] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within LanguageProvider');
  return context;
}
