'use client';

import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Logo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api/api-error';
import { refreshSession, setSessionExpiredHandler } from '@/lib/api/client-fetcher';
import { markSignedOut, safeNextPath } from '@/lib/auth/session-marker';
import { asRoute } from '@/lib/routes';

const LOOP_KEY = 'dt-session-bridge';

/**
 * The refresh bridge. The refresh cookie is only sent to `/api/v1/auth/*`, so this client page is where
 * an expired access cookie gets renewed before returning to the page that was asked for.
 */
export function SessionRefresh({ next }: { next: string | undefined }) {
  const router = useRouter();
  const [failed, setFailed] = React.useState<'network' | null>(null);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    const target = safeNextPath(next);
    const toLogin = () => router.replace(`/login?reason=expired&next=${encodeURIComponent(target)}`);

    // Two bridge visits within seconds means the refresh "worked" but the session is still rejected.
    const last = Number(sessionStorage.getItem(LOOP_KEY) ?? 0);
    if (attempt === 0 && Date.now() - last < 5000) {
      markSignedOut();
      toLogin();
      return undefined;
    }
    sessionStorage.setItem(LOOP_KEY, String(Date.now()));

    setSessionExpiredHandler(() => undefined);
    let cancelled = false;
    refreshSession()
      .then(() => {
        if (!cancelled) router.replace(asRoute(target));
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.is('NETWORK_ERROR')) setFailed('network');
        else {
          markSignedOut();
          toLogin();
        }
      });
    return () => {
      cancelled = true;
    };
  }, [next, router, attempt]);

  return (
    <main id="main" className="grid min-h-dvh place-items-center px-6">
      <div className="flex max-w-sm flex-col items-center gap-5 text-center">
        <Logo variant="mark" height={40} />
        {failed ? (
          <>
            <div>
              <h1 className="text-title-3">Couldn&apos;t reach the server</h1>
              <p className="mt-1 text-body text-ink-muted">Check your connection, then try again.</p>
            </div>
            <Button
              onClick={() => {
                setFailed(null);
                setAttempt((a) => a + 1);
              }}
            >
              Try again
            </Button>
          </>
        ) : (
          <div role="status" className="w-56">
            <p className="text-body text-ink-muted">Restoring your session</p>
            <div className="relative mt-3 h-0.5 overflow-hidden rounded-full bg-line">
              <span
                className="absolute inset-y-0 w-1/3 rounded-full bg-ink"
                style={{ animation: 'progress-line 1.1s var(--ease-out) infinite' }}
              />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
