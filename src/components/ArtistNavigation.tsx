'use client';

import { ArrowUpRight, Menu, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';

export function Monogram() {
  return (
    <svg aria-hidden="true" width="62" height="34" viewBox="0 0 66 36" fill="currentColor">
      <path fillRule="evenodd" d="M0 34 24 2h11l-5 32H20l1-6h-7l-4 6zm18-13h5l2-10z"/>
      <path d="M39 2h27l-5 7H46l-1 5h14l-5 7H44l-1 6h15l-5 7H34z"/>
    </svg>
  );
}

export default function ArtistNavigation({ rooted = false }: { rooted?: boolean }) {
  const { locale, prefix, t } = useLanguage();
  const ru = locale === 'ru';
  const path = usePathname();
  const alternate = ru ? path.slice(3) || '/' : '/ru' + (path === '/' ? '' : path);
  const home = rooted ? prefix || '/' : '';
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  const links = [
    ['works', t.nav.works], ['services', ru ? 'Услуги' : 'Expertise'],
    ['about', t.nav.about], ['faq', 'FAQ'],
  ];

  useEffect(() => {
    if (!expanded) return;
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setExpanded(false);
        trigger.current?.focus();
      }
    }
    function outside(e: Event) {
      if (!header.current?.contains(e.target as Node)) setExpanded(false);
    }
    document.addEventListener('keydown', handleEscape);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [expanded]);

  return (
    <header className={'ae-nav' + (rooted ? ' ae-inner' : '')} ref={header}>
      <a className="ae-logo" aria-label={ru ? 'Андрей Епов · Главная' : 'Andrey Epov · Home'} href={home || '#top'}>
        <Monogram />
      </a>
      <div className="ae-actions">
        <a href={alternate} className="ae-lang" hrefLang={ru ? 'en' : 'ru'}
          onClick={e => { e.currentTarget.hash = location.hash; }}
          aria-label={ru ? 'EN · English' : 'RU · Русский'}>{ru ? 'EN' : 'RU'}</a>
        <a className="ae-pill" href={home + '#contact'} onClick={() => setExpanded(false)}>
          {ru ? 'Связаться' : 'Get in touch'} <ArrowUpRight size={17} aria-hidden />
        </a>
        <button type="button" className="ae-menu" ref={trigger} aria-expanded={expanded} aria-controls="ae-pages"
          aria-label={ru ? 'Меню' : 'Menu'} onClick={() => setExpanded(!expanded)}>
          {expanded ? <X /> : <Menu />}
        </button>
      </div>
      <nav id="ae-pages" aria-label={ru ? 'Навигация' : 'Main'} data-expanded={expanded}>
        {links.map(([id, text]) => (
          <a key={id} href={home + '#' + id} onClick={() => setExpanded(false)}>{text}</a>
        ))}
      </nav>
    </header>
  );
}
