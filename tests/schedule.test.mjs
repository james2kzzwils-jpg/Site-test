import test from 'node:test';
import assert from 'node:assert/strict';
import { bookingUrl, localDay, schedule } from '../src/lib/schedule.ts';

const base = 'https://example.org/30min?source=site';
const tuesday = new Date(2026, 11, 29);
test('local midnight and late evening keep the selected day', () => {
  assert.equal(localDay(tuesday), '2026-12-29');
  const url = new URL(bookingUrl(base, tuesday, new Date(2026, 11, 29, 23, 59)));
  assert.equal(url.searchParams.get('date'), '2026-12-29');
  assert.equal(url.searchParams.get('source'), 'site');
});
test('expired days and closed weekdays cannot be booked', () => {
  assert.equal(bookingUrl(base, tuesday, new Date(2026, 11, 30)), null);
  assert.equal(bookingUrl(base, new Date(2026, 11, 31), tuesday), null);
});
test('busy override wins over extra availability across New Year', () => {
  const day = new Date(2027, 0, 2);
  try {
    schedule.extraFreeDates.push('2027-01-02');
    assert.ok(bookingUrl(base, day, tuesday));
    schedule.busyDates.push('2027-01-02');
    assert.equal(bookingUrl(base, day, tuesday), null);
  } finally {
    schedule.extraFreeDates.length = 0;
    schedule.busyDates.length = 0;
  }
});
