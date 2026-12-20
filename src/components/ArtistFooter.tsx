'use client';

import { ArrowUp } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import { resetConsent } from './CookieConsent';
import { Monogram } from './ArtistNavigation';

export default function ArtistFooter() {
  const { locale, t, prefix } = useLanguage();
  const ru = locale === 'ru';
  return (
    <footer className="ae-bottom">
      <a href={prefix || '/'} aria-label={ru ? 'Главная' : 'Home'}><Monogram /></a>
      <div>
        <a href="https://www.behance.net/2kzz" rel="noreferrer" target="_blank">Behance</a>
        <a href="https://www.linkedin.com/in/andrey-epov-cg" rel="noreferrer" target="_blank">LinkedIn</a>
        <a href="https://vimeo.com/1166636825" rel="noreferrer" target="_blank">Vimeo</a>
        <a href="https://www.instagram.com/2kzz___/" rel="noreferrer" target="_blank">Instagram</a>
      </div>
      <a href="#" aria-label={ru ? 'Наверх' : 'Back to top'}><ArrowUp size={26} /></a>
      <small>© {new Date().getFullYear()} {ru ? 'Андрей Епов' : 'Andrey Epov'}</small>
      <div>
        <a href={prefix + '/privacy'}>{t.footer.privacy}</a>
        <button onClick={resetConsent}>{t.footer.cookieSettings}</button>
      </div>
      <a href="/portal/login">{ru ? 'Кабинет клиента' : 'Client portal'} ↗</a>
    </footer>
  );
}
