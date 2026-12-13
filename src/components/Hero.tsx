'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useLanguage } from '@/i18n/LanguageContext';
import ShowreelModal from './ShowreelModal';
import ScrambleText from './ScrambleText';
import Magnetic from './Magnetic';
import { useMediaQuery } from './useMediaQuery';

// Three.js is heavy. Loading it via next/dynamic with ssr:false splits the
// whole react-three-fiber + three bundle into its own async chunk so it no
// longer sits in the critical path that blocks hydration / Time To
// Interactive. The hero still renders instantly; the particle field fades in
// once its chunk arrives.
const Scene3D = dynamic(() => import('./Scene3D'), {
  ssr: false,
  loading: () => null,
});

// Draw once at a fixed resolution, without a WebGL context or animation loop.
function ParticleBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    let seed = 73;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    ctx.clearRect(0, 0, 800, 1600);
    for (let i = 0; i < 6500; i++) {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * 760;
      const size = 1 + random() ** 5 * 3;
      ctx.fillStyle = radius < 390 && random() < 0.75 ? '#d4ff00' : '#f5f3ee';
      ctx.globalAlpha = random() * 0.55;
      ctx.fillRect(490 + radius * Math.cos(angle), 725 + radius * Math.sin(angle), size, size);
    }
  }, []);
  return <canvas aria-hidden="true" ref={ref} width={800} height={1600}
    className="pointer-events-none absolute inset-0 size-full object-cover" />;
}

