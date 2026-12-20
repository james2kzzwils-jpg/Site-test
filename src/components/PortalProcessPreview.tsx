'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check, Lock, LockOpen, RotateCcw } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useMediaQuery } from './useMediaQuery';
import PortfolioImage from './PortfolioImage';
import hoodiSolid from '../../public/works/hoodi-cloth/solid.jpg';
import perfumeSolid from '../../public/works/parfume-simulation/solid.jpg';
import mood from '../../public/works/hoodi-cloth/moodboard.jpg';
import motion from '../../public/works/hoodi-cloth/ref-motion.jpg';
import light from '../../public/works/parfume-simulation/01.webp';
import space from '../../public/works/cosmos/frame-01.webp';
import animaticPoster from '../../public/posters/process/animatic-breakdown.webp';

type StageDecision = 'review' | 'approved' | 'changes_requested';

interface StageMeta {
  artifact: string;
  studioNoteEn: string;
  studioNoteRu: string;
  clientHintEn: string;
  clientHintRu: string;
}

// Drop-in media slots — replace with your own renders / breakdown / screenshots anytime:
// Stage 03 (Animatic breakdown video)
const ANIMATIC_BREAKDOWN_VIDEO = '/process/animatic-breakdown.mp4';

// Stage 04 (Lookdev Solid/Clay vs Final Render comparison pairs)
const LOOKDEV_PAIRS = [
  {
    id: 'hoodi',
    labelEn: 'Hoodi · Cloth',
    labelRu: 'Hoodi · Ткань',
    solidSrc: hoodiSolid,
    renderSrc: '/works/hoodi-cloth/cover.webp',
  },
  {
    id: 'perfume',
    labelEn: 'Perfume · Glass',
    labelRu: 'Perfume · Стекло',
    solidSrc: perfumeSolid,
    renderSrc: '/works/parfume-simulation/cover.webp',
  },
] as const;

// Stage 02 (Editorial Refboard tiles)
const REFBOARD_TILES = [
  { src: mood, tag: 'MOOD / CLOTH' },
  { src: motion, tag: 'MOTION / FLOW' },
  { src: light, tag: 'LIGHT / GLASS' },
  { src: space, tag: 'SCALE / SPACE' },
] as const;

// Stage 05 (Final Master delivery preview)
const FINAL_MASTER_PREVIEW = '/works/hoodi-cloth/cover.webp';

const STAGE_META: readonly StageMeta[] = [
  {
    artifact: '01_figma_miro_kickoff_brief.pdf',
    studioNoteEn:
      'Live call on a shared Figma / Miro board: we review your brief, product files & initial refs, then lock quote and schedule.',
    studioNoteRu:
      'Созвон на общей доске Figma / Miro: разбираем задачу, смотрим ваши рефы и вводные, фиксируем смету и график.',
    clientHintEn: 'Shared Figma / Miro kick-off board during our first call.',
    clientHintRu: 'Совместная доска в Figma или Miro прямо на первом созвоне.',
  },
  {
    artifact: '02_moodboard_references_v1.pdf',
    studioNoteEn:
      'I separately curate the visual direction for your project: lighting, material textures, palette & motion cues.',
    studioNoteRu:
      'Отдельно отбираю визуальную стилистику под проект: свет, фактуры материалов, палитру и пластику движения.',
    clientHintEn: 'Lock the visual direction with real references before 3D.',
    clientHintRu: 'Утверждаем визуальный ориентир по живым рефам до старта 3D.',
  },
  {
    artifact: '03_animatic_breakdown_v1.mp4',
    studioNoteEn:
      'Check how the camera moves and where the product comes into focus.',
    studioNoteRu:
      'Посмотрите, как движется камера и в какой момент продукт оказывается в центре кадра.',
    clientHintEn: 'Review the timing and framing before we add materials.',
    clientHintRu: 'Согласуем ритм и композицию до настройки материалов.',
  },
  {
    artifact: '04_lookdev_solid_vs_render_v2.exr',
    studioNoteEn:
      'Drag the divider left/right to compare Solid clay pass vs final shaded render.',
    studioNoteRu:
      'Потяните ползунок влево/вправо: сравнение Solid-режима и финального света с материалами.',
    clientHintEn: 'Drag left or right: Solid / no-materials pass vs final render.',
    clientHintRu: 'Тяните ползунок: Solid без материалов ↔ свет и шейдеры.',
  },
  {
    artifact: '05_master_16x9_9x16_files.zip',
    studioNoteEn:
      'Color-graded masters, compositing passes & documented project files delivered.',
    studioNoteRu:
      'Загружены мастер-ролики, версии под площадки и документированные исходники.',
    clientHintEn: 'Download final deliverables or keep NDA portfolio lock enabled.',
    clientHintRu: 'Скачиваете финальный пакет и управляете NDA-блокировкой.',
  },
];

