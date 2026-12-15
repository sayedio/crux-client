export const TZ_COOKIE = 'dt_tz';

/** True for a real IANA zone name; protects the server from a tampered cookie. */
export function isValidTimeZone(tz: string | undefined): tz is string {
  if (!tz) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * Remembers the browser's time zone for a year, so the server can bucket analytics by the viewer's
 * local days when it prefetches. Safe to call repeatedly.
 */
export function ensureTimeZoneCookie(): void {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!tz) return;
  const entry = `${TZ_COOKIE}=${encodeURIComponent(tz)}`;
  if (document.cookie.split('; ').includes(entry)) return;
  document.cookie = `${entry}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
