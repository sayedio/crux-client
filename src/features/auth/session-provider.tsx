'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { setSessionExpiredHandler } from '@/lib/api/client-fetcher';
import { markSignedIn, markSignedOut } from '@/lib/auth/session-marker';
import { hasPermission, type AuthSessionDto, type Permission, type UserDto } from '@/shared';

interface SessionValue {
  user: UserDto;
  permissions: Permission[];
}

const SessionContext = React.createContext<SessionValue | null>(null);

const AUTH_CHANNEL = 'dt-auth';

/** Posts to other tabs so signing out in one signs out everywhere on this device. */
export function broadcastSignOut(): void {
  if (typeof BroadcastChannel === 'undefined') return;
  const channel = new BroadcastChannel(AUTH_CHANNEL);
  channel.postMessage('signed-out');
  channel.close();
}

export function SessionProvider({
  session,
  children,
}: {
  session: AuthSessionDto;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const value = React.useMemo<SessionValue>(
    () => ({ user: session.user, permissions: session.permissions }),
    [session.user, session.permissions],
  );

  React.useEffect(() => {
    markSignedIn();

    // The server reads the visitor's time zone from this cookie so analytics prefetch buckets by local days.
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && !document.cookie.split('; ').some((c) => c === `dt_tz=${encodeURIComponent(tz)}`)) {
      document.cookie = `dt_tz=${encodeURIComponent(tz)}; Path=/; Max-Age=31536000; SameSite=Lax`;
    }

    setSessionExpiredHandler(() => {
      queryClient.clear();
      const here = window.location.pathname + window.location.search;
      router.replace(`/login?reason=expired&next=${encodeURIComponent(here)}`);
    });

    if (typeof BroadcastChannel === 'undefined') return undefined;
    const channel = new BroadcastChannel(AUTH_CHANNEL);
    channel.onmessage = () => {
      markSignedOut();
      queryClient.clear();
      router.replace('/login');
    };
    return () => channel.close();
  }, [queryClient, router]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const ctx = React.useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}

/** `can('doctor:create')`. The API enforces everything; this only decides what to show. */
export function useCan(): (permission: Permission) => boolean {
  const { user, permissions } = useSession();
  return React.useCallback(
    (permission: Permission) => permissions.includes(permission) || hasPermission(user.role, permission),
    [permissions, user.role],
  );
}

export function Can({
  permission,
  children,
  fallback = null,
}: {
  permission: Permission;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const can = useCan();
  return <>{can(permission) ? children : fallback}</>;
}
