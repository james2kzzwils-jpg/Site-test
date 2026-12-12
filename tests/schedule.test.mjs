import test from 'node:test';
import assert from 'node:assert/strict';
import { bookingUrl, firstBookingDay, localDay, schedule } from '../src/lib/schedule.ts';

const base = 'https://example.org/30min?source=site';
const tuesday = new Date(2026, 11, 29);
test('local midnight and late evening keep the selected day', () => {
  assert.equal(localDay(tuesday), '2026-12-29');
  const url = new URL(bookingUrl(base, tuesday, new Date(2026, 11, 15, 23, 59)));
  assert.equal(url.searchParams.get('date'), '2026-12-29');
  assert.equal(url.searchParams.get('source'), 'site');
});
test('expired days and closed weekdays cannot be booked', () => {
  assert.equal(bookingUrl(base, tuesday, new Date(2026, 11, 30)), null);
  assert.equal(bookingUrl(base, new Date(2026, 11, 31), new Date(2026, 11, 1)), null);
});
test('busy override wins over extra availability across New Year', () => {
  const day = new Date(2027, 0, 2);
  try {
    schedule.extraFreeDates.push('2027-01-02');
    assert.ok(bookingUrl(base, day, new Date(2026, 11, 19)));
    schedule.busyDates.push('2027-01-02');
    assert.equal(bookingUrl(base, day, new Date(2026, 11, 19)), null);
  } finally {
    schedule.extraFreeDates.length = 0;
    schedule.busyDates.length = 0;
  }
});

test('rolling cutoff blocks today through day 13, even with an override', () => {
  const now = new Date(2026, 11, 15);
  schedule.extraFreeDates.push('2026-12-28');
  try {
    for (let offset = 0; offset < 14; offset++) {
      assert.equal(bookingUrl(base, new Date(2026, 11, 15 + offset), now), null);
    }
    assert.ok(bookingUrl(base, tuesday, now));
    assert.equal(bookingUrl(base, tuesday, new Date(2026, 11, 16)), null);
  } finally {
    schedule.extraFreeDates.pop();
  }
});

test('cutoff handles year rollover and DST changes', () => {
  assert.equal(firstBookingDay(tuesday), '2027-01-12');
  assert.equal(firstBookingDay(new Date(2026, 2, 1, 23)), '2026-03-15');
  assert.equal(firstBookingDay(new Date(2026, 9, 25)), '2026-11-08');
});
