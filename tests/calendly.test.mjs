import test from 'node:test';
import assert from 'node:assert/strict';
import { discoverEvent, fetchSlots } from '../src/lib/calendly.ts';

const event = 'https://api.calendly.com/event_types/test';
const now = new Date('2026-12-20T12:00:00Z');
const slot = {
  status: 'available', invitees_remaining: 1,
  start_time: '2027-01-05T23:30:00Z',
  scheduling_url: 'https://calendly.com/example/30min/2027-01-05T23:30:00Z',
};

test('seven-day windows cover the horizon and only return available times once', async () => {
  const windows = [];
  const times = await fetchSlots('test', event, now, async (url, options) => {
    assert.equal(url.origin, 'https://api.calendly.com');
    assert.equal(url.searchParams.get('event_type'), event);
    assert.equal(options.headers.Authorization, 'Bearer test');
    const start = Date.parse(url.searchParams.get('start_time'));
    const end = Date.parse(url.searchParams.get('end_time'));
    assert.equal(end - start, 7 * 86400000);
    if (windows.length) assert.equal(start, windows.at(-1));
    windows.push(end);
    return Response.json({ collection: [slot, slot,
      { ...slot, start_time: '2027-01-06T00:30:00Z', invitees_remaining: 0 },
      { ...slot, start_time: '2027-01-06T01:30:00Z', status: 'unavailable' }] });
  });
  assert.equal(windows.length, 12);
  assert.deepEqual(times, [{ start: '2027-01-05T23:30:00.000Z', url: slot.scheduling_url }]);
});

test('a failed window or untrusted booking link never yields partial availability', async () => {
  let count = 0;
  await assert.rejects(fetchSlots('test', event, now, async () =>
    ++count === 4 ? new Response(null, { status: 429 }) : Response.json({ collection: [slot] })));
  await assert.rejects(fetchSlots('test', event, now, async () =>
    Response.json({ collection: [{ ...slot, scheduling_url: 'https://example.org' }] })));
  await assert.rejects(fetchSlots('test', 'https://example.org/event_types/test', now));
});

test('token-only discovery selects the exact active booking page and rejects mismatches', async () => {
  const page = 'https://calendly.com/example/30min';
  const user = 'https://api.calendly.com/users/demo';
  const request = async url => {
    if (url.pathname === '/users/me') return Response.json({ resource: { uri: user } });
    assert.equal(url.searchParams.get('user'), user);
    return Response.json({ collection: [
      { active: true, scheduling_url: page + '-other', uri: event + 'other' },
      { active: false, scheduling_url: page, uri: event + 'inactive' },
      { active: true, scheduling_url: page, uri: event },
    ] });
  };
  assert.equal(await discoverEvent('test', page, request), event);
  await assert.rejects(discoverEvent('test', page + '-missing', request));
});
