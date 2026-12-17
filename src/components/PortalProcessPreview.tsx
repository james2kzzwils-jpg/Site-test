'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check, Lock, LockOpen, RotateCcw } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import PortfolioImage from './PortfolioImage';

type StageDecision = 'review' | 'approved' | 'changes_requested';

interface StageMeta {
  preview: string;
  artifact: string;
  studioNoteEn: string;
  studioNoteRu: string;
  clientHintEn: string;
  clientHintRu: string;
}

const STAGE_META: readonly StageMeta[] = [
  {
    preview: '/works/cosmos/cover.webp',
    artifact: '01_brief_schedule_nda.pdf',
    studioNoteEn: 'Scope, shot list, milestones & NDA terms locked in portal.',
    studioNoteRu: 'Бриф, список шотов, календарный план и NDA зафиксированы в портале.',
    clientHintEn: 'Confirm goals, target aspect ratios & launch date.',
    clientHintRu: 'Подтверждаете задачи, форматы площадок и дату релиза.',
  },
  {
    preview: '/works/hoodi-cloth/moodboard.jpg',
    artifact: '02_moodboard_references_v1.pdf',
    studioNoteEn: 'Uploaded 14 optical, fabric & lighting references for alignment.',
    studioNoteRu: 'Загружены референсы света, фактур и пластики движения.',
    clientHintEn: 'Lock the visual direction before any 3D simulation starts.',
    clientHintRu: 'Фиксируем визуальное направление до начала 3D-производства.',
  },
  {
    preview: '/works/cosmos/frame-07.webp',
    artifact: '03_animatic_blocking_v1.mp4',
    studioNoteEn: 'Camera trajectory & shot pacing assembled at 24fps.',
    studioNoteRu: 'Собраны движение камеры, длительность сцен и ритм монтажа.',
    clientHintEn: 'Review timing & framing directly in the round thread.',
    clientHintRu: 'Проверяете темп, ракурсы и оставляете комментарии по таймингу.',
  },
  {
    preview: '/works/parfume-simulation/04.webp',
    artifact: '04_lookdev_keyframes_v2.exr',
    studioNoteEn: 'Hero frame shaders, glass caustics & key lighting ready for review.',
    studioNoteRu: 'Готовы ключевые кадры с финальными материалами и светом.',
    clientHintEn: 'Inspect final surface look before full-sequence render.',
    clientHintRu: 'Утверждаете картинку на стоп-кадрах перед длинным рендером.',
  },
  {
    preview: '/works/hoodi-cloth/cover.webp',
    artifact: '05_master_16x9_9x16_files.zip',
    studioNoteEn: 'Color-graded masters, compositing passes & project archive uploaded.',
    studioNoteRu: 'Загружены мастер-ролики, версии под площадки и исходники.',
    clientHintEn: 'Download deliverables or keep NDA portfolio lock enabled.',
    clientHintRu: 'Скачиваете финальный пакет и управляете правами публикации (NDA).',
  },
];

