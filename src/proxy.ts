import { decodeJwt } from 'jose';
import { NextResponse, type NextRequest } from 'next/server';
import { safeNextPath, SESSION_MARKER } from '@/lib/auth/session-marker';

const ACCESS_COOKIE = 'dt_at';
/** An access token this close to expiring is treated as already expired. */
const EXPIRY_SKEW_SECONDS = 15;

function hasLiveAccessToken(token: string | undefined): boolean {
  if (!token) return false;
  try {
    const { exp } = decodeJwt(token);
    return typeof exp === 'number' && exp - EXPIRY_SKEW_SECONDS > Date.now() / 1000;
  } catch {
    return false;
  }
}

/**
 * Optimistic gate for page navigations. The API still authorizes every request; this only decides
 * where to send the browser so signed-out visitors never see a flash of a protected page.
 *
 * The refresh cookie is scoped to `/api/v1/auth` and is therefore invisible here, so an expired access
 * cookie cannot be refreshed in this function. A readable `dt_sess` marker distinguishes "was signed in,
 * needs a refresh" (bounce through /session/refresh) from "never signed in" (go to /login).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const live = hasLiveAccessToken(request.cookies.get(ACCESS_COOKIE)?.value);
  const wasSignedIn = request.cookies.get(SESSION_MARKER)?.value === '1';

  if (pathname.startsWith('/session/')) return NextResponse.next();

  if (pathname === '/login') {
    if (live) {
      const target = safeNextPath(request.nextUrl.searchParams.get('next'));
      return NextResponse.redirect(new URL(target, request.url));
    }
    return NextResponse.next();
  }

  if (!live) {
    const next = encodeURIComponent(pathname + search);
    const destination = wasSignedIn ? `/session/refresh?next=${next}` : `/login?next=${next}`;
    return NextResponse.redirect(new URL(destination, request.url));
  }

  // Let server components know which URL was requested (used to return after a refresh).
  const forwarded = new Headers(request.headers);
  forwarded.set('x-dt-path', pathname + search);
  return NextResponse.next({ request: { headers: forwarded } });
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|icon.svg|apple-icon|manifest.webmanifest|robots.txt|pwa-icon|.*\\.(?:png|svg|jpg|jpeg|webp|ico|txt|xml)$).*)',
  ],
};
