'use client';

import { ArrowUpRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useSectionReveal } from './useSectionReveal';
import ProjectBrief from './ProjectBrief';

export default function Contact() {
  const { t } = useLanguage();
  const { ref, shown } = useSectionReveal();
  const brief = useRef<HTMLDetailsElement>(null);
  const { info, actions, form } = t.contact;

  useEffect(() => {
    // Open before the desktop smooth-scroll handler measures the target.
    const reveal = () => {
      if (brief.current) brief.current.open = true;
    };
    const followHash = () => {
      if (location.hash !== '#brief') return;
      reveal();
      brief.current?.scrollIntoView({ block: 'start' });
    };
    const followLink = (event: MouseEvent) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest('a[href="#brief"]')) reveal();
    };
    followHash();
    window.addEventListener('hashchange', followHash);
    document.addEventListener('click', followLink, true);
    return () => {
      window.removeEventListener('hashchange', followHash);
      document.removeEventListener('click', followLink, true);
    };
  }, []);

  return (
    <section id="contact" ref={ref} className="scroll-mt-24 py-14 sm:py-24 lg:py-36">
      <div className={`reveal mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14 ${shown ? 'is-in' : ''}`}>
        <h2 className="font-display text-[clamp(2.6rem,8vw,7rem)] font-medium leading-[0.98] tracking-[-0.04em]">
          {t.contact.title}
        </h2>
        <p className="mt-6 text-base leading-relaxed text-white/75">{t.contact.subtitle}</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3">
          <a href={'https://t.me/' + info.telegram.replace(/^@/, '')} target="_blank" rel="noreferrer"
            className="inline-flex min-h-12 items-center gap-3 rounded-full bg-[var(--accent)] px-6 py-3 font-medium text-black hover:bg-white">
            {actions.telegram.title} <ArrowUpRight aria-hidden="true" size={18} />
          </a>
          <a href={'mailto:' + info.email} className="break-all py-3 text-lg underline underline-offset-4 hover:text-[var(--accent)]">
            {info.email}
          </a>
        </div>
        <p className="mt-4 text-sm text-white/65">{info.telegram} · {info.location}</p>
        <details ref={brief} className="group mt-10 scroll-mt-24 border-y border-white/20">
          <summary id="brief-title" data-cursor="hover"
            className="flex cursor-pointer list-none items-center justify-between gap-4 py-6 font-display text-2xl hover:text-[var(--accent)] sm:text-3xl [&::-webkit-details-marker]:hidden">
            {form.title}
            <span aria-hidden="true" className="text-[var(--accent)] transition-transform group-open:rotate-45 motion-reduce:transition-none">+</span>
          </summary>
          <ProjectBrief />
        </details>
        <div className="mt-5 flex flex-wrap items-center gap-x-4">
          <a href="#schedule" className="py-3 underline underline-offset-4 hover:text-[var(--accent)]">
            {actions.call.title} ↑
          </a>
          <span className="font-mono text-xs text-white/65">{actions.call.desc}</span>
        </div>
      </div>
    </section>
  );
}
