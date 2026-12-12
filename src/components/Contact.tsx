'use client';

import ProjectBrief from './ProjectBrief';
import { useRef, useState, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';

function ContactAction({
  title,
  desc,
  glyph,
  href,
}: {
  title: string;
  desc: string;
  glyph: string;
  href: string;
}) {
  const inner = (
    <>
      <span className="flex min-w-0 flex-col gap-1.5">
        <span className="font-display text-[clamp(1.5rem,2.6vw,2.1rem)] font-medium tracking-[-0.02em] text-[var(--foreground)] transition-transform duration-500 group-hover:translate-x-2">
          {title}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/40 transition-transform duration-500 group-hover:translate-x-2">
          {desc}
        </span>
      </span>
      <span
        aria-hidden="true"
        className="ml-6 font-mono text-[clamp(1.3rem,2.4vw,1.8rem)] text-[var(--foreground)]/40 transition-[transform,color] duration-500 group-hover:translate-x-1 group-hover:text-[var(--accent)]"
      >
        {glyph}
      </span>
    </>
  );

  const className =
    'group flex w-full items-center justify-between border-t border-[var(--hairline)] py-7 text-left transition-colors duration-300 hover:border-[var(--foreground)]/45';

  return (
    <a
      href={href}
      target={href.startsWith('http') ? '_blank' : undefined}
      rel={href.startsWith('http') ? 'noreferrer' : undefined}
      className={className}
      data-cursor="hover"
    >
      {inner}
    </a>
  );
}

export default function Contact() {
  const { t } = useLanguage();
  const sectionRef = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  const telegramHref = `https://t.me/${t.contact.info.telegram.replace(/^@/, '')}`;
  const emailHref = `mailto:${t.contact.info.email}`;

  useEffect(() => {
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
        }
      },
      { threshold: 0.04 }
    );
    if (sectionRef.current) obs.observe(sectionRef.current);
    return () => obs.disconnect();
  }, []);

  return (
    <section id="contact" ref={sectionRef} className="py-14 sm:py-24 lg:py-36">
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14">
        <div className={shown ? 'reveal is-in' : 'reveal'}>
          <p className="mb-8 font-mono text-[11px] uppercase tracking-[0.32em] text-[var(--foreground)]/45">
            <span className="accent-diamond">◆</span> {t.contact.section_label}
          </p>
          <h2 className="max-w-[1100px] font-display text-[clamp(2.6rem,8vw,7rem)] font-medium leading-[0.98] tracking-[-0.04em] text-[var(--foreground)]">
            {t.contact.title}
          </h2>
          <p className="mt-8 max-w-lg text-[16px] leading-[1.7] text-[var(--foreground)]/55">
            {t.contact.subtitle}
          </p>
        </div>

        <ProjectBrief />
        <div className="mt-12 grid gap-16 lg:grid-cols-[1fr_1.4fr] lg:gap-28">
          {/* Left — direct coordinates */}
          <div
            className={`flex flex-col gap-10 ${shown ? 'reveal is-in' : 'reveal'}`}
            style={{ transitionDelay: '180ms' }}
          >
            <div>
              <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/40">
                Email
              </p>
              <a
                href={emailHref}
                className="hover-line inline-block pb-1 font-display text-[18px] tracking-[-0.01em] text-[var(--foreground)]"
                data-cursor="hover"
              >
                {t.contact.info.email}
              </a>
            </div>
            <div>
              <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/40">
                Telegram
              </p>
              <a
                href={telegramHref}
                target="_blank"
                rel="noreferrer"
                className="hover-line inline-block pb-1 font-display text-[18px] tracking-[-0.01em] text-[var(--foreground)]"
                data-cursor="hover"
              >
                {t.contact.info.telegram}
              </a>
            </div>
            <div>
              <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/40">
                Location
              </p>
              <p className="font-display text-[18px] tracking-[-0.01em] text-[var(--foreground)]/70">
                {t.contact.info.location}
              </p>
            </div>
            <div className="mt-8 flex items-center gap-3 border-t border-[var(--hairline)] pt-8 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/40">
              <span
                aria-hidden="true"
                className="h-[6px] w-[6px] animate-pulse rounded-full bg-[var(--accent)] shadow-[0_0_12px_var(--accent-glow)]"
              />
              {t.footer.available}
            </div>
          </div>

          {/* Right — pick-a-channel CTAs */}
          <div
            className={`flex flex-col ${shown ? 'reveal is-in' : 'reveal'}`}
            style={{ transitionDelay: '260ms' }}
          >
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/40">
              {t.contact.actions.label}
            </p>
            <ContactAction
              title={t.contact.actions.telegram.title}
              desc={t.contact.actions.telegram.desc}
              glyph="↗"
              href={telegramHref}
            />
            <ContactAction
              title={t.contact.actions.email.title}
              desc={t.contact.actions.email.desc}
              glyph="↗"
              href={emailHref}
            />
            <ContactAction
              title={t.contact.actions.call.title}
              desc={t.contact.actions.call.desc}
              glyph="→"
              href="#schedule"
            />
            <div className="border-t border-[var(--hairline)]" />
          </div>
        </div>
      </div>
    </section>
  );
}
