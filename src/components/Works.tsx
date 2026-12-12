'use client';
import FeaturedWork, { featuredIds } from './FeaturedWork';

import { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/i18n/LanguageContext';
import AmbientParticles, { type HighlightRect } from './AmbientParticles';

function useReveal<T extends HTMLElement>() {
const ref = useRef<T>(null);
const [shown, setShown] = useState(false);

useEffect(() => {
  if (!ref.current) return;
  const obs = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) setShown(true);
    },
    { threshold: 0.04 }
  );
  obs.observe(ref.current);
  return () => obs.disconnect();
}, []);

return { ref, shown };
}

function FilterPill({
active,
label,
count,
onClick,
}: {
active: boolean;
label: string;
count: number;
onClick: () => void;
}) {
return (
  <button
    aria-pressed={active} onClick={onClick}
    className={`hover-line inline-flex items-baseline gap-1.5 pb-1 font-mono text-[11px] uppercase tracking-[0.22em] transition-colors duration-300 ${
      active
        ? 'is-active text-[var(--foreground)]'
        : 'text-[var(--foreground)]/40 hover:text-[var(--foreground)]/70'
    }`}
    data-cursor="hover"
  >
    {label}
    <span
      className={`text-[10px] transition-colors duration-300 ${
        active ? 'text-[var(--accent)]' : 'text-[var(--foreground)]/40'
      }`}
    >
      ({count})
    </span>
  </button>
);
}

const PREVIEW_MEDIA = '(min-width: 1024px) and (hover: hover) and (prefers-reduced-motion: no-preference)';

