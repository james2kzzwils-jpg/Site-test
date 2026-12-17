'use client';

import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import ShowreelModal from './ShowreelModal';
import Magnetic from './Magnetic';
import PortfolioImage from './PortfolioImage';
import { useMediaQuery } from './useMediaQuery';

const HERO_CLIPS = [
  {
    id: 'scale',
    labelEn: '01 · Scale / UE5',
    labelRu: '01 · Масштаб / UE5',
    src: '/works/cosmos/black-hole.mp4',
    poster: '/works/cosmos/black-hole.webp',
  },
  {
    id: 'luxury',
    labelEn: '02 · Luxury / Glass',
    labelRu: '02 · Люкс / Стекло',
    src: '/works/parfume-simulation/preview.mp4',
    poster: '/works/parfume-simulation/cover.webp',
  },
  {
    id: 'simulation',
    labelEn: '03 · Vellum / Sim',
    labelRu: '03 · Симуляции',
    src: '/services/01-simulations.mp4',
    poster: '/works/hoodi-cloth/cover.webp',
  },
] as const;

export default function Hero() {
  const { locale, t } = useLanguage();
  const ru = locale === 'ru';
  const reduce = useMediaQuery('(prefers-reduced-motion: reduce)', false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [showReel, setShowReel] = useState(false);
  const [clipIdx, setClipIdx] = useState(0);

  const {
    kicker,
    title_line1: titleLine1,
    title_line2: titleLine2,
    subtitle,
    cta_showreel: showreelCta,
    cta_contact: startProjectCta,
    scroll: scrollLabel,
  } = t.hero;

  const activeClip = HERO_CLIPS[clipIdx] ?? HERO_CLIPS[0];

  const titleSize1 = ru
    ? 'text-[clamp(2.4rem,6.4vw,6.2rem)]'
    : 'text-[clamp(2.5rem,6.8vw,6.6rem)]';
  const titleSize2 = ru
    ? 'text-[clamp(1.9rem,4.8vw,4.5rem)] mt-[0.15em]'
    : 'text-[clamp(2.5rem,6.8vw,6.6rem)]';

  const ctaBase =
    'inline-flex w-full items-center justify-center gap-3 rounded-full border-2 px-8 py-3.5 font-mono text-[12px] uppercase tracking-[0.22em] transition-all duration-300';

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const instant = window.matchMedia(
      '(max-width: 767px), (pointer: coarse), (prefers-reduced-motion: reduce)'
    ).matches;
    const reveals = el.querySelectorAll<HTMLElement>('[data-reveal]');
    reveals.forEach((node, i) => {
      if (instant) {
        node.classList.add('is-in');
        return;
      }
      node.style.transitionDelay = `${120 + i * 90}ms`;
      window.requestAnimationFrame(() => node.classList.add('is-in'));
    });
  }, []);

  return (
    <section className="hero relative flex min-h-[100svh] flex-col overflow-hidden bg-[var(--background)]">
      {/* Full-bleed 100svh Background Video Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-black"
      >
        {reduce ? (
          <PortfolioImage
            src={activeClip.poster}
            alt={activeClip.labelEn}
            sizes="100vw"
            className="h-full w-full object-cover"
          />
        ) : (
          <video
            key={activeClip.src}
            src={activeClip.src}
            poster={activeClip.poster}
            autoPlay
            loop
            muted
            playsInline
            className="h-full w-full object-cover"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050505]/88 via-[#050505]/50 to-[#050505]/25" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-[#050505]/65" />
      </div>

      <div
        ref={containerRef}
        className="relative z-10 mx-auto flex w-full max-w-[1600px] flex-1 flex-col justify-between px-6 pb-8 pt-24 sm:px-10 sm:pb-12 sm:pt-28 lg:px-14 lg:pb-14 lg:pt-32"
      >
        {/* Top bar: Studio Kicker + Clear Open for Collaborations Pill */}
        <div className="hero-kicker flex flex-wrap items-center justify-between gap-4">
          <p
            data-reveal
            className="reveal flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.28em] text-[var(--foreground)]/75"
          >
            <span
              aria-hidden="true"
              className="h-[6px] w-[6px] rounded-full bg-[var(--accent)]"
            />
            {kicker}
          </p>

          <a
            href="#contact"
            data-reveal
            data-cursor="hover"
            className="reveal inline-flex items-center gap-2.5 rounded-full border border-[var(--hairline-strong)] bg-black/45 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--foreground)]/90 backdrop-blur-sm transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)] shadow-[0_0_12px_var(--accent-glow)]"
            />
            {ru ? 'Открыт к сотрудничеству' : 'Open for collaborations'}
          </a>
        </div>

        {/* Main Single-Column Editorial Copy Over Full-Bleed Video */}
        <div className="my-auto max-w-4xl py-8 sm:py-12">
          <div className="hero-copy">
            <h1
              data-reveal
              className="reveal mb-5 font-display sm:mb-7"
              style={{ lineHeight: 0.94 }}
            >
              <span
                className={`block ${titleSize1} font-medium tracking-[-0.045em] text-[var(--foreground)]`}
              >
                {titleLine1}
              </span>
              <span
                className={`block ${titleSize2} font-medium tracking-[-0.045em] text-[var(--foreground)]/78`}
              >
                {titleLine2}
              </span>
            </h1>

            <p
              data-reveal
              className="hero-description reveal max-w-xl text-[16px] leading-[1.65] text-[var(--foreground)]/80"
            >
              {subtitle}
            </p>

            <div
              data-reveal
              className="reveal mt-7 inline-grid auto-cols-fr grid-flow-row justify-items-stretch gap-3 self-start sm:mt-9 sm:grid-flow-col sm:gap-5"
            >
              <Magnetic>
                <a
                  href="#contact"
                  className={`${ctaBase} border-[var(--accent)] bg-[var(--accent)]/[0.08] text-[var(--accent)] shadow-[0_0_24px_var(--accent-glow)] backdrop-blur-sm hover:bg-[var(--accent)]/[0.18] hover:shadow-[0_0_40px_var(--accent-glow)]`}
                  data-cursor="hover"
                >
                  {startProjectCta}
                  <span aria-hidden="true" className="text-[12px]">
                    ↗
                  </span>
                </a>
              </Magnetic>
              <Magnetic>
                <a
                  href="#works"
                  className={`${ctaBase} group border-[var(--foreground)]/30 bg-black/35 text-[var(--foreground)]/85 backdrop-blur-sm hover:border-[var(--foreground)]/60 hover:text-[var(--foreground)]`}
                  data-cursor="hover"
                >
                  {ru ? 'Смотреть работы' : 'Explore works'}
                  <span aria-hidden="true" className="text-[var(--accent)]">
                    ↓
                  </span>
                </a>
              </Magnetic>
            </div>
          </div>
        </div>

        {/* Bottom row — Background Reel Switcher + 16:9 Showreel Modal + Scroll Cue */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline-strong)] pt-4">
          <div className="flex min-w-0 flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
            {HERO_CLIPS.map((clip, idx) => (
              <button
                key={clip.id}
                type="button"
                data-cursor="hover"
                onClick={() => setClipIdx(idx)}
                className={`shrink-0 rounded-full border bg-black/55 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] backdrop-blur-sm transition-colors ${
                  idx === clipIdx
                    ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]'
                    : 'border-[var(--hairline-strong)] text-white/75 hover:border-white/50 hover:text-white'
                }`}
              >
                {ru ? clip.labelRu : clip.labelEn}
              </button>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-4">
            <button
              type="button"
              onClick={() => setShowReel(true)}
              aria-label={showreelCta}
              data-cursor="hover"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/55 bg-black/55 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent)] backdrop-blur-sm transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-black"
            >
              <span aria-hidden="true">▶</span>
              16:9 REEL
            </button>
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.28em] text-[var(--foreground)]/65 sm:inline">
              {scrollLabel}
            </span>
          </div>
        </div>
      </div>

      <ShowreelModal open={showReel} onClose={() => setShowReel(false)} />
    </section>
  );
}
