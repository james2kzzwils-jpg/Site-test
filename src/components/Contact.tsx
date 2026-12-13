'use client';

import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useSectionReveal } from './useSectionReveal';
import CallRequest from './CallRequest';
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
    <section id="contact" ref={ref} className="scroll-mt-12 py-14 sm:py-24 lg:py-36">
      <div className={`reveal mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14 ${shown ? 'is-in' : ''}`}>
        <h2 className="font-display text-[clamp(2.6rem,8vw,7rem)] font-medium leading-[0.98] tracking-[-0.04em]">
          {t.contact.title}
        </h2>
        <div className="mt-10 grid items-start gap-8 sm:mt-14 lg:grid-cols-2 lg:gap-16">
          <div>
            <a href="#schedule" data-cursor="hover"
              className="inline-flex min-h-14 items-center gap-5 rounded-full bg-[var(--accent)] px-6 py-4 font-medium text-black transition-colors hover:bg-white">
              {actions.call.title} <ArrowUp aria-hidden="true" size={18} />
            </a>
            <p className="mt-4 font-mono text-xs text-white/65">{actions.call.desc}</p>
            <CallRequest />
          </div>
          <div className="min-w-0">
            {[
              ['Telegram', info.telegram, 'https://t.me/' + info.telegram.replace(/^@/, '')],
              ['Email', info.email, 'mailto:' + info.email],
            ].map(([label, value, href]) => (
              <a key={label} href={href} data-cursor="hover"
                target={href.startsWith('https:') ? '_blank' : undefined} rel="noreferrer"
                className="group flex items-center justify-between gap-3 border-t border-white/15 py-5 hover:text-[var(--accent)]">
                <span className="min-w-0">
                  <span className="block font-mono text-[11px] uppercase tracking-widest text-white/60">{label}</span>
                  <span className="mt-1 block font-display text-lg tracking-tight [overflow-wrap:anywhere] sm:text-2xl">{value}</span>
                </span>
                <ArrowUpRight aria-hidden="true" className="shrink-0 text-[var(--accent)]" size={22} />
              </a>
            ))}
            <p className="text-sm text-white/60">{info.location}</p>
          </div>
        </div>
        <details ref={brief} className="group mt-10 scroll-mt-24 border-y border-white/20">
          <summary id="brief-title" data-cursor="hover"
            className="flex cursor-pointer list-none items-center justify-between gap-4 py-6 font-display text-2xl hover:text-[var(--accent)] sm:text-3xl [&::-webkit-details-marker]:hidden">
            {form.title}
            <span aria-hidden="true" className="text-[var(--accent)] transition-transform group-open:rotate-45 motion-reduce:transition-none">+</span>
          </summary>
          <ProjectBrief />
        </details>
      </div>
    </section>
  );
}
