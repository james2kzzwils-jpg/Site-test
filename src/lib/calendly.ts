// Server only. The caller supplies credentials, never a visitor-controlled URL.
export class CalendarError extends Error {}

export type Slot = { start: string; url: string };

export async function fetchSlots(token: string, event: string, now: Date, request = fetch): Promise<Slot[]> {
  if (!token || !/^https:\/\/api\.calendly\.com\/event_types\/[a-zA-Z0-9_-]+$/.test(event)) {
    throw new CalendarError('Invalid Calendly configuration');
  }
  const day = 86_400_000;
  // UTC padding covers the earliest local day (+14) and three calendar months.
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 13);
  const slots = new Map<number, Slot>();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    // Calendly accepts a maximum of seven days per request. Limit concurrency.
    for (let batch = 0; batch < 12; batch += 3) {
      await Promise.all([0, 1, 2].map(async offset => {
        const from = start + (batch + offset) * 7 * day;
        const until = from + 7 * day;
        const url = new URL('https://api.calendly.com/event_type_available_times');
        url.searchParams.set('event_type', event);
        url.searchParams.set('start_time', new Date(from).toISOString());
        url.searchParams.set('end_time', new Date(until).toISOString());
        const response = await request(url, {
          headers: { Authorization: 'Bearer ' + token },
          cache: 'no-store', redirect: 'error', signal: controller.signal,
        });
        if (!response.ok) throw new CalendarError(`availability HTTP ${response.status}`);
        const data = await response.json();
        if (!Array.isArray(data.collection)) throw new CalendarError('Invalid schedule');
        for (const item of data.collection) {
          if (item.status !== 'available' || !(item.invitees_remaining > 0)) continue;
          const time = Date.parse(item.start_time);
          const link = new URL(item.scheduling_url);
          if (!Number.isFinite(time) || link.origin !== 'https://calendly.com' || link.username || link.password) {
            throw new CalendarError('Invalid slot');
          }
          if (time >= from && time <= until) slots.set(time, { start: new Date(time).toISOString(), url: link.href });
        }
      }));
    }
    return [...slots.values()].sort((a, b) => a.start.localeCompare(b.start));
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

// Resolve only the site's exact public booking page, never the first event
// on the account. An explicit event URI avoids the two discovery requests.
export async function discoverEvent(token: string, bookingPage: string, request = fetch): Promise<string> {
  if (!token) throw new CalendarError('Missing Calendly token');
  const signal = AbortSignal.timeout(6000);
  async function read(url: URL) {
    const response = await request(url, {
      headers: { Authorization: 'Bearer ' + token }, cache: 'no-store', redirect: 'error', signal,
    });
    if (!response.ok) throw new CalendarError(`${url.pathname} HTTP ${response.status}`);
    return response.json();
  }
  const profile = await read(new URL('https://api.calendly.com/users/me'));
  const user = profile.resource?.uri;
  if (typeof user !== 'string' || !user.startsWith('https://api.calendly.com/users/')) {
    throw new CalendarError('Invalid Calendly profile');
  }
  const url = new URL('https://api.calendly.com/event_types');
  url.searchParams.set('user', user);
  url.searchParams.set('active', 'true');
  url.searchParams.set('count', '100');
  const data = await read(url);
  const event = data.collection.find((item: { active: boolean; scheduling_url: string }) =>
    item.active && item.scheduling_url === bookingPage);
  if (!event || !/^https:\/\/api\.calendly\.com\/event_types\/[a-zA-Z0-9_-]+$/.test(event.uri)) {
    throw new CalendarError('Booking page not found');
  }
  return event.uri;
}
