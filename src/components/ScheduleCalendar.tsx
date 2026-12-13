'use client';

import CallRequest from './CallRequest';
import { track } from '@/lib/conversions';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { schedule, firstBookingDay, isDateFree, localDay, bookingUrl } from '@/lib/schedule';

import type { Slot } from '@/lib/calendly';

function followSlot(event: React.MouseEvent<HTMLAnchorElement>, slot: Slot) {
  const now = new Date();
  const start = new Date(slot.start);
  if (start <= now || (!slot.evening && localDay(start) < firstBookingDay(now))) {
    event.preventDefault();
    return;
  }
  track('calendly_click');
}

type Availability = { mode: 'loading' | 'manual' | 'error' } | { mode: 'live'; slots: Slot[] };

function useAvailability() {
  const section = useRef<HTMLElement>(null);
  const [state, setState] = useState<Availability>({ mode: 'loading' });

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    let near = false;
    let running = false;
    let manual = false;
    const controller = new AbortController();
    const refresh = async () => {
      if (running || manual || !near || document.hidden) return;
      running = true;
      try {
        const response = await fetch('/api/availability', {
          cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]),
        });
        if (!response.ok) throw new Error();
        const data = await response.json();
        manual = data.mode === 'manual';
        if (!manual && (data.mode !== 'live' || !Array.isArray(data.slots))) throw new Error();
        setState(data);
      } catch {
        if (!controller.signal.aborted) setState({ mode: 'error' });
      } finally {
        running = false;
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      refresh();
    }, { rootMargin: '900px 0px' });
    observer.observe(el);
    const timer = setInterval(refresh, 30_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      observer.disconnect();
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return { section, state };
}

const DAY_NAMES_EN = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const DAY_NAMES_RU = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const MONTH_NAMES_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_NAMES_RU = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

function getMonthDays(year: number, month: number): Date[] {
  const days: Date[] = [];
  const d = new Date(year, month, 1);
  while (d.getMonth() === month) {
    days.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return days;
}

function subscribeDay(refresh: () => void) {
  const timer = window.setInterval(refresh, 30_000);
  document.addEventListener('visibilitychange', refresh);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', refresh);
  };
}

