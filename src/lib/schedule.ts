/**
 * Schedule configuration — edit this file to update availability.
 *
 * freeDays: array of weekday numbers (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
 * that are always free by default.
 *
 * busyDates: array of specific ISO date strings (YYYY-MM-DD) that override
 * a normally-free day as busy.
 *
 * extraFreeDates: array of specific ISO date strings that mark a normally-busy
 * day as free.
 */

export const schedule = {
  /** Weekdays that are always free (0=Sun, 1=Mon, ..., 6=Sat) */
  freeDays: [2, 3, 5] as number[], // Tuesday, Wednesday, Friday

  /** Specific dates that are busy even if they fall on a free day */
  busyDates: [] as string[], // e.g. ['2026-07-18']

  /** Specific dates that are free even if they fall on a busy day */
  extraFreeDates: [] as string[], // e.g. ['2026-07-22']

  /** How many months to show (current + next N) */
  monthsAhead: 2,
};

// Local calendar days, including today. Avoid 24-hour arithmetic across DST.
export function firstBookingDay(now: Date): string {
  return localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 14, 12));
}

export function isDateFree(date: Date): boolean {
  const dateStr = localDay(date);
  const day = date.getDay();

  // Explicit overrides take priority
  if (schedule.busyDates.includes(dateStr)) return false;
  if (schedule.extraFreeDates.includes(dateStr)) return true;

  // Default: free if it's a free weekday
  return schedule.freeDays.includes(day);
}

// Calendar cells represent local dates. UTC serialization can shift them by a day.
export function localDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function bookingUrl(base: string, date: Date, now = new Date()): string | null {
  if (localDay(date) < firstBookingDay(now) || !isDateFree(date)) return null;
  const url = new URL(base);
  url.searchParams.set('date', localDay(date));
  return url.href;
}
