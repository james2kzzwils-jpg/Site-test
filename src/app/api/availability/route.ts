import en from '@/i18n/en.json';
import { CalendarError, discoverEvent, fetchSlots } from '@/lib/calendly';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };

// Share one in-flight lookup per server process, including a short backoff
// after failure. Never reuse an expired successful result after an error.
let discovered: { uri: string; expires: number } | undefined;
async function lookup(token: string, event: string) {
  try {
    if (!event) {
      if (!discovered || discovered.expires <= Date.now()) {
        const uri = await discoverEvent(token, en.contact.info.calendly);
        discovered = { uri, expires: Date.now() + 3600_000 };
      }
      event = discovered.uri;
    }
    const slots = await fetchSlots(token, event, new Date());
    return { mode: 'live', slots, checkedAt: Date.now() };
  } catch (error) {
    // Only our own fixed messages and status codes, never headers or response bodies.
    console.error('[calendly]', error instanceof CalendarError ? error.message : 'Network, timeout or invalid response');
    return { mode: 'error' };
  }
}
let pending: ReturnType<typeof lookup> | undefined;
let expires = 0;

export async function GET() {
  const token = process.env.CALENDLY_TOKEN?.trim();
  const event = process.env.CALENDLY_EVENT_TYPE_URI?.trim();
  if (!token && !event) return Response.json({ mode: 'manual' }, { headers });
  if (!pending || Date.now() >= expires) {
    expires = Infinity;
    pending = lookup(token ?? '', event ?? '').then(result => {
      expires = Date.now() + (result.mode === 'live' ? 30_000 : 15_000);
      return result;
    });
  }
  const result = await pending;
  return Response.json(result, { headers, status: result.mode === 'error' ? 503 : 200 });
}
