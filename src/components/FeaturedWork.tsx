'use client';

import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';
import blackHole from '../../public/works/cosmos/black-hole.webp';
import PortfolioImage from './PortfolioImage';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';

export const featuredIds = ['cosmos', 'parfume-simulation', 'hoodi-cloth'];

function Preview({ src, cosmos }: { src: string; cosmos: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let visible = false;
    const sync = () => {
      if (!visible || document.hidden || !motion.matches || connection?.saveData) {
        video.pause();
        video.style.opacity = '0';
        return;
      }
      if (!video.src) video.src = src;
      video.play().catch(() => { video.style.opacity = '0'; });
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.35;
      sync();
    }, { threshold: 0.35 });
    observer.observe(video);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
      video.pause();
    };
  }, [src]);
  return <video style={cosmos ? { objectPosition: '35% top' } : undefined} ref={ref} muted playsInline loop preload="none" aria-hidden="true"
    onPlaying={e => { e.currentTarget.style.opacity = '1'; }}
    className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-500" />;
}

export default function FeaturedWork() {
  const { t, prefix } = useLanguage();
  const [paused, setPaused] = useState(false);
  const copy = t.works.featured;
  return (
    <div className="mb-8">
      <div className="grid gap-x-6 gap-y-12 md:grid-cols-2 sm:gap-y-16">
        {featuredIds.map((id, index) => {
          const project = t.works.projects.find(p => p.id === id);
          if (!project) return null;
          const item = copy.items[index];
          return (
            <Link key={id} href={`${prefix}/works/${id}`} data-cursor="view" data-cursor-label={t.works.view_project}
              className={`group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] ${index === 0 ? 'md:col-span-2' : ''}`}>
              <div className={`relative overflow-hidden bg-neutral-900 ${index === 0 ? 'aspect-[4/3] md:aspect-[2.18]' : 'aspect-[4/5] md:aspect-[6/5]'}`}>
                {id === 'cosmos' ? (
                  <Image src={blackHole} placeholder="blur" alt="" fill loading="eager" fetchPriority="low"
                    sizes="100vw" className="object-cover object-[35%_top]" />
                ) : (
                  <PortfolioImage src={project.cover} alt=""
                    loading="lazy"
                    fetchPriority="low"
                    sizes="(max-width: 767px) 100vw, 50vw"
                    className="absolute inset-0 size-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105" />
                )}
                {!paused && index < 2 && <Preview cosmos={id === 'cosmos'} src={id === 'cosmos' ? '/works/cosmos/black-hole.mp4' : `/works/${id}/preview.mp4`} />}
                <span className="absolute top-4 left-4 bg-black/80 px-3 py-2 font-mono text-[11px] tracking-[.16em] text-white uppercase">
                  <span className="text-[var(--accent)]">0{index + 1}</span> / {item.label}
                </span>
              </div>
              <div className="relative mt-5 flex items-start justify-between gap-4 border-b border-white/15 pb-7">
                <div>
                  <h3 className="font-display text-[clamp(1.85rem,3.4vw,3.5rem)] font-bold leading-[1.02] tracking-[-0.04em] text-[var(--foreground)]">{project.title}</h3>
                  <p className="mt-2 max-w-2xl font-sans text-[14px] font-light leading-relaxed text-[var(--foreground)]/52 sm:text-[15px]">{item.line}</p>
                </div>
                <ArrowUpRight aria-hidden="true" className="size-8 shrink-0 text-[var(--accent)]" />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[2px] origin-left scale-x-0 bg-white transition-transform duration-500 group-hover:scale-x-100"
                />
              </div>
            </Link>
          );
        })}
      </div>
      <div className="mt-16 flex items-center justify-between gap-4 font-mono text-xs tracking-widest uppercase">
        <h3>{copy.more}</h3>
        <button type="button" className="py-3 text-white/70 hover:text-white motion-reduce:hidden" onClick={() => setPaused(!paused)}>
          {paused ? copy.resume : copy.pause}
        </button>
      </div>
    </div>
  );
}