function MonthGrid({ year, month, isRu, dayKey, manual, slots, live }: {
  live: boolean;
  manual: boolean; slots: Map<string, Slot[]>;
  year: number; month: number; isRu: boolean; dayKey: string;
}) {
  const { t, locale } = useLanguage();
  const [selected, select] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const times = slots.get(selected);
  const format = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
  useEffect(() => {
    if (selected) panel.current?.scrollIntoView({ block: 'nearest' });
  }, [selected]);
  const earliest = firstBookingDay(new Date(dayKey + 'T12:00:00'));
  const days = useMemo(() => getMonthDays(year, month), [year, month]);
  const dayNames = isRu ? DAY_NAMES_RU : DAY_NAMES_EN;
  const monthNames = isRu ? MONTH_NAMES_RU : MONTH_NAMES_EN;
  const fullDate = new Intl.DateTimeFormat(locale, { dateStyle: 'full' });
  const startDow = days[0].getDay(); // 0=Sun

  const blanks = Array.from({ length: startDow }, (_, i) => i);

  return (
    <div className="flex flex-col">
      {/* Month header */}
      <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--foreground)]/60">
        {monthNames[month]} {year}
      </p>

      {/* Day headers */}
      <div className="mb-2 grid grid-cols-7 gap-1">
        {dayNames.map((d) => (
          <span
            key={d}
            className="text-center font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--foreground)]/65"
          >
            {d}
          </span>
        ))}
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7 gap-1">
        {blanks.map((i) => (
          <span key={`blank-${i}`} />
        ))}
        {days.map((date) => {
          const key = localDay(date);
          const past = key < dayKey;
          const free = manual ? key >= earliest && isDateFree(date) : slots.has(key);
          const today = key === dayKey;

          return (
            <button
              key={key}
              data-date={key}
              type="button"
              aria-label={fullDate.format(date)}
              aria-pressed={!manual && free ? selected === key : undefined}
              aria-current={today ? 'date' : undefined}
              disabled={past || !free}
              onClick={() => {
                if (!manual) {
                  select(selected === key ? '' : key);
                  return;
                }
                const url = bookingUrl(t.contact.info.calendly, date);
                if (url) {
                  window.open(url, '_blank', 'noopener,noreferrer');
                  track('calendly_click');
                }
              }}
              className={`relative flex h-9 aria-pressed:ring-2 aria-pressed:ring-[var(--accent)] w-full items-center justify-center rounded-sm font-mono text-[11px] transition-all duration-200 ${
                past
                  ? 'cursor-default text-[var(--foreground)]/15'
                  : free && manual
                  ? 'cursor-pointer border border-white/25 text-white/85 hover:bg-white/10'
                  : free
                  ? 'cursor-pointer border border-[var(--accent)]/30 bg-[var(--accent)]/[0.08] text-[var(--accent)] shadow-[0_0_8px_var(--accent-glow)] hover:bg-[var(--accent)]/[0.18] hover:shadow-[0_0_16px_var(--accent-glow)]'
                  : 'cursor-default text-[var(--foreground)]/35'
              } ${today ? 'ring-1 ring-[var(--foreground)]/30' : ''}`}
              data-cursor={free ? 'hover' : undefined}
            >
              {date.getDate()}
              {free && !manual && (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                />
              )}
            </button>
          );
        })}
      </div>
      {selected && live && (
        <div ref={panel} className="mt-5 scroll-mb-24" aria-live="polite">
          <p className="mb-3 text-sm text-white/75">
            {new Date(selected + 'T12:00:00').toLocaleDateString(locale, { dateStyle: 'long' })}
            {!times && ' · ' + t.schedule.gone}
          </p>
          <div className="flex flex-wrap gap-2">
            {times?.map(slot => (
              <a key={slot.start} href={slot.url} target="_blank" rel="noopener noreferrer"
                onClick={event => followSlot(event, slot)}
                className="rounded-full border border-[var(--accent)]/50 px-4 py-3 text-sm text-[var(--accent)] hover:bg-white/10">
                {format.format(new Date(slot.start))} ↗︎
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ScheduleCalendar() {
  const { t, locale } = useLanguage();
  const isRu = locale === 'ru';

  // A static build cannot know the visitor's current month or time zone.
  const dayKey = useSyncExternalStore(subscribeDay, () => localDay(new Date()), () => '');
  const months = useMemo(() => {
    if (!dayKey) return [];
    const now = new Date(dayKey + 'T12:00:00');
    const result: { year: number; month: number }[] = [];
    for (let i = 0; i <= schedule.monthsAhead; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      result.push({ year: d.getFullYear(), month: d.getMonth() });
    }
    return result;
  }, [dayKey]);

  const { section, state } = useAvailability();
  const scheduleT = t.schedule;
  const slots = useMemo(() => {
    const days = new Map<string, Slot[]>();
    if (!dayKey || state.mode !== 'live') return days;
    const earliest = firstBookingDay(new Date(dayKey + 'T12:00:00'));
    const lastMonth = months[months.length - 1];
    const lastDay = localDay(new Date(lastMonth.year, lastMonth.month + 1, 0, 12));
    for (const slot of state.slots) {
      const key = localDay(new Date(slot.start));
      if ((!slot.evening && key < earliest) || key < dayKey || key > lastDay || schedule.busyDates.includes(key)) continue;
      const list = days.get(key) ?? [];
      list.push(slot);
      days.set(key, list);
    }
    return days;
  }, [dayKey, months, state]);
  const evening = Array.from(slots.values()).flat().find(slot => slot.evening);
  const manual = state.mode === 'manual';
  const live = state.mode === 'live';

  return (
    <section ref={section} id="schedule" tabIndex={-1} className="scroll-mt-12 py-14 sm:py-24 lg:py-36">
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14">
        <h2 className="mb-4 font-display text-[clamp(2rem,5vw,4rem)] font-medium leading-[1] tracking-[-0.035em] text-[var(--foreground)]">
          {scheduleT.title}
        </h2>
        <p className="mb-12 max-w-xl text-[15px] leading-[1.7] text-[var(--foreground)]/65">
          <span role="status">
            {manual ? scheduleT.subtitle : live ? (slots.size ? scheduleT.live : scheduleT.empty) : state.mode === 'loading' ? scheduleT.loading : scheduleT.error}
          </span>
          {evening ? (
            <a href={evening.url} target="_blank" rel="noopener noreferrer"
              onClick={event => followSlot(event, evening)}
              className="mt-5 block w-fit rounded-xl border border-[var(--accent)]/40 px-5 py-3 text-[var(--accent)] hover:bg-white/10">
              {scheduleT.early} · <time dateTime={evening.start}>
                {new Date(evening.start).toLocaleString(locale, {
                  weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
                })}
              </time> ↗︎
            </a>
          ) : state.mode !== 'loading' && (
            <span className="mt-1 block"><CallRequest evening /></span>
          )}
        </p>

        {state.mode !== 'error' && <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {!dayKey && <div className="h-72 sm:col-span-2 lg:col-span-3" aria-hidden="true" />}
          {months.map(({ year, month }) => (
            <MonthGrid key={`${year}-${month}`} year={year} month={month} isRu={isRu} dayKey={dayKey} manual={manual} slots={slots} live={live} />
          ))}
        </div>}

        {(manual || live) && <div className="mt-8 flex flex-wrap items-center gap-6 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/65">
          <span className="flex items-center gap-2">
            <span className={manual ? 'h-3 w-3 rounded-sm border border-white/25' : 'h-3 w-3 rounded-sm bg-[var(--accent)]'} />
            {manual ? scheduleT.legend_free : scheduleT.available}
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-[var(--foreground)]/[0.06]" />
            {scheduleT?.legend_busy || 'Busy'}
          </span>
        </div>}
      </div>
    </section>
  );
}
