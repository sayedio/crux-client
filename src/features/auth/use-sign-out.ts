'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { clientFetcher } from '@/lib/api/client-fetcher';
import { markSignedOut } from '@/lib/auth/session-marker';
import { createAuthApi } from './api';
import { broadcastSignOut } from './session-provider';

const authApi = createAuthApi(clientFetcher);

/** Signs out this device (or every device), clears cached data and tells other tabs. */
export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return async (everywhere = false) => {
    try {
      await (everywhere ? authApi.logoutAll() : authApi.logout());
    } catch {
      // The cookies may already be gone. Signing out locally is still the right outcome.
    }
    markSignedOut();
    broadcastSignOut();
    queryClient.clear();
    router.replace('/login');
    toast.success(everywhere ? 'Signed out of all devices' : 'Signed out');
  };
}
