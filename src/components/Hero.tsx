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
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showReel, setShowReel] = useState(false);
  const [clipIdx, setClipIdx] = useState(0);
  const [cinemaMode, setCinemaMode] = useState(false);
  const [cinemaMuted, setCinemaMuted] = useState(false);

  const {
    kicker,
    title_line1: titleLine1,
    title_line2: titleLine2,
    cta_showreel: showreelCta,
    cta_contact: startProjectCta,
    scroll: scrollLabel,
  } = t.hero;

  const activeClip = HERO_CLIPS[clipIdx] ?? HERO_CLIPS[0];

  const ctaBase =
    'inline-flex w-full items-center justify-center gap-3 rounded-full border-2 px-8 py-3.5 font-mono text-[12px] uppercase tracking-[0.22em] transition-all duration-300';

  const enterCinemaMode = () => {
    setCinemaMode(true);
    setCinemaMuted(false);
    const v = videoRef.current;
    if (v) {
      v.muted = false;
      v.play().catch(() => {});
    }
  };

  const exitCinemaMode = () => {
    setCinemaMode(false);
    setCinemaMuted(true);
    if (videoRef.current) {
      videoRef.current.muted = true;
    }
  };

  const toggleCinemaMute = () => {
    const v = videoRef.current;
    if (!v) return;
    const nextMuted = !v.muted;
    v.muted = nextMuted;
    setCinemaMuted(nextMuted);
  };

  useEffect(() => {
    if (!cinemaMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCinemaMode(false);
        setCinemaMuted(true);
        if (videoRef.current) {
          videoRef.current.muted = true;
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cinemaMode]);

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
            ref={videoRef}
            key={activeClip.src}
            src={activeClip.src}
            poster={activeClip.poster}
            autoPlay
            loop
            muted={!cinemaMode || cinemaMuted}
            playsInline
            className="h-full w-full object-cover"
          />
        )}
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050505]/88 via-[#050505]/50 to-[#050505]/25 transition-opacity duration-500 ${
            cinemaMode ? 'opacity-0' : 'opacity-100'
          }`}
        />
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-[#050505]/65 transition-opacity duration-500 ${
            cinemaMode ? 'opacity-0' : 'opacity-100'
          }`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#050505]/70 via-[#050505]/25 to-transparent"
        />
      </div>

      {/* Minimal Floating Controls in Full-Color Cinema Mode */}
      {cinemaMode && (
        <div className="absolute right-6 top-24 z-30 flex items-center gap-2 sm:right-10 lg:right-14">
          <button
            type="button"
            onClick={toggleCinemaMute}
            data-cursor="hover"
            className="rounded-full border border-white/25 bg-black/70 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.2em] text-white/90 backdrop-blur-md transition-colors hover:border-white hover:text-white"
          >
            {cinemaMuted
              ? ru
                ? 'Включить звук'
                : 'Unmute'
              : ru
              ? 'Без звука'
              : 'Mute'}
          </button>
          <button
            type="button"
            onClick={exitCinemaMode}
            data-cursor="hover"
            aria-label={ru ? 'Выйти из просмотра' : 'Exit cinema mode'}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/70 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.2em] text-white/90 backdrop-blur-md transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <span aria-hidden="true">✕</span>
            {ru ? 'Выйти' : 'Exit'}
          </button>
        </div>
      )}

      <div
        ref={containerRef}
        className={`relative z-10 mx-auto flex w-full max-w-[1600px] flex-1 flex-col justify-between px-6 pb-8 pt-24 transition-opacity duration-500 sm:px-10 sm:pb-12 sm:pt-28 lg:px-14 lg:pb-14 lg:pt-32 ${
          cinemaMode ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <h1 className="sr-only">
          {titleLine1} {titleLine2}
        </h1>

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

        {/* Lower-left CTA pair over clean unobstructed video */}
        <div className="mt-auto pb-8 sm:pb-10">
          <div
            data-reveal
            className="reveal inline-grid auto-cols-fr grid-flow-row justify-items-stretch gap-3 self-start sm:grid-flow-col sm:gap-5"
          >
            <Magnetic>
              <button
                type="button"
                onClick={enterCinemaMode}
                className={`${ctaBase} border-[var(--accent)] bg-[var(--accent)]/[0.08] text-[var(--accent)] shadow-[0_0_24px_var(--accent-glow)] backdrop-blur-sm hover:bg-[var(--accent)]/[0.18] hover:shadow-[0_0_40px_var(--accent-glow)]`}
                data-cursor="hover"
              >
                <span aria-hidden="true" className="text-[12px]">
                  ▶
                </span>
                {ru ? 'Включить звук шоурила' : 'Play reel with sound'}
              </button>
            </Magnetic>
            <Magnetic>
              <a
                href="#contact"
                className={`${ctaBase} group border-[var(--foreground)]/30 bg-black/35 text-[var(--foreground)]/85 backdrop-blur-sm hover:border-[var(--foreground)]/60 hover:text-[var(--foreground)]`}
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

        {/* Bottom row — Background Reel Switcher + 9:16 Showreel Modal + Scroll Cue */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline-strong)] pt-4 sm:pr-28">
          <div className="flex min-w-0 flex-nowrap gap-1.5 overflow-x-auto pb-0.5 pr-6 [mask-image:linear-gradient(to_right,black_88%,transparent)] sm:flex-wrap sm:overflow-visible sm:pr-0 sm:[mask-image:none]">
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
              9:16 REEL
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
