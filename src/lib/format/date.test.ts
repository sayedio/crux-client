import { describe, expect, it } from 'vitest';
import {
  ageFromDob,
  endOfDayIso,
  formatDate,
  formatMonth,
  formatRelative,
  formatShortDate,
  parseLocalDate,
  startOfDayIso,
  toLocalDateString,
} from './date';

const noon = new Date(2026, 10, 12, 12, 0, 0);

describe('date formatting', () => {
  it('formats a date for tables', () => {
    expect(formatDate(noon)).toBe('12 Nov 2026');
    expect(formatShortDate(noon)).toBe('12 Nov');
    expect(formatMonth(noon)).toBe('Nov 2026');
  });

  it('never prints the four-letter September', () => {
    expect(formatDate(new Date(2026, 8, 3, 12))).toBe('3 Sep 2026');
  });

  it('uses relative wording within a week and the date after that', () => {
    const now = new Date(2026, 10, 12, 12, 0, 0);
    expect(formatRelative(new Date(now.getTime() - 10_000), now)).toBe('just now');
    expect(formatRelative(new Date(now.getTime() - 12 * 60_000), now)).toBe('12 minutes ago');
    expect(formatRelative(new Date(now.getTime() - 3 * 3_600_000), now)).toBe('3 hours ago');
    expect(formatRelative(new Date(now.getTime() - 86_400_000), now)).toBe('yesterday');
    expect(formatRelative(new Date(2026, 9, 1, 12), now)).toBe('1 Oct 2026');
  });

  it('round-trips local date strings without shifting the day', () => {
    expect(toLocalDateString(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(parseLocalDate('2026-01-05')?.getDate()).toBe(5);
    expect(parseLocalDate('nope')).toBeUndefined();
  });

  it('turns a local day into the start and end of that day', () => {
    const start = new Date(startOfDayIso('2026-11-12')!);
    const end = new Date(endOfDayIso('2026-11-12')!);
    expect(start.getHours()).toBe(0);
    expect(end.getHours()).toBe(23);
    expect(end.getTime() - start.getTime()).toBeGreaterThan(86_399_000);
    expect(startOfDayIso('bad')).toBeUndefined();
  });

  it('uses the given time zone, so server and browser build the same boundaries', () => {
    expect(startOfDayIso('2026-09-01', 'Asia/Dhaka')).toBe('2026-08-31T18:00:00.000Z');
    expect(endOfDayIso('2026-09-01', 'Asia/Dhaka')).toBe('2026-09-01T17:59:59.999Z');
    expect(startOfDayIso('2026-09-01', 'UTC')).toBe('2026-09-01T00:00:00.000Z');
    expect(startOfDayIso('2026-09-01', 'America/New_York')).toBe('2026-09-01T04:00:00.000Z');
    expect(startOfDayIso('bad', 'UTC')).toBeUndefined();
  });

  it('computes an age from a date of birth', () => {
    const now = new Date(2026, 5, 15);
    expect(ageFromDob('2000-06-15', now)).toBe(26);
    expect(ageFromDob('2000-06-16', now)).toBe(25);
  });
});
