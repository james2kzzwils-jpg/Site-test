import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import en from '@/i18n/en.json';
import { CalendarError, discoverEvent, fetchEvening, fetchSlots, weeklyWindow } from '@/lib/calendly';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };

// Share one in-flight lookup per server process, including a short backoff
// after failure. Never reuse an expired successful result after an error.
let discovered: { uri: string; expires: number } | undefined;
// Keep the same choice for every visitor served by this PM2 process.
// Recheck the chosen time on refresh, including after a cancellation.
let choice: { week: number; start: string } | undefined;
// Keep only the timestamp locally, never the booking URL or credentials.
// With read-only storage the process still remembers its own selection.
const cache = join(process.cwd(), '.next', 'cache');
const choiceFile = join(cache, 'weekly-call.json');

async function weeklyChoice(current: number) {
  if (choice?.week === current) return choice.start;
  try {
    const saved = JSON.parse(await readFile(choiceFile, 'utf8'));
    if (saved.week === current && typeof saved.start === 'string') {
      choice = { week: current, start: saved.start };
      return choice.start;
    }
  } catch { /* First visit or ephemeral filesystem. */ }
  return undefined;
}

async function remember(current: number, start: string) {
  choice = { week: current, start };
  try {
    await mkdir(cache, { recursive: true });
    const tmp = choiceFile + '.' + process.pid;
    await writeFile(tmp, JSON.stringify({ week: current, start }));
    await rename(tmp, choiceFile);
  } catch {
    console.warn('[calendly] weekly selection cached in memory only');
  }
}

async function lookup(token: string, event: string, now: Date) {
  try {
    if (!event) {
      if (!discovered || discovered.expires <= Date.now()) {
        const uri = await discoverEvent(token, en.contact.info.calendly);
        discovered = { uri, expires: Date.now() + 3600_000 };
      }
      event = discovered.uri;
    }
    const current = weeklyWindow(now).from;
    const chosen = await weeklyChoice(current);
    const [slots, evening] = await Promise.all([
      fetchSlots(token, event, now),
      fetchEvening(token, event, now, chosen).catch(() => {
        console.warn('[calendly] evening lookup unavailable');
        return null;
      }),
    ]);
    if (evening && current === week) {
      if (!chosen) await remember(current, evening.start);
      slots.unshift(evening);
    }
    return { mode: 'live', slots, checkedAt: Date.now() };
  } catch (error) {
    // Only our own fixed messages and status codes, never headers or response bodies.
    console.error('[calendly]', error instanceof CalendarError ? error.message : 'Network, timeout or invalid response');
    return { mode: 'error' };
  }
}
let pending: ReturnType<typeof lookup> | undefined;
let expires = 0;
let week = 0;

export async function GET() {
  const token = process.env.CALENDLY_TOKEN?.trim();
  const event = process.env.CALENDLY_EVENT_TYPE_URI?.trim();
  if (!token && !event) return Response.json({ mode: 'manual' }, { headers });
  const now = new Date();
  const target = weeklyWindow(now).from;
  if (!pending || week !== target || Date.now() >= expires) {
    week = target;
    expires = Infinity;
    pending = lookup(token ?? '', event ?? '', now).then(result => {
      if (week === target) expires = Date.now() + (result.mode === 'live' ? 30_000 : 15_000);
      return result;
    });
  }
  const result = await pending;
  return Response.json(result, { headers, status: result.mode === 'error' ? 503 : 200 });
}