export default function Hero() {
  const { locale, t } = useLanguage();
  const compact = useMediaQuery('(max-width: 767px)', true);
  const reduce = useMediaQuery('(prefers-reduced-motion: reduce)', true);
  const containerRef = useRef<HTMLDivElement>(null);
  const [showReel, setShowReel] = useState(false);

  const { kicker, title_line1: titleLine1, title_line2: titleLine2, subtitle,
    cta_showreel: showreelCta, cta_contact: startProjectCta,
    selected_work: selectedWorkLabel, scroll: scrollLabel } = t.hero;
  // Both locales sit close in size so the EN ↔ RU switch doesn't jump.
  // The RU second line steps down for hierarchy and gets a little
  // breathing room above.
  const titleSize1 =
    locale === 'ru'
      ? 'text-[clamp(2.7rem,8vw,8rem)]'
      : 'text-[clamp(2.7rem,8.5vw,8.5rem)]';
  const titleSize2 =
    locale === 'ru'
      ? 'text-[clamp(2rem,5.6vw,5.6rem)] mt-[0.25em]'
      : 'text-[clamp(2.7rem,8.5vw,8.5rem)]';
  // The two CTAs keep their own visual styles (accent primary vs
  // neutral secondary) but share identical dimensions: the grid
  // container stretches both to the width of the larger one, and
  // padding / border / typography are the same.
  const ctaBase =
    'inline-flex w-full items-center justify-center gap-3 rounded-full border-2 px-8 py-3.5 font-mono text-[12px] uppercase tracking-[0.22em] transition-all duration-300';

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const instant = window.matchMedia('(max-width: 767px), (pointer: coarse), (prefers-reduced-motion: reduce)').matches;
    const reveals = el.querySelectorAll<HTMLElement>('[data-reveal]');
    reveals.forEach((node, i) => {
      if (instant) {
        node.classList.add('is-in');
        return;
      }
      node.style.transitionDelay = `${320 + i * 110}ms`;
      window.requestAnimationFrame(() => node.classList.add('is-in'));
    });
  }, []);

  return (
    <section className="hero relative flex min-h-[100svh] flex-col overflow-hidden">
      {/* Subtle 3D scene behind — idles in the right half of the hero and
          reacts to the showreel opening: the particle field converges
          toward the video panel spot. */}
      {reduce ? (
        <div aria-hidden="true" className="absolute inset-0 flex items-center justify-end pr-[10vw]">
          <div className="size-[42vmin] rounded-full border border-white/10" />
        </div>
      ) : compact ? <ParticleBackdrop /> : <Scene3D reelOpen={showReel} />}

      {/* Top gradient that fades the 3D toward the type */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[#050505]/30 to-[#050505]" />

      {/* Side meta — left vertical "Click & Hold" / right vertical scroll cue */}
      <div className="pointer-events-none absolute inset-y-0 left-4 hidden items-center sm:flex">
        <span className="font-mono text-[10px] uppercase tracking-[0.4em] text-[var(--foreground)]/55 [writing-mode:vertical-rl]">
          {t.hero.click_hold}
        </span>
      </div>
      <div className="pointer-events-none absolute inset-y-0 right-4 hidden items-center sm:flex">
        <span className="font-mono text-[10px] uppercase tracking-[0.4em] text-[var(--foreground)]/55 [writing-mode:vertical-rl]">
          {selectedWorkLabel}
        </span>
      </div>

      <div
        ref={containerRef}
        className="relative z-10 mx-auto flex w-full max-w-[1600px] flex-1 flex-col justify-between px-6 pb-20 pt-20 sm:pb-14 sm:pt-32 sm:px-10 lg:px-14 lg:pb-20 lg:pt-36"
      >
        {/* Top row — kicker + role chips. Chips only on xl to avoid nav collision */}
        <div className="hero-kicker flex flex-wrap items-center justify-between gap-4">
          <p
            data-reveal
            className="reveal flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.32em] text-[var(--foreground)]/55"
          >
            <span
              aria-hidden="true"
              className="h-[6px] w-[6px] rounded-full bg-[var(--accent)] shadow-[0_0_24px_var(--accent-glow)]"
            />
            <ScrambleText text={kicker} />
          </p>
          <div
            data-reveal
            className="reveal hidden items-center gap-2 xl:flex"
          >
            {t.brand.roles.map((r) => (
              <span
                key={r}
                className="rounded-full border border-[var(--hairline)] px-3 py-[6px] font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--foreground)]/65"
              >
                <ScrambleText text={r} />
              </span>
            ))}
          </div>
        </div>

        {/* Hero type — everything stays in the left column; the right
            half of the hero is deliberately empty. That emptiness is the
            stage where the particle letters live and the showreel panel
            is born. */}
        <div className="hero-copy mt-auto pt-6 sm:pt-14">
          <h1
            data-reveal
            className="reveal mb-5 sm:mb-10 max-w-[1400px] font-display"
            style={{ lineHeight: 0.92 }}
          >
            <span
              className={`block ${titleSize1} font-medium tracking-[-0.045em] text-[var(--foreground)]`}
            >
              {titleLine1}
            </span>
            <span
              className={`block ${titleSize2} font-medium tracking-[-0.045em] text-[var(--foreground)]/45`}
            >
              {titleLine2}
            </span>
          </h1>

          <div className="flex flex-col gap-5 sm:gap-8">
            <p
              data-reveal
              className="hero-description reveal max-w-xl text-[16px] leading-[1.65] text-[var(--foreground)]/55"
            >
              {subtitle}
            </p>

            {/* Equal-width CTA pair: inline-grid stretches both buttons
                to the width of the larger one — stacked on mobile, side
                by side from sm up. Each CTA is wrapped in a Magnetic
                container so it gently follows the cursor. */}
            <div
              data-reveal
              className="reveal inline-grid auto-cols-fr grid-flow-row justify-items-stretch gap-2 sm:gap-4 self-start sm:grid-flow-col sm:gap-6"
            >
              <Magnetic>
                <button
                  type="button"
                  onClick={() => setShowReel(true)}
                  className={`${ctaBase} border-[var(--accent)] bg-[var(--accent)]/[0.08] text-[var(--accent)] shadow-[0_0_24px_var(--accent-glow)] hover:bg-[var(--accent)]/[0.18] hover:shadow-[0_0_40px_var(--accent-glow)]`}
                  data-cursor="hover"
                >
                  <span aria-hidden="true" className="text-[14px]">
                    ▶
                  </span>
                  {showreelCta}
                </button>
              </Magnetic>
              <Magnetic>
                <a
                  href="#contact"
                  className={`${ctaBase} group border-[var(--foreground)]/30 text-[var(--foreground)]/80 hover:border-[var(--foreground)]/60 hover:text-[var(--foreground)]`}
                  data-cursor="hover"
                >
                  {startProjectCta}
                  <span aria-hidden="true" className="text-[var(--accent)]">
                    ↗
                  </span>
                </a>
              </Magnetic>
            </div>
          </div>
        </div>

        {/* Bottom row — scroll cue */}
        <div className="mt-20 sm:mt-16 flex items-center justify-between border-t border-[var(--hairline)] pt-6 font-mono text-[10px] uppercase tracking-[0.32em] text-[var(--foreground)]/55">
          <ScrambleText text={scrollLabel} />
          <span className="hidden sm:inline">
            <span className="text-[var(--accent)]">◆</span> {selectedWorkLabel}
          </span>
          <span>2026</span>
        </div>
      </div>

      <ShowreelModal open={showReel} onClose={() => setShowReel(false)} />
    </section>
  );
}
