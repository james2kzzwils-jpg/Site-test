'use client';

import { useSectionReveal } from './useSectionReveal';
import { useLanguage } from '@/i18n/LanguageContext';
import ToolBalls from './ToolBalls';

export default function About() {
  const { t, locale } = useLanguage();
  const { ref: sectionRef, shown } = useSectionReveal();

  return (
    <section id="about" ref={sectionRef} className="py-14 sm:py-24 lg:py-36">
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14">
        <p
          className={`mb-10 font-mono text-[11px] uppercase tracking-[0.32em] text-[var(--foreground)]/55 ${
            shown ? 'reveal is-in' : 'reveal'
          }`}
        >
          {t.about.section_label}
        </p>

        {/* Philosophy */}
        <div
          className={`mb-16 sm:mb-32 grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-20 ${
            shown ? 'reveal is-in' : 'reveal'
          }`}
        >
          <div>
            <p className="mb-6 font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--foreground)]/55">
              ({t.about.philosophy_label})
            </p>
            <h2 className="font-display text-[clamp(2.4rem,6vw,5rem)] font-medium leading-none tracking-[-0.04em]">
              {t.about.philosophy_title}
            </h2>
          </div>
          <div className="max-w-xl lg:pt-10">
            <p className="text-lg leading-relaxed text-white/75">{t.about.philosophy_text}</p>
            <a href="#contact" className="mt-5 inline-block py-2 text-[var(--accent)] hover:underline">
              {t.services.contact} →
            </a>
          </div>
        </div>

        <div className="mb-16 sm:mb-28">
          <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.22em] text-white/60">
            {t.about.approach_label}
          </p>
          <h3 className="mb-10 font-display text-4xl tracking-tight sm:text-5xl">{t.about.approach_title}</h3>
          <div className="hidden grid-cols-[3rem_1fr_1.3fr_1.3fr] gap-x-6 pb-4 font-mono text-[11px] uppercase tracking-widest text-white/65 lg:grid">
            <span className="col-span-2">{locale === 'ru' ? 'Этап' : 'Stage'}</span>
            <span>{locale === 'ru' ? 'Что делаем' : 'What we do'}</span>
            <span className="pl-7 text-[var(--accent)]">{t.about.deliverable_label}</span>
          </div>
          <ol className="border-t border-[var(--hairline)]">
            {t.about.approach_steps.map(step => (
              <li key={step.number} className="grid items-baseline grid-cols-[2rem_1fr] gap-x-3 gap-y-4 border-b border-[var(--hairline)] py-7 sm:gap-x-6 lg:grid-cols-[3rem_1fr_1.3fr_1.3fr] lg:py-9">
                <span className="font-mono text-sm text-[var(--accent)]">{step.number}</span>
                <h4 className="font-display text-2xl leading-tight tracking-tight">{step.title}</h4>
                <p className="col-start-2 leading-relaxed text-white/65 lg:col-start-auto">{step.description}</p>
                <div className="col-start-2 flex gap-2 leading-relaxed lg:col-start-auto lg:pl-7">
                  <span aria-hidden="true" className="text-[var(--accent)] lg:hidden">→</span>
                  <p><span className="sr-only">{t.about.deliverable_label} — </span>{step.deliverable}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-7 max-w-3xl text-sm leading-relaxed text-white/65">
            <span aria-hidden="true" className="accent-diamond mr-2">◆</span> {t.about.rounds_note}
          </p>
        </div>

        {/* Toolkit — floating balls inside a soft container */}
        <div className={shown ? 'reveal is-in' : 'reveal'}>
          <h3 className="mb-10 font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--foreground)]/55">
            ({t.about.toolkit_label})
          </h3>
          <ToolBalls tools={t.about.tools} />
        </div>
      </div>
    </section>
  );
}
