import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RANGE_INTERVAL, rangeBounds } from './queries';

/** Bounds come back with the viewer offset (2026-12-09T00:00:00.000+00:00), so compare instants. */
const iso = (value: string): string => new Date(value).toISOString();

describe('rangeBounds', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T10:30:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('starts at the beginning of a local day, counting today', () => {
    const bounds = rangeBounds('7d', 'UTC');
    const from = iso(bounds.from);
    const to = iso(bounds.to);
    expect(from).toBe('2026-12-09T00:00:00.000Z');
    expect(to).toBe('2026-12-15T10:30:00.000Z');
  });

  it('measures days in the viewer time zone, not the server one', () => {
    // 10:30 UTC is 16:30 on 15 Dec in Dhaka (UTC+6). Thirty days counting today starts on 16 Nov, 00:00 local.
    expect(iso(rangeBounds('30d', 'Asia/Dhaka').from)).toBe('2026-11-15T18:00:00.000Z');
    // In Los Angeles (UTC-8) it is 02:30 on the 15th, and that day began at 08:00 UTC.
    expect(iso(rangeBounds('7d', 'America/Los_Angeles').from)).toBe('2026-12-09T08:00:00.000Z');
  });

  it('starts a 12 month window on the first of the month eleven months back', () => {
    expect(iso(rangeBounds('12m', 'UTC').from)).toBe('2026-01-01T00:00:00.000Z');
  });

  it('picks an interval that keeps the chart readable', () => {
    expect(RANGE_INTERVAL).toEqual({ '7d': 'day', '30d': 'day', '90d': 'week', '12m': 'month' });
  });
});
