'use client';

import { useSectionReveal } from './useSectionReveal';
import { useLanguage } from '@/i18n/LanguageContext';
import PortalProcessPreview from './PortalProcessPreview';

const AI_TOOLS = new Set(['Nano Banana', 'Higgsfield', 'Veo', 'Gemini', 'Python']);

export default function About() {
  const { t, locale } = useLanguage();
  const { ref: sectionRef, shown } = useSectionReveal();
  const ru = locale === 'ru';

  const coreTools = t.about.tools.filter((tool) => !AI_TOOLS.has(tool));
  const aiTools = t.about.tools.filter((tool) => AI_TOOLS.has(tool));

  return (
    <section id="about" ref={sectionRef} className="scroll-mt-24 py-14 sm:py-24 lg:py-36">
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14">
        <p
          className={`mb-10 font-mono text-[11px] uppercase tracking-[0.28em] text-[var(--foreground)]/55 ${
            shown ? 'reveal is-in' : 'reveal'
          }`}
        >
          {t.about.section_label}
        </p>

        {/* Philosophy */}
        <div
          className={`mb-16 sm:mb-28 grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-20 ${
            shown ? 'reveal is-in' : 'reveal'
          }`}
        >
          <div>
            <p className="mb-5 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--foreground)]/55">
              {t.about.philosophy_label}
            </p>
            <h2 className="font-display text-[clamp(2.4rem,6vw,5rem)] font-medium leading-none tracking-[-0.04em]">
              {t.about.philosophy_title}
            </h2>
          </div>
          <div className="max-w-xl lg:pt-8">
            <p className="text-lg leading-relaxed text-white/80">{t.about.philosophy_text}</p>
            <a href="#contact" className="mt-5 inline-block py-2 text-[var(--accent)] hover:underline" data-cursor="hover">
              {t.services.contact} →
            </a>
          </div>
        </div>

        {/* Interactive Client Portal Workflow */}
        <div className="mb-16 sm:mb-24">
          <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-white/60">
            {t.about.approach_label}
          </p>
          <h3 className="mb-10 font-display text-4xl tracking-tight sm:text-5xl">
            {t.about.approach_title}
          </h3>
          <PortalProcessPreview />
        </div>

        {/* Clean, Scannable Toolkit (Core CG vs AI & Automation) */}
        <div className={`border-t border-[var(--hairline)] pt-10 ${shown ? 'reveal is-in' : 'reveal'}`}>
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
            <div>
              <h3 className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--foreground)]/60">
                {ru ? 'Основной 3D и моушн-стек' : 'Core 3D & Motion Pipeline'}
              </h3>
              <div className="flex flex-wrap gap-2">
                {coreTools.map((tool) => (
                  <span
                    key={tool}
                    className="rounded-full border border-[var(--hairline-strong)] px-3.5 py-1.5 font-mono text-[11px] tracking-[0.12em] text-[var(--foreground)]/85"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--foreground)]/60">
                {ru ? 'AI-пайплайны и автоматизация' : 'AI Workflows & Automation'}
              </h3>
              <div className="flex flex-wrap gap-2">
                {aiTools.map((tool) => (
                  <span
                    key={tool}
                    className="rounded-full border border-[var(--hairline)] px-3.5 py-1.5 font-mono text-[11px] tracking-[0.12em] text-[var(--foreground)]/65"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
