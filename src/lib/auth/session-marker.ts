/**
 * `dt_sess` is a readable, non-secret marker that says "this browser has signed in".
 *
 * Why it exists: the API's refresh cookie (`dt_rt`) is scoped to `/api/v1/auth`, so the browser never
 * sends it with page navigations. When the 15 minute access cookie has lapsed, `proxy.ts` can only see
 * that marker, which tells it to bounce through `/session/refresh` (where the browser can refresh)
 * instead of sending the person to the sign-in page. It carries no authority: every API call is still
 * authenticated by the HttpOnly cookies.
 */
export const SESSION_MARKER = 'dt_sess';
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export function markSignedIn(): void {
  if (typeof document === 'undefined') return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${SESSION_MARKER}=1; Path=/; Max-Age=${THIRTY_DAYS}; SameSite=Lax${secure}`;
}

export function markSignedOut(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${SESSION_MARKER}=; Path=/; Max-Age=0; SameSite=Lax`;
}

/** Same-origin path check so `next` can never send someone to another site. */
export function safeNextPath(next: string | null | undefined, fallback = '/dashboard'): string {
  if (!next) return fallback;
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
  if (next.startsWith('/login') || next.startsWith('/session')) return fallback;
  return next;
}
