import { fetchSlots } from '@/lib/calendly';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };

// Share one in-flight lookup per server process, including a short backoff
// after failure. Never reuse an expired successful result after an error.
async function lookup(token: string, event: string) {
  try {
    const slots = await fetchSlots(token, event, new Date());
    return { mode: 'live', slots, checkedAt: Date.now() };
  } catch {
    return { mode: 'error' };
  }
}
let pending: ReturnType<typeof lookup> | undefined;
let expires = 0;

export async function GET() {
  const token = process.env.CALENDLY_TOKEN;
  const event = process.env.CALENDLY_EVENT_TYPE_URI;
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
