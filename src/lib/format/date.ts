import { TZDate } from '@date-fns/tz';

const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
const shortFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' });
const relFmt = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

const toDate = (value: string | Date): Date => (value instanceof Date ? value : new Date(value));

/** `12 Nov 2026`, in the viewer's time zone. */
export const formatDate = (value: string | Date): string =>
  dateFmt.format(toDate(value)).replace('Sept', 'Sep');

/** `12 Nov 2026, 14:05` */
export const formatDateTime = (value: string | Date): string =>
  dateTimeFmt.format(toDate(value)).replace('Sept', 'Sep');

/** `12 Nov` */
export const formatShortDate = (value: string | Date): string =>
  shortFmt.format(toDate(value)).replace('Sept', 'Sep');

/** `Nov 2026`, for chart axes with monthly buckets. */
export const formatMonth = (value: string | Date): string => monthFmt.format(toDate(value));

/** Relative for the last 7 days ("12 min ago", "yesterday"), absolute after that. */
export function formatRelative(value: string | Date, now: Date = new Date()): string {
  const date = toDate(value);
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 45) return 'just now';
  if (abs < 3600) return relFmt.format(Math.round(seconds / 60), 'minute');
  if (abs < 86_400) return relFmt.format(Math.round(seconds / 3600), 'hour');
  if (abs < 7 * 86_400) return relFmt.format(Math.round(seconds / 86_400), 'day');
  return formatDate(date);
}

/** `yyyy-MM-dd` from a local date, without any UTC shifting. */
export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parses `yyyy-MM-dd` as a local date (not UTC midnight). */
export function parseLocalDate(value: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? undefined : date;
}

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A wall-clock instant on `localDate` in `tz`; without `tz` it uses the runtime's own zone. */
function wallClock(localDate: string, tz: string | undefined, h: number, m: number, s: number, ms: number) {
  const match = DAY_RE.exec(localDate);
  if (!match) return undefined;
  const [y, mo, d] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const date = tz ? new TZDate(y, mo, d, h, m, s, ms, tz) : new Date(y, mo, d, h, m, s, ms);
  // `new Date(ms)` so the result is always a `Z` instant, never a `+06:00` offset string.
  return Number.isNaN(date.getTime()) ? undefined : new Date(date.getTime()).toISOString();
}

/**
 * Start of the given day as an ISO instant. Pass the viewer's `tz` so the server render and the
 * browser build the same query (the server runs in UTC, the browser does not).
 */
export function startOfDayIso(localDate: string, tz?: string): string | undefined {
  return wallClock(localDate, tz, 0, 0, 0, 0);
}

/** End of the given day as an ISO instant. */
export function endOfDayIso(localDate: string, tz?: string): string | undefined {
  return wallClock(localDate, tz, 23, 59, 59, 999);
}

/** Whole years between a `yyyy-MM-dd` birth date and today. */
export function ageFromDob(dob: string, now: Date = new Date()): number | undefined {
  const born = parseLocalDate(dob.slice(0, 10));
  if (!born) return undefined;
  let age = now.getFullYear() - born.getFullYear();
  const hadBirthday =
    now.getMonth() > born.getMonth() ||
    (now.getMonth() === born.getMonth() && now.getDate() >= born.getDate());
  if (!hadBirthday) age -= 1;
  return age < 0 ? undefined : age;
}