export default function Works() {
const { t, prefix } = useLanguage();
const [activeFilter, setActiveFilter] = useState<string>('all');
const [highlight, setHighlight] = useState<HighlightRect | null>(null);
const { ref, shown } = useReveal<HTMLElement>();

// Floating cover preview (clan.team-style): a small thumbnail follows
// the cursor with inertia while a project row is hovered. Desktop only.
const previewRef = useRef<HTMLDivElement>(null);
const previewState = useRef({ x: 0, y: 0, tx: 0, ty: 0, visible: false });
const [previewCover, setPreviewCover] = useState<string | null>(null);

const previewFrame = useRef(0);
function movePreview() {
  const el = previewRef.current;
  const s = previewState.current;
  previewFrame.current = 0;
  if (!el || !s.visible) return;
  s.x += (s.tx - s.x) * 0.16;
  s.y += (s.ty - s.y) * 0.16;
  el.style.transform = `translate3d(${s.x + 28}px, ${s.y - 90}px, 0)`;
  el.style.opacity = '1';
  if (Math.hypot(s.tx - s.x, s.ty - s.y) > 0.5) {
    previewFrame.current = requestAnimationFrame(movePreview);
  }
}

useEffect(() => {
  const media = window.matchMedia(PREVIEW_MEDIA);
  const stop = () => {
    cancelAnimationFrame(previewFrame.current);
    previewFrame.current = 0;
    previewState.current.visible = false;
    if (previewRef.current) previewRef.current.style.opacity = '0';
  };
  media.addEventListener('change', stop);
  return () => {
    media.removeEventListener('change', stop);
    stop();
  };
}, []);

const total = t.works.projects.length;
const counts = useMemo(() => {
  const c: Record<string, number> = { all: total };
  for (const p of t.works.projects) {
    c[p.category] = (c[p.category] ?? 0) + 1;
  }
  return c;
}, [t.works.projects, total]);

const filterKeys = Object.keys(t.works.filters) as Array<keyof typeof t.works.filters>;

const filtered = useMemo(
  () =>
    activeFilter === 'all'
      ? t.works.projects
      : t.works.projects.filter((p) => p.category === activeFilter),
  [t.works.projects, activeFilter]
);

const handleCardEnter = (e: React.MouseEvent<HTMLElement>) => {
  const target = e.currentTarget;
  const section = ref.current;
  if (!section) return;
  const tr = target.getBoundingClientRect();
  const sr = section.getBoundingClientRect();
  setHighlight({
    x: tr.left - sr.left,
    y: tr.top - sr.top,
    w: tr.width,
    h: tr.height,
  });
};
const handleCardLeave = () => setHighlight(null);


return (
  <section
    id="works"
    ref={ref}
    className="relative py-14 sm:py-24 lg:py-36"
    onMouseMove={(e) => {
      previewState.current.tx = e.clientX;
      previewState.current.ty = e.clientY;
      if (previewState.current.visible && !previewFrame.current) movePreview();
    }}
  >
    <AmbientParticles highlight={highlight} count={260} seed={101} />
    <div className="relative z-10 mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14">
      {/* Section header */}
      <div
        className={`mb-16 flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between ${
          shown ? 'reveal is-in' : 'reveal'
        }`}
      >
        <div className="max-w-2xl">
          <p className="mb-6 font-mono text-[11px] uppercase tracking-[0.32em] text-[var(--foreground)]/45">
            <span className="accent-diamond">✦</span> {t.works.section_label}
          </p>
          <h2 className="font-display text-[clamp(2.6rem,7vw,6rem)] font-medium leading-[0.98] tracking-[-0.04em] text-[var(--foreground)]">
            {t.works.title}
          </h2>
          {t.works.subtitle && (
            <p className="mt-7 max-w-md text-[15px] leading-[1.7] text-[var(--foreground)]/45">
              {t.works.subtitle}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <FilterPill
            label={t.works.filters.all}
            count={counts.all ?? 0}
            active={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
          />
          {filterKeys
            .filter((k) => k !== 'all')
            .map((k) => (
              <FilterPill
                key={k}
                label={t.works.filters[k]}
                count={counts[k] ?? 0}
                active={activeFilter === k}
                onClick={() => setActiveFilter(k)}
              />
            ))}
        </div>
      </div>

      {activeFilter === "all" && <FeaturedWork />}
      <div className="border-t border-[var(--hairline)]">
        {filtered.filter(p => activeFilter !== "all" || !featuredIds.includes(p.id)).map((project, i) => {
          const idx = String(i + 1 + (activeFilter === "all" ? featuredIds.length : 0)).padStart(2, '0');
          const tot = String(filtered.length).padStart(2, '0');
          return (
            <Link
              key={project.id}
              href={`${prefix}/works/${project.id}`}
              className={`group relative block overflow-hidden border-b border-[var(--hairline)] transition-[background-color] duration-500 hover:bg-[var(--foreground)]/[0.015] ${
                shown ? 'reveal is-in' : 'reveal'
              }`}
              style={{ transitionDelay: `${120 + i * 90}ms` }}
              onMouseEnter={(e) => {
                handleCardEnter(e);
                if (!project.cover || !window.matchMedia(PREVIEW_MEDIA).matches) return;
                setPreviewCover(project.cover);
                const x = e.clientX, y = e.clientY;
                previewState.current = { x, y, tx: x, ty: y, visible: true };
                if (!previewFrame.current) movePreview();
              }}
              onMouseLeave={() => {
                handleCardLeave();
                previewState.current.visible = false;
                if (previewRef.current) previewRef.current.style.opacity = '0';
              }}
              data-cursor="view"
              data-cursor-label={t.works.view_project}
            >
              {/* Cover preview — always visible on mobile, hover-revealed on desktop */}
              {project.cover ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-[55%] opacity-40 transition-opacity duration-500 lg:opacity-0 lg:group-hover:opacity-100"
                  style={{
                    WebkitMaskImage:
                      'linear-gradient(to left, #000 35%, transparent 100%)',
                    maskImage:
                      'linear-gradient(to left, #000 35%, transparent 100%)',
                  }}
                >
                  <div className="relative h-full w-full overflow-hidden bg-[var(--foreground)]/[0.02]">
                    <img
                      src={project.cover}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover opacity-65"
                      style={{
                        objectPosition:
                          project.id === 'metalplace' ? 'center 22%' : undefined,
                      }}
                    />
                    <span className="absolute inset-0 hidden items-center justify-end pr-12 font-display text-[clamp(4rem,10vw,9rem)] font-medium leading-none tracking-[-0.05em] text-[var(--accent)]/[0.22] mix-blend-screen lg:flex">
                      {idx}
                    </span>
                    <span className="absolute bottom-3 left-6 hidden font-mono text-[9px] uppercase tracking-[0.32em] text-[var(--foreground)]/40 lg:block">
                      <span className="accent-diamond">✦</span> {t.works.featured.preview}
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="relative z-10 grid grid-cols-[auto_1fr_auto] items-center gap-6 py-7 pr-3 sm:gap-10 sm:py-9 lg:gap-14 lg:py-10 lg:pr-10">
                {/* Number */}
                <span className="font-mono text-[11px] tabular-nums tracking-[0.16em] text-[var(--foreground)]/35 transition-colors duration-500 group-hover:text-[var(--accent)]">
                  {idx}
                  <span className="text-[var(--foreground)]/20">/{tot}</span>
                </span>

                {/* Title + tags */}
                <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:gap-8">
                  <h3 className="font-display text-[clamp(1.8rem,4.6vw,3.2rem)] font-medium leading-[1] tracking-[-0.025em] text-[var(--foreground)]/85 transition-[transform,color] duration-500 group-hover:translate-x-2 group-hover:text-[var(--accent)] min-[1400px]:w-[31rem] min-[1400px]:shrink-0">
                    {project.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
                    {project.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="shrink-0 whitespace-nowrap rounded-full border border-[var(--hairline)] px-3 py-[5px] font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--foreground)]/55"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Year + arrow */}
                <div className="flex items-center gap-4">
                  <span className="hidden font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--foreground)]/35 md:inline">
                    {project.client}
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--foreground)]/55">
                    {project.year}
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-[18px] text-[var(--foreground)]/40 transition-[transform,color] duration-500 group-hover:translate-x-1 group-hover:text-[var(--accent)]"
                  >
                    →
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Bottom meta */}
      <div className="mt-10 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.32em] text-[var(--foreground)]/35">
        <span>
          <span className="text-[var(--accent)]">
            ({String(filtered.length).padStart(2, '0')})
          </span>{' '}
          {t.works.section_label}
        </span>
        <span>↗ {t.works.featured.index}</span>
      </div>
    </div>

    {/* Floating cover preview that follows the cursor (desktop only) */}
    <div
      ref={previewRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-40 hidden opacity-0 transition-opacity duration-300 lg:block"
    >
      {previewCover ? (
        <img
          src={previewCover}
          alt=""
          className="h-[150px] w-[240px] rounded-md border border-[var(--hairline-strong)] object-cover shadow-[0_24px_70px_rgba(0,0,0,0.55)]"
        />
      ) : null}
    </div>
  </section>
);
}