const INITIAL_DECISIONS: StageDecision[] = [
  'approved',
  'approved',
  'approved',
  'review',
  'review',
];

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
            <span>
              <span className="accent-diamond">◆</span> portal.aepovcg.pro
            </span>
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
              href="/portal/login"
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
          className="grid grid-cols-2 border-b border-[var(--hairline)] sm:grid-cols-5"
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
                className={`relative flex items-start justify-between gap-2 border-b border-[var(--hairline)] px-4 py-4 text-left transition-colors duration-300 sm:border-b-0 sm:border-r sm:last:border-r-0 ${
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
                      active ? 'text-[var(--accent)]' : 'text-white/45'
                    }`}
                  >
                    {s.number}
                  </span>
                  <span className="mt-1 block truncate font-display text-sm font-medium tracking-tight sm:text-base">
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
          {/* Left: Stage Visual Preview */}
          <div className="flex flex-col gap-3">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-sm border border-[var(--hairline)] bg-[var(--background)]">
              <PortfolioImage
                src={meta.preview}
                alt={`${step.title} — ${t.about.approach_title}`}
                sizes="(max-width: 1024px) 100vw, 50vw"
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[var(--background)]/45 via-transparent to-[var(--background)]/75"
              />

              <div className="absolute left-3.5 top-3.5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/80">
                <span className="rounded-sm bg-black/75 px-2.5 py-1 backdrop-blur-sm">
                  <span className="text-[var(--accent)]">◆</span> {step.number} / 0
                  {steps.length}
                </span>
              </div>

              {ndaLocked && (
                <span className="absolute right-3.5 top-3.5 rounded-sm border border-[var(--accent)]/35 bg-black/75 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.22em] text-[var(--accent)] backdrop-blur-sm">
                  NDA LOCKED
                </span>
              )}

              <div className="absolute inset-x-3.5 bottom-3.5 flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.14em] text-white/80">
                <span className="truncate rounded-sm border border-[var(--hairline-strong)] bg-black/75 px-2.5 py-1 backdrop-blur-sm">
                  {meta.artifact}
                </span>
                <span className="shrink-0 rounded-sm bg-black/75 px-2.5 py-1 uppercase text-white/60">
                  {approvedCount}/{steps.length}{' '}
                  {ru ? 'готово' : 'done'}
                </span>
              </div>
            </div>

            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">
              <span className="text-[var(--accent)]">+</span>{' '}
              {ru ? meta.clientHintRu : meta.clientHintEn}
            </p>
          </div>

          {/* Right: Collaboration Details, Round Tracker & Interactive Actions */}
          <div className="flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-sm text-[var(--accent)]">
                    {step.number}
                  </span>
                  <h4 className="font-display text-2xl tracking-tight sm:text-3xl">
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

              <p className="mt-3 text-[15px] leading-relaxed text-white/70">
                {step.description}
              </p>

              {/* Deliverable Callout */}
              <div className="mt-5 border-l-2 border-[var(--accent)] pl-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">
                  {t.about.deliverable_label}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[var(--foreground)]">
                  {step.deliverable}
                </p>
              </div>

              {/* Revision Round Policy Bar */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-y border-[var(--hairline)] py-3 font-mono text-[10px] uppercase tracking-[0.18em]">
                <span className="text-white/50">
                  {ru ? 'Раунды правок' : 'Revision round'}
                </span>
                <span
                  className={
                    isFinal
                      ? 'text-white/65'
                      : roundConsumed
                      ? 'text-white/85'
                      : 'text-[var(--accent)]'
                  }
                >
                  {isFinal
                    ? ru
                      ? 'Финал · правки отдельно'
                      : 'Final · extra rounds billed'
                    : roundConsumed
                    ? ru
                      ? '1 / 1 бесплатный раунд использован'
                      : '1 / 1 free round used'
                    : ru
                    ? '1 бесплатный раунд включён'
                    : '1 free round included'}
                </span>
              </div>

              {/* Compact Thread Activity */}
              <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-white/60">
                <p className="flex gap-2">
                  <span className="font-mono text-[var(--accent)]">→</span>
                  <span>
                    <strong className="font-medium text-white/85">
                      {ru ? 'Андрей Эпов:' : 'Andrey Epov:'}
                    </strong>{' '}
                    {ru ? meta.studioNoteRu : meta.studioNoteEn}
                  </span>
                </p>
                {actionLog[activeIdx] && (
                  <p className="flex gap-2 text-[var(--foreground)]/90">
                    <span className="font-mono text-[var(--accent)]">◆</span>
                    <span>{actionLog[activeIdx]}</span>
                  </p>
                )}
              </div>
            </div>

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
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--hairline-strong)] px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--foreground)]/80 transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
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
                  className="ml-auto font-mono text-[10px] uppercase tracking-[0.2em] text-white/45 underline underline-offset-4 transition-colors hover:text-white"
                >
                  {ru ? 'Сбросить' : 'Reset'}
                </button>
              )}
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

      <p className="mt-7 max-w-3xl text-sm leading-relaxed text-white/65">
        <span aria-hidden="true" className="accent-diamond mr-2">◆</span> {t.about.rounds_note}
      </p>
    </div>
  );
}
