'use client';

import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import ShowreelModal from './ShowreelModal';
import { MasterButton } from './MediaViewer';
import Magnetic from './Magnetic';
import PortfolioImage from './PortfolioImage';
import { useMediaQuery } from './useMediaQuery';
import VideoPreview from './VideoPreview';
import scalePoster from '../../public/works/cosmos/black-hole.webp';
import glassPoster from '../../public/posters/works/parfume-simulation/vid-04.webp';
import wideGlassPoster from '../../public/posters/works/parfume-simulation/vid-03.webp';
import simulationPoster from '../../public/posters/services/01-simulations.webp';

const HERO_CLIPS = [
  {
    id: 'scale',
    labelEn: 'Scale',
    labelRu: 'Масштаб',
    src: '/works/cosmos/black-hole.mp4',
    poster: scalePoster,
  },
  {
    id: 'luxury',
    labelEn: 'Glass',
    labelRu: 'Стекло',
    src: '/works/parfume-simulation/vid-04.mp4',
    poster: glassPoster,
  },
  {
    id: 'simulation',
    labelEn: 'Simulations',
    labelRu: 'Симуляции',
    src: '/services/01-simulations.mp4',
    poster: simulationPoster,
  },
] as const;

export default function Hero() {
  const { locale, t } = useLanguage();
  const ru = locale === 'ru';
  const wide = useMediaQuery('(min-aspect-ratio: 6/5)');
  const containerRef = useRef<HTMLDivElement>(null);
  const [showReel, setShowReel] = useState(false);
  const [clipIdx, setClipIdx] = useState(0);
  const [cinemaMode, setCinemaMode] = useState(false);

  const {
    kicker,
    title_line1: titleLine1,
    title_line2: titleLine2,
    cta_showreel: showreelCta,
    cta_contact: startProjectCta,
    scroll: scrollLabel,
  } = t.hero;

  const selected = HERO_CLIPS[clipIdx];
  const activeClip = selected.id === 'luxury' && wide
    ? { src: '/works/parfume-simulation/vid-03.mp4', poster: wideGlassPoster }
    : selected;

  const ctaBase =
    'inline-flex w-full items-center justify-center gap-3 rounded-full border-2 px-8 py-3.5 font-mono text-[12px] uppercase tracking-[0.22em] transition-all duration-300';

  useEffect(() => {
    if (!cinemaMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCinemaMode(false);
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
        <PortfolioImage
          src={activeClip.poster}
          alt=""
          loading="eager"
          fetchPriority="high"
          unoptimized
          className="absolute inset-0 h-full w-full object-cover"
        />
        {!showReel && <VideoPreview key={activeClip.src} src={activeClip.src} />}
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
            onClick={() => setCinemaMode(false)}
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
        inert={cinemaMode}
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
                onClick={() => setShowReel(true)}
                aria-haspopup="dialog"
                className={`${ctaBase} border-[var(--accent)] bg-[var(--accent)]/[0.08] text-[var(--accent)] shadow-[0_0_24px_var(--accent-glow)] backdrop-blur-sm hover:bg-[var(--accent)]/[0.18] hover:shadow-[0_0_40px_var(--accent-glow)]`}
                data-cursor="hover"
              >
                <span aria-hidden="true" className="text-[12px]">
                  ▶
                </span>
                {showreelCta}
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

        {/* Background switcher and distraction-free preview */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline-strong)] pt-4 sm:pr-28">
          <div className="flex w-full gap-1.5 sm:w-auto">
            {HERO_CLIPS.map((clip, idx) => (
              <button
                key={clip.id}
                type="button"
                data-cursor="hover"
                onClick={() => setClipIdx(idx)}
                aria-pressed={idx === clipIdx}
                className={`min-h-11 grow rounded-full border bg-black/55 px-2 py-1.5 font-mono text-[10px] uppercase tracking-[0.09em] backdrop-blur-sm transition-colors sm:min-h-8 sm:px-3 sm:tracking-[0.16em] ${
                  idx === clipIdx
                    ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]'
                    : 'border-[var(--hairline-strong)] text-white/75 hover:border-white/50 hover:text-white'
                }`}
              >
                <span className="hidden sm:inline">0{idx + 1} · </span>{ru ? clip.labelRu : clip.labelEn}
                {clip.id === 'luxury' && <sup className="ml-1 text-[8px] tracking-normal">4K</sup>}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {selected.id === 'luxury' && <MasterButton compact portrait={!wide} />}
            <button
              type="button"
              onClick={() => setCinemaMode(true)}
              data-cursor="hover"
              className="min-h-11 font-mono text-[10px] uppercase tracking-[0.16em] text-white/80 hover:text-[var(--accent)] sm:min-h-8"
            >
              {ru ? 'Скрыть интерфейс' : 'Hide controls'}
            </button>
            <a href="#works" className="hidden font-mono text-[10px] uppercase tracking-[0.28em] text-[var(--foreground)]/65 hover:text-[var(--accent)] sm:inline">
              {scrollLabel}
            </a>
          </div>
        </div>
      </div>

      <ShowreelModal open={showReel} onClose={() => setShowReel(false)} />
    </section>
  );
}