const INITIAL_DECISIONS: StageDecision[] = [
  'approved',
  'approved',
  'approved',
  'review',
  'review',
];

function StageVisual({
  activeIdx,
  ndaLocked,
  approvedCount,
  totalSteps,
  artifact,
  stepNumber,
  ru,
}: {
  activeIdx: number;
  ndaLocked: boolean;
  approvedCount: number;
  totalSteps: number;
  artifact: string;
  stepNumber: string;
  ru: boolean;
}) {
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)', false);
  const [lookdevIdx, setLookdevIdx] = useState(0);
  const [splitPct, setSplitPct] = useState(52);
  const activePair = LOOKDEV_PAIRS[lookdevIdx] ?? LOOKDEV_PAIRS[0];

  const updateSplitFromClientX = (el: HTMLDivElement, clientX: number) => {
    const rect = el.getBoundingClientRect();
    if (!rect.width) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.min(94, Math.max(6, pct)));
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-sm border border-[var(--hairline)] bg-[var(--background)]">
        {/* Stage 01: Live Figma / Miro Kick-off Board */}
        {activeIdx === 0 && (
          // Drop-in slot: replace with your own Figma/Miro board screenshot if desired
          <div
            className="relative flex h-full w-full flex-col justify-between p-4 sm:p-5"
            style={{
              backgroundImage:
                'radial-gradient(rgba(245, 243, 238, 0.14) 1px, transparent 1px)',
              backgroundSize: '18px 18px',
            }}
        >
          {/* Board Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-2.5">
            <span className="font-mono text-[9px] uppercase tracking-[0.22em] text-[var(--foreground)]/75">
              FIGMA / MIRO ·{' '}
              {ru ? 'СОВМЕСТНЫЙ БРИФ' : 'LIVE KICK-OFF BOARD'}
            </span>
            <div className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em]">
              <span className="rounded-full border border-[var(--accent)]/45 bg-[var(--accent)]/10 px-2 py-0.5 text-[var(--accent)]">
                ● {ru ? 'Андрей' : 'Andrey'}
              </span>
              <span className="rounded-full border border-[var(--hairline-strong)] bg-[var(--background)]/80 px-2 py-0.5 text-white/75">
                ● {ru ? 'Клиент' : 'Client'}
              </span>
            </div>
          </div>

          {/* 3 Board Cards */}
          <div className="my-auto grid grid-cols-3 gap-2.5 py-2 sm:gap-3">
            <div className="rounded-sm border border-[var(--hairline-strong)] bg-[#0b0b0a]/95 p-2.5 sm:p-3">
              <span className="block font-mono text-[8px] uppercase tracking-[0.2em] text-[var(--accent)]">
                01 / {ru ? 'ЦЕЛЬ' : 'GOAL'}
              </span>
              <p className="mt-1.5 text-[11px] leading-snug text-white/85 sm:text-xs">
                {ru
                  ? 'Запуск продукта · 15с + версии 9:16'
                  : 'Product launch · 15s + 9:16 cuts'}
              </p>
            </div>

            <div className="rounded-sm border border-[var(--hairline-strong)] bg-[#0b0b0a]/95 p-2.5 sm:p-3">
              <span className="block font-mono text-[8px] uppercase tracking-[0.2em] text-[var(--accent)]">
                02 / {ru ? 'ВВОДНЫЕ' : 'INPUTS'}
              </span>
              <ul className="mt-1.5 space-y-1 text-[10px] leading-tight text-white/80 sm:text-[11px]">
                <li className="flex items-center gap-1.5">
                  <span className="text-[var(--accent)]">·</span>
                  {ru ? 'CAD / фото продукта' : 'Product CAD / photos'}
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-[var(--accent)]">·</span>
                  {ru ? 'Брендбук и площадки' : 'Brand book & formats'}
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-[var(--accent)]">·</span>
                  {ru ? 'Рефы от заказчика' : "Client's initial refs"}
                </li>
              </ul>
            </div>

            <div className="rounded-sm border border-[var(--accent)]/40 bg-[#0b0b0a]/95 p-2.5 sm:p-3">
              <span className="block font-mono text-[8px] uppercase tracking-[0.2em] text-[var(--accent)]">
                03 / {ru ? 'ИТОГ' : 'OUTPUT'}
              </span>
              <p className="mt-1.5 text-[11px] leading-snug text-white/85 sm:text-xs">
                {ru
                  ? 'Шот-лист, смета и даты'
                  : 'Shot list, quote & schedule'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Stage 02: 4-Tile Visual Refboard Collage */}
      {activeIdx === 1 && (
        <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-1 bg-[var(--background)] p-1">
          {REFBOARD_TILES.map((tile) => (
            <div
              key={tile.tag}
              className="relative overflow-hidden rounded-[2px] border border-[var(--hairline)]"
            >
              <PortfolioImage
                src={tile.src}
                alt={tile.tag}
                sizes="(max-width: 1024px) 50vw, 25vw"
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent"
              />
              <span className="absolute left-2 top-2 rounded-sm bg-black/75 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.18em] text-white/80">
                {tile.tag}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Stage 03: Animatic Breakdown Video Slot */}
      {activeIdx === 2 && (
        <div className="relative h-full w-full bg-black">
          {reduceMotion ? (
            <PortfolioImage
              src={animaticPoster}
              alt="Animatic breakdown poster"
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="h-full w-full object-cover"
            />
          ) : (
            <video
              key={ANIMATIC_BREAKDOWN_VIDEO}
              src={ANIMATIC_BREAKDOWN_VIDEO}
              poster={animaticPoster.src}
              autoPlay
              loop
              muted
              playsInline
              className="h-full w-full object-cover"
            />
          )}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/80"
          />
          <div className="pointer-events-none absolute right-3.5 top-3.5 flex flex-wrap gap-1.5 font-mono text-[8px] uppercase tracking-[0.18em]">
            <span className="rounded-sm bg-black/75 px-2 py-1 text-[var(--accent)]">
              01 BLOCKING
            </span>
            <span className="rounded-sm bg-black/75 px-2 py-1 text-white/75">
              02 CAMERA
            </span>
            <span className="hidden rounded-sm bg-black/75 px-2 py-1 text-white/75 sm:inline">
              03 TIMING
            </span>
          </div>
        </div>
      )}

      {/* Stage 04: Interactive Solid / Clay ↔ Final Render Drag Slider */}
      {activeIdx === 3 && (
        <div
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            updateSplitFromClientX(e.currentTarget, e.clientX);
          }}
          onPointerMove={(e) => {
            if ((e.buttons & 1) === 1 || e.pointerType === 'touch') {
              updateSplitFromClientX(e.currentTarget, e.clientX);
            }
          }}
          className="relative h-full w-full cursor-ew-resize touch-none select-none bg-black"
        >
          {/* Right layer: Final Shaded Render */}
          <PortfolioImage
            src={activePair.renderSrc}
            alt={ru ? 'Финальный рендер' : 'Final render'}
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />

          {/* Left layer: Solid / Clay (no materials) pass */}
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
          >
            <PortfolioImage
              src={activePair.solidSrc}
              alt={ru ? 'Solid без материалов' : 'Solid clay pass'}
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="h-full w-full object-cover object-center"
            />
          </div>

          {/* Accent vertical divider + handle */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-px bg-[var(--accent)] shadow-[0_0_14px_var(--accent-glow)]"
            style={{ left: `${splitPct}%` }}
          >
            <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--accent)] bg-[#050505]/95 font-mono text-[11px] text-[var(--accent)] shadow-[0_0_20px_var(--accent-glow)]">
              ↔
            </div>
          </div>

          {/* Mode labels */}
          <span className="pointer-events-none absolute left-3 top-3 rounded-sm bg-black/80 px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.18em] text-white/80">
            SOLID
          </span>
          <span className="pointer-events-none absolute right-3 top-3 rounded-sm bg-black/80 px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.18em] text-[var(--accent)]">
            RENDER
          </span>
        </div>
      )}

      {/* Stage 05: Final Master Delivery */}
      {activeIdx === 4 && (
        <>
          <PortfolioImage
            src={FINAL_MASTER_PREVIEW}
            alt={ru ? 'Финальный мастер' : 'Final delivery master'}
            sizes="(max-width: 1024px) 100vw, 50vw"
            loading="lazy"
            className="h-full w-full object-cover"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[var(--background)]/45 via-transparent to-[var(--background)]/80"
          />
          <span className="pointer-events-none absolute right-3.5 top-3 rounded-sm border border-[var(--hairline-strong)] bg-black/75 px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.18em] text-white/80">
            16:9 · 9:16 · EXR / PRORES
          </span>
        </>
      )}
      </div>

      {/* Stage 04 Controls Below Frame */}
      {activeIdx === 3 && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-sm border border-[var(--hairline)] bg-[var(--background)]/75 px-3 py-2">
          <div className="flex items-center gap-1 rounded-full border border-[var(--hairline-strong)] bg-black/75 p-0.5">
            {LOOKDEV_PAIRS.map((pair, idx) => (
              <button
                key={pair.id}
                type="button"
                data-cursor="hover"
                onClick={() => setLookdevIdx(idx)}
                className={`rounded-full px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] transition-colors ${
                  idx === lookdevIdx
                    ? 'bg-[var(--accent)] text-black font-medium'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                {ru ? pair.labelRu : pair.labelEn}
              </button>
            ))}
          </div>

          <input
            type="range"
            min={6}
            max={94}
            value={Math.round(splitPct)}
            aria-valuemin={6}
            aria-valuemax={94}
            aria-valuenow={Math.round(splitPct)}
            onChange={(e) => setSplitPct(Number(e.target.value))}
            aria-label={ru ? 'Сравнить Solid и рендер' : 'Compare Solid and Render'}
            className="h-1 w-28 accent-[var(--accent)] sm:w-36"
          />
        </div>
      )}

      {/* Stage Metadata Bar Below Frame */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[var(--hairline)] bg-[var(--background)]/60 px-3 py-2 font-mono text-[10px] tracking-[0.14em] text-white/75">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 uppercase tracking-[0.2em] text-[var(--foreground)]/85">
            <span className="text-[var(--accent)]">{stepNumber}</span> / 0{totalSteps}
          </span>
          <span aria-hidden="true" className="text-white/25">·</span>
          <span className="truncate text-white/75">{artifact}</span>
        </div>

        <div className="flex shrink-0 items-center gap-2 uppercase tracking-[0.16em]">
          {ndaLocked && activeIdx !== 0 && (
            <span className="rounded-sm border border-[var(--accent)]/35 bg-[var(--accent)]/[0.08] px-2 py-0.5 text-[9px] text-[var(--accent)]">
              NDA LOCKED
            </span>
          )}
          <span className="text-white/55">
            {approvedCount}/{totalSteps} {ru ? 'готово' : 'done'}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function PortalProcessPreview() {
  const { t, locale } = useLanguage();
  const ru = locale === 'ru';
  const steps = t.about.approach_steps;

  const [activeIdx, setActiveIdx] = useState(3);
  const [ndaLocked, setNdaLocked] = useState(true);
  const [decisions, setDecisions] = useState<StageDecision[]>(INITIAL_DECISIONS);
  const [freeRoundUsed, setFreeRoundUsed] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [actionLog, setActionLog] = useState<Record<number, string>>({});

  const step = steps[activeIdx] ?? steps[0];
  const meta = STAGE_META[activeIdx] ?? STAGE_META[0];
  const decision = decisions[activeIdx] ?? 'review';
  const isFinal = activeIdx === steps.length - 1;
  const roundConsumed = freeRoundUsed[activeIdx] ?? false;

  const hasCustomState =
    ndaLocked !== true ||
    decisions.some((d, i) => d !== INITIAL_DECISIONS[i]) ||
    freeRoundUsed.some(Boolean) ||
    Object.keys(actionLog).length > 0;

  const approveCurrentStage = () => {
    setDecisions((prev) => prev.map((d, i) => (i === activeIdx ? 'approved' : d)));
    setActionLog((prev) => ({
      ...prev,
      [activeIdx]: ru
        ? `Вы утвердили этап «${step.title}» — статус обновлён в портале.`
        : `You approved "${step.title}" — milestone status updated.`,
    }));
  };

  const requestStageRevision = () => {
    setDecisions((prev) =>
      prev.map((d, i) => (i === activeIdx ? 'changes_requested' : d))
    );
    setFreeRoundUsed((prev) => prev.map((u, i) => (i === activeIdx ? true : u)));
    setActionLog((prev) => ({
      ...prev,
      [activeIdx]: ru
        ? `Запрошен раунд правок на этапе «${step.title}» — уведомление отправлено Андрею.`
        : `Revision round requested for "${step.title}" — Andrey notified.`,
    }));
  };

  const resetSandbox = () => {
    setDecisions(INITIAL_DECISIONS);
    setFreeRoundUsed([false, false, false, false, false]);
    setActionLog({});
    setNdaLocked(true);
    setActiveIdx(3);
  };

  const approvedCount = decisions.filter((d) => d === 'approved').length;

  return (
    <div>
      {/* Interactive Client Portal Workflow Frame — styled strictly in site tokens */}
      <div className="overflow-hidden rounded-sm border border-[var(--hairline-strong)] bg-[var(--foreground)]/[0.02]">
        {/* Top Portal Chrome Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] bg-[var(--background)]/70 px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/60">
            <span>portal.aepovcg.pro</span>
            <span className="hidden text-white/25 sm:inline">/</span>
            <span className="hidden text-white/50 sm:inline">
              {ru ? 'интерактивный пример совместной работы' : 'interactive workflow preview'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setNdaLocked((v) => !v)}
              data-cursor="hover"
              aria-pressed={ndaLocked}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors duration-300 ${
                ndaLocked
                  ? 'border-[var(--accent)]/50 bg-[var(--accent)]/[0.08] text-[var(--accent)]'
                  : 'border-[var(--hairline-strong)] text-white/60 hover:text-white'
              }`}
            >
              {ndaLocked ? <Lock size={11} /> : <LockOpen size={11} />}
              {ndaLocked
                ? ru
                  ? 'NDA: закрыто от публикации'
                  : 'NDA: portfolio locked'
                : ru
                ? 'NDA: выкл'
                : 'NDA: off'}
            </button>

            <Link
              href="/portal/login" prefetch={false}
              data-cursor="hover"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--foreground)]/80 transition-colors duration-300 hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {ru ? 'Войти в портал' : 'Client Portal'}
              <ArrowUpRight size={12} className="text-[var(--accent)]" />
            </Link>
          </div>
        </div>

        {/* 5-Stage Interactive Stepper */}
        <div
          role="tablist"
          aria-label={t.about.approach_title}
          className="flex overflow-x-auto border-b border-[var(--hairline)] pr-6 [mask-image:linear-gradient(to_right,black_90%,transparent)] sm:grid sm:grid-cols-5 sm:pr-0 sm:[mask-image:none]"
        >
          {steps.map((s, idx) => {
            const active = idx === activeIdx;
            const st = decisions[idx];
            return (
              <button
                key={s.number}
                type="button"
                role="tab"
                aria-selected={active}
                data-cursor="hover"
                onClick={() => setActiveIdx(idx)}
                className={`relative flex min-w-[148px] shrink-0 items-start justify-between gap-2 border-r border-[var(--hairline)] px-4 py-4 text-left transition-colors duration-300 last:border-r-0 sm:min-w-0 sm:px-3.5 ${
                  active
                    ? 'bg-[var(--accent)]/[0.06] text-[var(--foreground)]'
                    : 'text-white/55 hover:bg-[var(--foreground)]/[0.025] hover:text-white/85'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[2px] bg-[var(--accent)] shadow-[0_0_12px_var(--accent-glow)]"
                  />
                )}
                <div className="min-w-0">
                  <span
                    className={`block font-mono text-[10px] tracking-[0.2em] ${
                      active ? 'text-[var(--accent)]' : 'text-white/60'
                    }`}
                  >
                    {s.number}
                  </span>
                  <span className="mt-1 block whitespace-nowrap font-display text-sm font-medium leading-tight tracking-tight sm:whitespace-normal sm:text-base">
                    {s.title}
                  </span>
                </div>

                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] ${
                    st === 'approved'
                      ? 'border-[var(--accent)]/60 bg-[var(--accent)]/15 text-[var(--accent)]'
                      : st === 'changes_requested'
                      ? 'border-white/40 text-white/80'
                      : active
                      ? 'border-[var(--accent)] text-[var(--accent)]'
                      : 'border-[var(--hairline-strong)] text-white/30'
                  }`}
                >
                  {st === 'approved' ? (
                    <Check size={11} />
                  ) : st === 'changes_requested' ? (
                    '↻'
                  ) : (
                    '•'
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Stage Workspace Split */}
        <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[1.08fr_1fr] lg:gap-10">
          {/* Left: Custom Stage Visual (Figma/Miro, Refboard, Breakdown Video, Solid/Render Slider, Master) */}
          <div className="flex flex-col gap-3">
            <StageVisual
              activeIdx={activeIdx}
              ndaLocked={ndaLocked}
              approvedCount={approvedCount}
              totalSteps={steps.length}
              artifact={meta.artifact}
              stepNumber={step.number}
              ru={ru}
            />

            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/55">
              {ru ? meta.clientHintRu : meta.clientHintEn}
            </p>
          </div>

          {/* Right: Collaboration Details, Interactive Actions & Stage Revisions Below */}
          <div className="flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-sm text-[var(--accent)]">
                    {step.number}
                  </span>
                  <h4 className="font-display text-2xl font-semibold tracking-tight text-[var(--foreground)] sm:text-3xl">
                    {step.title}
                  </h4>
                </div>

                <span
                  className={`rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] ${
                    decision === 'approved'
                      ? 'border-[var(--accent)]/50 bg-[var(--accent)]/[0.08] text-[var(--accent)]'
                      : decision === 'changes_requested'
                      ? 'border-white/35 bg-white/[0.05] text-white/90'
                      : 'border-[var(--hairline-strong)] text-white/65'
                  }`}
                >
                  {decision === 'approved'
                    ? ru
                      ? 'Утверждено'
                      : 'Approved'
                    : decision === 'changes_requested'
                    ? ru
                      ? 'На правках'
                      : 'Changes requested'
                    : ru
                    ? 'На проверке'
                    : 'In review'}
                </span>
              </div>

              <p className="mt-3 text-[15px] font-light leading-relaxed text-[var(--foreground)]/72">
                {step.description}
              </p>

              {/* Deliverable Callout */}
              <div className="mt-5 border-l-2 border-[var(--accent)] pl-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">
                  {t.about.deliverable_label}
                </p>
                <p className="mt-1.5 text-[15px] font-medium italic leading-relaxed text-[var(--foreground)]">
                  {step.deliverable}
                </p>
              </div>

              {/* Compact Thread Activity */}
              <div className="mt-5 space-y-2.5 text-xs leading-relaxed text-white/65">
                <p className="flex gap-2">
                  <span className="font-mono text-white/60">→</span>
                  <span>
                    <strong className="font-medium text-white/90">
                      {ru ? 'Андрей Эпов:' : 'Andrey Epov:'}
                    </strong>{' '}
                    {ru ? meta.studioNoteRu : meta.studioNoteEn}
                  </span>
                </p>
                {actionLog[activeIdx] && (
                  <p className="flex gap-2 text-[var(--foreground)]/90">
                    <span className="font-mono text-[var(--accent)]">✓</span>
                    <span>{actionLog[activeIdx]}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-4">
              {/* Interactive Controls */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {decision === 'approved' && !isFinal ? (
                  <button
                    type="button"
                    data-cursor="hover"
                    onClick={() => setActiveIdx((i) => Math.min(steps.length - 1, i + 1))}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-black transition-colors hover:bg-white"
                  >
                    {ru ? 'Следующий этап →' : 'Next stage →'}
                  </button>
                ) : (
                  <button
                    type="button"
                    data-cursor="hover"
                    onClick={approveCurrentStage}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-black transition-colors hover:bg-white"
                  >
                    <Check size={14} />
                    {ru ? 'Утвердить этап' : 'Approve stage'}
                  </button>
                )}

                {!isFinal && (
                  <button
                    type="button"
                    data-cursor="hover"
                    onClick={requestStageRevision}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--hairline-strong)] px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--foreground)]/80 transition-colors hover:border-white/50 hover:text-white"
                  >
                    <RotateCcw size={13} />
                    {ru ? 'Запросить правку' : 'Request changes'}
                  </button>
                )}

                {hasCustomState && (
                  <button
                    type="button"
                    data-cursor="hover"
                    onClick={resetSandbox}
                    className="ml-auto font-mono text-[10px] uppercase tracking-[0.2em] text-white/60 underline underline-offset-4 transition-colors hover:text-white"
                  >
                    {ru ? 'Сбросить' : 'Reset'}
                  </button>
                )}
              </div>

              {/* Stage Revisions Footer (Bottom of Right Column) */}
              <div className="mt-2 border-t border-[var(--hairline)] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--foreground)]/80">
                    {ru ? 'Правки на этапе' : 'Stage revisions'}
                  </span>

                  {isFinal ? (
                    <span className="rounded-full border border-white/20 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/75">
                      {ru ? 'Финал · отдельно' : 'Final · scoped separately'}
                    </span>
                  ) : roundConsumed ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/90">
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-white/90" />
                      1 / 1 {ru ? 'раунд использован' : 'round used'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/90">
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-white/80" />
                      {ru ? '1 раунд включён' : '1 round included'}
                    </span>
                  )}
                </div>

                <p className="mt-1.5 text-[12px] font-light leading-snug text-[var(--foreground)]/55">
                  {isFinal
                    ? ru
                      ? 'Правки сверх утверждённых этапов согласуются отдельно.'
                      : 'Changes outside approved stages are scoped separately.'
                    : roundConsumed
                    ? ru
                      ? 'Включённый раунд правок на этом этапе зафиксирован; дополнительные — по согласованию.'
                      : 'Included revision round logged for this stage; extra rounds scoped separately.'
                    : ru
                    ? 'Включён в стоимость этапа. Дополнительные итерации — по согласованию.'
                    : 'Included in the stage fee. Additional rounds are scoped separately.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Screen-reader & crawler accessible full 5-step sequence */}
      <ol className="sr-only">
        {steps.map((s) => (
          <li key={s.number}>
            {s.number} {s.title}: {s.description} — {t.about.deliverable_label}: {s.deliverable}
          </li>
        ))}
      </ol>
    </div>
  );
}
