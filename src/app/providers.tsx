'use client';

import { type ReactNode } from 'react';
import { LanguageProvider } from '@/i18n/LanguageContext';
import SmoothScroll from '@/components/SmoothScroll';
import Cursor from '@/components/Cursor';

export default function Providers({ children, locale, marketing }: { children: ReactNode; locale: 'en' | 'ru'; marketing?: boolean }) {
  if (marketing) return <LanguageProvider locale={locale}>{children}</LanguageProvider>;
  return (
    <LanguageProvider locale={locale}>
      <Cursor />
      <SmoothScroll>{children}</SmoothScroll>
    </LanguageProvider>
  );
}
