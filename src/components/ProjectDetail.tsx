'use client';

import { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import PortfolioImage from './PortfolioImage';
import { services } from '@/lib/service-index';
import gallery from '@/lib/gallery.json';
import GalleryVideo from './GalleryVideo';
import { FullFrame, MasterButton } from './MediaViewer';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Marquee from '@/components/Marquee';
import { useLanguage } from '@/i18n/LanguageContext';
import pavilion from '../../public/mockups/cosmos-pavilion.webp';
import ceiling from '../../public/mockups/cosmos-detail.webp';
import perfumeCover from '../../public/works/parfume-simulation/wide.webp';
import hoodiCover from '../../public/works/hoodi-cloth/wide.webp';
import storefront from '../../public/mockups/perfume-window.webp';
import installation from '../../public/mockups/hoodi-gallery.webp';

// These are placement concepts. Keep the actual footage separately labelled.
const mockups = {
  cosmos: {
    src: pavilion,
    ru: 'Вечерний вид павильона',
    en: 'Pavilion at dusk',
  },
  'parfume-simulation': {
    src: storefront,
    ru: 'Витрина парфюмерного бутика',
    en: 'Perfume boutique window',
  },
  'hoodi-cloth': {
    src: installation,
    ru: 'Медиаинсталляция в галерее',
    en: 'Gallery installation',
  },
};

/**
 * Tiny editorial monogram badge used in place of full brand SVGs.
 * Stays minimal and on-brand; works at any size; no extra requests.
 */
function PlatformBadge({
  href,
  label,
  monogram,
}: {
  href: string;
  label: string;
  monogram: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="group/badge inline-flex items-center gap-2 rounded-full border border-[var(--hairline)] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/55 transition-[color,border-color,background-color] duration-300 hover:border-[var(--accent)] hover:bg-[var(--accent)]/[0.06] hover:text-[var(--accent)]"
      data-cursor="hover"
    >
      <span
        aria-hidden="true"
        className="flex h-5 w-5 items-center justify-center rounded-full border border-current font-display text-[10px] tracking-normal"
      >
        {monogram}
      </span>
      {label}
      <span aria-hidden="true" className="text-current/60 group-hover/badge:text-[var(--accent)]">
        ↗
      </span>
    </a>
  );
}

/**
 * Bento visual cell — empty grid placeholder by default; when `src` is
 * provided it renders an actual image/video filling the cell with a
 * subtle dark gradient so the corner labels stay legible.
 */
function BentoVisual({
  label,
  caption,
  aspect = 'aspect-[4/3]',
  className = '',
  big = false,
  src,
}: {
  label: string;
  caption?: string;
  aspect?: string;
  className?: string;
  big?: boolean;
  src?: string;
}) {
  const isVideo =
    typeof src === 'string' && src.toLowerCase().endsWith('.mp4');
  const hasMedia = typeof src === 'string' && src.length > 0;
  return (
    <div
      className={`relative flex ${aspect} flex-col justify-between overflow-hidden rounded-sm border border-[var(--hairline)] bg-[var(--foreground)]/[0.015] p-6 lg:p-8 ${className}`}
    >
      {hasMedia ? (
        <>
          {isVideo ? (
            <GalleryVideo className="absolute inset-0 h-full w-full object-cover" src={src} />
          ) : (
            <PortfolioImage
              sizes="(max-width: 1023px) 100vw, (max-width: 1600px) 67vw, 990px"
              frame={gallery[src as keyof typeof gallery]}
              src={src}
              alt={label}
              className="absolute inset-0 h-full w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          )}
          {/* Legibility wash for the label/caption */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[var(--background)]/35 via-transparent to-[var(--background)]/45"
          />
        </>
      ) : (
        <span
          aria-hidden="true"
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(245,243,238,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,243,238,0.05) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      )}
      <span className="relative font-mono text-[10px] uppercase tracking-[0.28em] text-[var(--foreground)]/55">
        {label}
      </span>
      {big && !hasMedia && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center font-display text-[clamp(4rem,12vw,10rem)] font-medium leading-none tracking-[-0.05em] text-[var(--accent)]/[0.10]"
        >
          +
        </span>
      )}
      {caption && (
        <span className="relative font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/55">
          {caption}
        </span>
      )}
    </div>
  );
}

// Bento layout pattern for the gallery. Cells cycle through a small
// rotating set of (col-span, row-span, aspect) tuples so a long list
// of frames doesn't read as one flat scroll. Each tuple lands on a
// 12-column grid; the pattern repeats every 7 items so neighbouring
// pages don't look identical.
const BENTO_PATTERN: Array<{ cls: string; aspect: string }> = [
  // wide hero — shared 460px row height on desktop
  { cls: 'col-span-12 lg:col-span-8', aspect: 'aspect-[16/10] lg:aspect-auto lg:h-[460px]' },
  // tall companion — matches row 1 height
  { cls: 'col-span-12 lg:col-span-4', aspect: 'aspect-[16/10] lg:aspect-auto lg:h-[460px]' },
  // 3-up row — shared 380px row height on desktop
  { cls: 'col-span-6 lg:col-span-4', aspect: 'aspect-square lg:aspect-auto lg:h-[380px]' },
  { cls: 'col-span-6 lg:col-span-4', aspect: 'aspect-square lg:aspect-auto lg:h-[380px]' },
  { cls: 'col-span-12 lg:col-span-4', aspect: 'aspect-[16/10] lg:aspect-auto lg:h-[380px]' },
  // 2-up row — shared 420px row height on desktop
  { cls: 'col-span-12 lg:col-span-7', aspect: 'aspect-[16/10] lg:aspect-auto lg:h-[420px]' },
  { cls: 'col-span-12 lg:col-span-5', aspect: 'aspect-[16/10] lg:aspect-auto lg:h-[420px]' },
];

function BentoGallery({
  label,
  items,
  title,
  kind,
}: {
  label: string;
  items: readonly string[];
  title: string;
  kind: 'moodboard' | 'experiments' | 'gallery';
}) {
  const total = items.length;
  return (
    <section className="relative pb-24 lg:pb-32" data-gallery={kind}>
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14">
        <p className="mb-8 font-mono text-[11px] uppercase tracking-[0.28em] text-[var(--foreground)]/50">
          {label}
        </p>
        <div className="grid grid-cols-12 gap-3 sm:gap-4">
          {items.map((src, i) => {
            const isVideo = src.toLowerCase().endsWith('.mp4');
            const isTrailingOrphan =
              i === items.length - 1 && (i % 7 === 0 || i % 7 === 2 || i % 7 === 5);
            const cell = isTrailingOrphan
              ? { cls: 'col-span-12', aspect: 'aspect-[16/9] lg:aspect-auto lg:h-[520px]' }
              : BENTO_PATTERN[i % BENTO_PATTERN.length];
            return (
              <figure
                key={`${src}-${i}`}
                className={`relative overflow-hidden rounded-sm border border-[var(--hairline)] bg-[var(--foreground)]/[0.012] ${cell.cls} ${cell.aspect}`}
              >
                {isVideo ? (
                  <GalleryVideo className="block h-full w-full object-cover" src={src} />
                ) : (
                  <PortfolioImage
                    sizes={isTrailingOrphan
                      ? '(max-width: 1600px) 100vw, 1488px'
                      : '(max-width: 1023px) 100vw, (max-width: 1600px) 67vw, 990px'}
                    frame={gallery[src as keyof typeof gallery]}
                    src={src}
                    alt={`${title} — ${label} ${i + 1}`}
                    className="block h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                )}
                <figcaption
                  className={`pointer-events-none absolute left-4 font-mono text-[10px] uppercase tracking-[0.22em] ${
                    isVideo
                      ? 'top-3 rounded-sm bg-black/65 px-2 py-0.5 text-[var(--foreground)]/80 backdrop-blur-sm'
                      : 'bottom-3 text-[var(--foreground)]/65'
                  }`}
                >
                  <span className="text-[var(--accent)]">
                    {String(i + 1).padStart(2, '0')}
                  </span>{' '}
                  / {String(total).padStart(2, '0')}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// Portraits sit together, and landscape films can take a whole row.
// Fall back to single frames if the editor changes the number of assets.
const galleryRows: Record<string, number[]> = {
  cosmos: [2],
  'parfume-simulation': [3, 1, 3, 1, 2],
  'hoodi-cloth': [2, 3, 2],
  'thyname-animation': [2, 2, 2, 1],
};

function ProjectGallery({
  label,
  items,
  title,
  kind,
  rows = [],
}: {
  label: string;
  items: readonly string[];
  title: string;
  kind: 'moodboard' | 'experiments' | 'gallery';
  rows?: readonly number[];
}) {
  const total = items.length;
  const layout = rows.reduce((sum, count) => sum + count, 0) === total ? rows : items.map(() => 1);
  const groups = layout.map((count, row) => {
    const start = layout.slice(0, row).reduce((sum, n) => sum + n, 0);
    const cells = items.slice(start, start + count).map((src, offset) => {
      const frame = gallery[src as keyof typeof gallery];
      const ratio = frame ? frame.width / frame.height : 1;
      return { src, frame, ratio, index: start + offset };
    });
    return { start, cells, width: cells.reduce((sum, cell) => sum + cell.ratio, 0) };
  });
  return (
    <section className="relative pb-24 lg:pb-32" data-gallery={kind}>
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14">
        <p className="mb-8 font-mono text-[11px] uppercase tracking-[0.28em] text-[var(--foreground)]/50">
          {label}
        </p>
        <div className="flex flex-col gap-3 sm:gap-4">
          {groups.map(({ start, cells, width }) => (
            <div key={start} className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
              {cells.map(({ src, frame, ratio, index: i }) => {
                const isVideo = src.toLowerCase().endsWith('.mp4');
                // Share a row height without clipping artwork or video controls.
                const share = ratio / width;
                const sizes = `(max-width: 639px) 100vw, (max-width: 1600px) ${Math.ceil(share * 100)}vw, ${Math.ceil(share * 1488)}px`;
                return (
                  <figure
                    key={src}
                    style={{ flexGrow: ratio }}
                    className="relative min-w-0 overflow-hidden rounded-sm border border-[var(--hairline)] bg-[var(--foreground)]/[0.012] sm:basis-0"
                  >
                    {isVideo ? (
                      <GalleryVideo className="block h-auto w-full" src={src} />
                    ) : (
                      <PortfolioImage
                        sizes={sizes}
                        frame={frame}
                        src={src}
                        alt={`${title} — ${label} ${i + 1}`}
                        className="block h-auto w-full"
                        loading="lazy"
                        decoding="async"
                      />
                    )}
                    {isVideo ? (
                      <MasterButton source={src} />
                    ) : frame && Math.max(frame.width, frame.height) >= 1600 ? (
                      <FullFrame src={src} alt={`${title} · ${i + 1}`} width={frame.width} height={frame.height} />
                    ) : null}
                    <figcaption
                      className={`pointer-events-none absolute left-4 font-mono text-[10px] uppercase tracking-[0.22em] ${
                        isVideo
                          ? 'top-3 rounded-sm bg-black/65 px-2 py-0.5 text-[var(--foreground)]/80 backdrop-blur-sm'
                          : 'bottom-3 text-[var(--foreground)]/55'
                      }`}
                    >
                      <span className="text-[var(--accent)]">
                        {String(i + 1).padStart(2, '0')}
                      </span>{' '}
                      / {String(total).padStart(2, '0')}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function ProjectDetail({ slug }: { slug: string }) {
  const { t, prefix, locale } = useLanguage();
  const ru = locale === 'ru';
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [slug]);

  const projects = t.works.projects;
  const index = useMemo(
    () => projects.findIndex((p) => p.id === slug),
    [projects, slug]
  );
  // The i18n JSON contains a heterogeneous shape per project (some
  // include `moodboard`, `experiments`, `bento`, etc., others don't),
  // so we cast to a single wide shape with optional fields once and
  // let the JSX rely on `?.` to skip missing pieces gracefully.
  type ProjectShape = (typeof projects)[number] & {
    moodboard?: readonly string[];
    experiments?: readonly string[];
    simpleBento?: boolean;
    bentoGallery?: boolean;
    bento?: {
      moodboard?: string;
      breakdown?: string;
      frame02?: string;
      frame03?: string;
    };
    caseStudy?: {
      role: string;
      caseTools: string;
      challenge: string;
      outcome: string;
      techBreakdown: string[];
    };
  };
  const project = projects[index] as ProjectShape | undefined;
  const mockup = mockups[slug as keyof typeof mockups];
  const next = projects[(index + 1) % projects.length];

  if (!project) return null;

  const cover = slug === 'parfume-simulation' ? perfumeCover
    : slug === 'hoodi-cloth' ? hoodiCover : project.cover;
  // Keep the process grid only where it contains independent material.
  const duplicateGrid = project.bento && Object.values(project.bento).every(
    src => !src || project.gallery?.includes(src) || project.experiments?.includes(src)
  );
  const clothBoard = slug === 'hoodi-cloth' && project.bento?.moodboard;
  const idx = String(index + 1).padStart(2, '0');
  const tot = String(projects.length).padStart(2, '0');

  return (
    <>
      <Navigation rooted />
      <main id="project-top" data-project-id={project.id} className="bg-[var(--background)]">
        {/* Hero */}
        <section className="relative pb-20 pt-36 sm:pt-44 lg:pb-28">
          <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14">
            <div className="mb-12 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--foreground)]/60">
              <Link
                href={`${prefix || "/"}#works`}
                className="hover-line inline-flex items-center gap-2 pb-1 transition-colors duration-300 hover:text-[var(--foreground)]"
                data-cursor="hover"
              >
                ← {t.project.back_to_works}
              </Link>
              <span>
                <span className="text-[var(--accent)]">({idx}/{tot})</span>{' '}
                · {project.client}
              </span>
            </div>

            <p
              className="reveal-auto mb-8 font-mono text-[11px] uppercase tracking-[0.32em] text-[var(--foreground)]/60"
              style={{ animationDelay: '40ms' }}
            >
              {project.year} —{' '}
              {t.works.filters[project.category as keyof typeof t.works.filters]}
            </p>

            <h1
              className="reveal-auto mb-12 max-w-[1400px] font-display text-[clamp(3rem,11vw,11rem)] font-medium leading-[0.92] tracking-[-0.045em] [overflow-wrap:anywhere] text-[var(--foreground)]"
              style={{ animationDelay: '120ms' }}
            >
              {project.title}
            </h1>

            <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
              <p
                className="reveal-auto max-w-2xl text-[18px] leading-[1.65] text-[var(--foreground)]/75"
                style={{ animationDelay: '220ms' }}
              >
                {project.description}
              </p>
              <div
                className="reveal-auto flex flex-col gap-5"
                style={{ animationDelay: '300ms' }}
              >
                <div className="flex flex-wrap items-start gap-2">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-[var(--hairline)] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--foreground)]/65"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {services.filter(item => item.projects.some(id => id === slug)).map(item => (
                    <Link key={item.slug} href={prefix + '/services/' + item.slug} prefetch={false}
                      className="py-2 text-sm text-[var(--accent)] underline underline-offset-4 hover:text-white">
                      {item[locale]} <ArrowUpRight aria-hidden="true" className="inline size-4" />
                    </Link>
                  ))}
                  {slug === 'parfume-simulation' && <MasterButton />}
                  {project.links.behance && (
                    <PlatformBadge
                      href={project.links.behance}
                      label="Behance"
                      monogram="Be"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Wide stills keep the full composition of the product on desktop. */}
        <section className="relative">
          <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14">
            <div className={`relative flex items-center justify-center overflow-hidden rounded-sm border border-[var(--hairline)] bg-[var(--foreground)]/[0.015] ${slug === 'cosmos' ? 'aspect-square sm:aspect-video' : 'aspect-video'}`}>
              {cover ? (
                <>
                  <PortfolioImage
                    sizes="(max-width: 1600px) 100vw, 1500px"
                    src={cover}
                    alt={project.title}
                    className="absolute inset-0 h-full w-full object-cover"
                    loading="eager"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--background)]/45 via-transparent to-transparent"
                  />
                </>
              ) : (
                <>
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 opacity-40"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgba(245,243,238,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,243,238,0.06) 1px, transparent 1px)',
                      backgroundSize: '64px 64px',
                    }}
                  />
                  <span className="font-display text-[clamp(6rem,18vw,16rem)] font-medium leading-none tracking-[-0.05em] text-[var(--accent)]/[0.12]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </>
              )}
              <span className="absolute bottom-6 left-6 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/60">
                {project.client}
              </span>
              {cover && typeof cover !== 'string' ? (
                <FullFrame src={cover.src} alt={project.title} width={cover.width} height={cover.height} />
              ) : (
                <span className="absolute right-6 top-6 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/55">
                  {project.year}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Collapsible Case Study Details — borderless-sides architectural row with animated white hairline */}
        <section className="py-12 lg:py-16">
          <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14">
            <details className="group border-y border-[var(--hairline)]">
              <summary
                data-cursor="hover"
                className="group/summary relative flex cursor-pointer list-none items-center justify-between gap-4 py-6 [&::-webkit-details-marker]:hidden"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-white/60 transition-transform duration-500 group-hover/summary:scale-x-100"
                />
                <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--foreground)]/65">
                    {t.project.case_meta_label}
                  </span>
                  <span className="font-display text-lg font-medium text-[var(--foreground)] sm:text-xl">
                    {project.client} · {project.caseStudy?.caseTools ?? project.tags.join(', ')}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  {project.outputs.length > 0 && (
                    <span className="hidden translate-x-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--foreground)]/80 opacity-0 transition-all duration-300 group-hover/summary:translate-x-0 group-hover/summary:opacity-100 lg:inline-block">
                      {project.outputs.slice(0, 3).join(' · ')}
                    </span>
                  )}
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/30 font-mono text-lg text-white/80 transition-all duration-300 group-hover/summary:-translate-x-1 group-hover/summary:rotate-90 group-hover/summary:border-white group-hover/summary:bg-white group-hover/summary:text-black group-open:rotate-45"
                  >
                    +
                  </span>
                </div>
              </summary>

              <div className="border-t border-[var(--hairline)] pb-10 pt-8">
                {project.caseStudy ? (
                  <>
                    <div className="mb-10 flex flex-wrap gap-x-12 gap-y-4 border-b border-[var(--hairline)] pb-6 font-mono text-[11px] uppercase tracking-[0.22em]">
                      <div>
                        <span className="text-[var(--foreground)]/65">{t.project.client_label}: </span>
                        <span className="text-[var(--foreground)]">{project.client}</span>
                      </div>
                      <div>
                        <span className="text-[var(--foreground)]/65">{t.project.role_label}: </span>
                        <span className="text-[var(--foreground)]">{project.caseStudy.role}</span>
                      </div>
                      <div>
                        <span className="text-[var(--foreground)]/65">{t.project.tools_label}: </span>
                        <span className="text-[var(--foreground)]">{project.caseStudy.caseTools}</span>
                      </div>
                    </div>

                    <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
                      <div>
                        <p className="mb-5 border-b border-white/15 pb-3 font-mono text-[13px] font-semibold uppercase tracking-[0.32em] text-[var(--accent)] sm:text-[14px]">
                          {t.project.theProject_label}
                        </p>
                        <div className="space-y-5">
                          <div>
                            <strong className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--foreground)]">
                              {t.project.challenge_label}
                            </strong>
                            <p className="text-[15px] font-light leading-[1.8] text-[var(--foreground)]/80">
                              {project.caseStudy.challenge}
                            </p>
                          </div>
                          <div>
                            <strong className="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--foreground)]">
                              {t.project.outcome_label}
                            </strong>
                            <p className="text-[15px] font-light leading-[1.8] text-[var(--foreground)]/80">
                              {project.caseStudy.outcome}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="lg:border-l lg:border-[var(--hairline)] lg:pl-16">
                        <p className="mb-5 border-b border-white/15 pb-3 font-mono text-[13px] font-semibold uppercase tracking-[0.32em] text-[var(--accent)] sm:text-[14px]">
                          {t.project.techBreakdown_label}
                        </p>
                        <ul className="space-y-3.5 text-[15px] font-light leading-[1.8] text-[var(--foreground)]/82">
                          {project.caseStudy.techBreakdown.map((item: string, i: number) => (
                            <li key={i} className="flex gap-3">
                              <span className="mt-0.5 shrink-0 text-[var(--accent)]">+</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
            </details>
          </div>
        </section>

        {slug === 'cosmos' ? (
          <section className="mx-auto max-w-[1600px] px-6 pb-20 sm:px-10 lg:px-14 lg:pb-28">
            <h2 className="mb-7 font-display text-3xl tracking-tight sm:text-5xl">
              {ru ? 'Внутри павильона' : 'Inside the pavilion'}
            </h2>
            <div className="grid items-start gap-8 md:grid-cols-[9fr_20fr] md:gap-5">
              <figure>
                <video width={720} height={900} controls muted playsInline preload="none"
                  aria-label={ru ? 'Съёмка LED-потолка в Москве' : 'LED ceiling filmed in Moscow'}
                  poster="/posters/works/cosmos/on-site.webp" src="/works/cosmos/on-site.mp4"
                  className="block aspect-[4/5] w-full rounded-sm bg-black object-contain" />
                <figcaption className="mt-4 font-mono text-[11px] uppercase tracking-widest text-white/75">
                  {ru ? 'Съёмка на площадке · 18 с' : 'On-site footage · 18 s'}
                </figcaption>
              </figure>
              <figure>
                <div className="relative">
                  <PortfolioImage src={ceiling} loading="lazy"
                    alt={ru ? 'Спутник и сегменты потолочного экрана' : 'Satellite and ceiling display segments'}
                    sizes="(max-width: 767px) 100vw, (max-width: 1600px) 69vw, 1012px"
                    className="block h-auto w-full rounded-sm" />
                  <FullFrame src={ceiling.src} width={ceiling.width} height={ceiling.height}
                    alt={ru ? 'Деталь потолка' : 'Ceiling detail'} />
                </div>
                <figcaption className="mt-4 font-mono text-[11px] uppercase tracking-widest text-white/75">
                  {ru ? 'Деталь потолка' : 'Ceiling detail'}
                </figcaption>
              </figure>
            </div>
          </section>
        ) : !project.simpleBento && !duplicateGrid && !clothBoard && (
          <section className="pb-24 lg:pb-32">
            <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14">
              <div className="grid grid-cols-12 gap-3 sm:gap-4">
                <BentoVisual
                  label={ru ? 'Мудборд' : 'Moodboard'}
                  caption={ru ? '01 / Референс' : '01 / Reference'}
                  aspect="aspect-[4/5] lg:aspect-auto lg:min-h-[360px]"
                  className="col-span-12 lg:col-span-4"
                  src={project.bento?.moodboard}
                />
                <BentoVisual
                  label={ru ? 'Брейкдаун' : 'Breakdown'}
                  caption={ru ? 'Процесс — Кадр 01' : 'Process — Frame 01'}
                  aspect="aspect-[16/7]"
                  className="col-span-12 lg:col-span-8"
                  big
                  src={project.bento?.breakdown}
                />
                <BentoVisual
                  label={ru ? 'Кадр' : 'Frame'}
                  caption={ru ? 'Процесс — Кадр 02' : 'Process — Frame 02'}
                  aspect="aspect-square"
                  className="col-span-6"
                  src={project.bento?.frame02}
                />
                <BentoVisual
                  label={ru ? 'Кадр' : 'Frame'}
                  caption={ru ? 'Процесс — Кадр 03' : 'Process — Frame 03'}
                  aspect="aspect-square"
                  className="col-span-6"
                  src={project.bento?.frame03}
                />
              </div>
            </div>
          </section>
        )}

        {/* Reserve cropped tiles for references. Show final work in its native ratio. */}
        {project.moodboard && project.moodboard.length > 0 ? (
          project.bentoGallery ? (
            <BentoGallery
              label={t.project.moodboard_label}
              items={project.moodboard}
              title={project.title}
              kind="moodboard"
            />
          ) : (
            <ProjectGallery
              label={t.project.moodboard_label}
              items={project.moodboard}
              title={project.title}
              kind="moodboard"
            />
          )
        ) : null}

        {clothBoard ? (
          <ProjectGallery
            label={t.project.experiments_label}
            items={[clothBoard, ...(project.experiments ?? [])]}
            title={project.title}
            kind="experiments"
            rows={[3]}
          />
        ) : project.experiments && project.experiments.length > 0 ? (
          project.bentoGallery ? (
            <BentoGallery
              label={t.project.experiments_label}
              items={project.experiments}
              title={project.title}
              kind="experiments"
            />
          ) : (
            <ProjectGallery
              label={t.project.experiments_label}
              items={project.experiments}
              title={project.title}
              kind="experiments"
            />
          )
        ) : null}

        {project.gallery && project.gallery.length > 0 ? (
          <ProjectGallery
            label={t.project.gallery_label}
            items={project.gallery}
            title={project.title}
            kind="gallery"
            rows={galleryRows[slug]}
          />
        ) : null}

        <section className="relative pb-24 lg:pb-32">
          <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14">
            {mockup ? (
              <figure>
                <figcaption className="mb-5 font-display text-xl tracking-tight sm:mb-8 sm:text-2xl">
                  {ru ? mockup.ru : mockup.en}
                </figcaption>
                <div className="relative">
                  <PortfolioImage src={mockup.src}
                    alt={ru ? mockup.ru : mockup.en}
                    sizes="(max-width: 1600px) 100vw, 1488px"
                    className="block h-auto w-full rounded-sm" loading="lazy" />
                  <FullFrame src={mockup.src.src} width={mockup.src.width} height={mockup.src.height}
                    alt={ru ? mockup.ru : mockup.en} />
                </div>
              </figure>
            ) : (
              <>
                <p className="mb-6 font-mono text-[11px] uppercase tracking-[0.28em] text-[var(--foreground)]/50">
                  {ru ? 'Финальный кадр' : 'Final Frame'}
                </p>
                <div className="relative flex aspect-[21/9] items-end overflow-hidden rounded-sm border border-[var(--hairline)] bg-[var(--foreground)]/[0.015]">
                  {project.cover ? (
                    <>
                      <PortfolioImage
                        sizes="(max-width: 1600px) 100vw, 1500px"
                        src={project.cover}
                        alt={project.title}
                        className="absolute inset-0 h-full w-full object-cover"
                        loading="lazy"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--background)]/55 via-[var(--background)]/10 to-transparent"
                      />
                    </>
                  ) : (
                    <>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 opacity-40"
                        style={{
                          backgroundImage:
                            'linear-gradient(to right, rgba(245,243,238,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,243,238,0.06) 1px, transparent 1px)',
                          backgroundSize: '80px 80px',
                        }}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center justify-center font-display text-[clamp(8rem,22vw,22rem)] font-medium leading-none tracking-[-0.05em] text-[var(--accent)]/[0.10]"
                      >
                        +
                      </span>
                    </>
                  )}
                  <div className="relative z-10 flex w-full items-end justify-between p-8 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/70">
                    <span>
                      <span className="text-[var(--accent)]">+</span> {project.title}
                    </span>
                    <span>{project.year}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Collaborators */}
        <section className="border-t border-[var(--hairline)] py-24 lg:py-32">
          <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14">
            <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-24">
              <p className="font-mono text-[11px] uppercase tracking-[0.32em] text-[var(--foreground)]/60">
                ({t.project.collaborators_label})
              </p>
              <ul className="grid gap-4">
                {project.collaborators.map((c) => (
                  <li
                    key={c.role + c.name}
                    className="flex flex-col gap-1 border-b border-[var(--hairline)] pb-4 last:border-b-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8"
                  >
                    <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--foreground)]/60">
                      {c.role}
                    </span>
                    <span className="font-display text-[clamp(1.1rem,2vw,1.5rem)] tracking-[-0.015em] text-[var(--foreground)]">
                      {c.name}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <div className="mx-auto flex max-w-[1600px] flex-col gap-3 px-6 pb-16 sm:flex-row sm:px-10 lg:px-14">
          <a
            href={`https://t.me/${t.contact.info.telegram.replace(/^@/, "")}`}
            target="_blank" rel="noreferrer" data-cursor="hover"
            className="inline-flex min-h-14 items-center justify-center rounded-full border-2 border-[var(--accent)] bg-[var(--accent)]/[0.08] px-8 font-mono text-[12px] uppercase tracking-[0.22em] text-[var(--accent)] shadow-[0_0_24px_var(--accent-glow)] transition-all duration-300 hover:bg-[var(--accent)]/[0.18] hover:shadow-[0_0_40px_var(--accent-glow)]"
          >
            {t.contact.actions.telegram.title}
          </a>
          <Link
            href={`${prefix || "/"}#schedule`} data-cursor="hover"
            className="inline-flex min-h-14 items-center justify-center rounded-full border-2 border-white/30 px-8 font-mono text-[12px] uppercase tracking-[0.22em] text-white/85 transition-colors hover:border-white/60 hover:text-white"
          >
            {t.contact.actions.call.title}
          </Link>
          <a
            href="#project-top"
            className="inline-flex min-h-12 items-center justify-center gap-2 font-mono text-xs uppercase tracking-widest text-white/75 hover:text-[var(--accent)] sm:ml-auto"
          >
            {ru ? 'Наверх' : 'Back to top'} <span aria-hidden="true">↑</span>
          </a>
        </div>

        {/* Marquee divider */}
        <div className="border-y border-[var(--hairline)] py-5 font-mono text-[12px] uppercase tracking-[0.32em] text-[var(--foreground)]/55">
          <Marquee
            items={[
              t.project.next_project,
              next.title,
              `(${String(((index + 1) % projects.length) + 1).padStart(2, '0')}/${tot})`,
              t.brand.name,
            ]}
          />
        </div>

        {/* Next project */}
        <section className="py-24 lg:py-36">
          <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14">
            <Link
              href={`${prefix}/works/${next.id}`}
              className="group block border-t border-[var(--hairline)] pt-12 sm:pr-28"
              data-cursor="view"
              data-cursor-label={t.project.next_project}
            >
              <p className="mb-8 font-mono text-[11px] uppercase tracking-[0.32em] text-[var(--foreground)]/60">
                ({t.project.next_project})
              </p>
              <div className="flex flex-wrap items-baseline justify-between gap-6">
                <h2 className="font-display text-[clamp(2.6rem,9vw,8rem)] font-medium leading-[0.95] tracking-[-0.04em] text-[var(--foreground)]/85 transition-[transform,color] duration-500 group-hover:translate-x-2 group-hover:text-[var(--foreground)]">
                  {next.title}
                </h2>
                <span className="font-mono text-[clamp(1rem,1.6vw,1.4rem)] text-[var(--foreground)]/55">
                  {next.year} <span className="text-[var(--accent)]">↗</span>
                </span>
              </div>
            </Link>
          </div>
        </section>

        <Footer />
      </main>

    </>
  );
}
