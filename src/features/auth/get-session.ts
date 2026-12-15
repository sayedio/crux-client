import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { isApiError } from '@/lib/api/api-error';
import { serverFetcher } from '@/lib/api/server-fetcher';
import { createAuthApi } from './api';

/**
 * The signed-in user for this request. A 401 sends the browser through `/session/refresh`, the one
 * place that can use the refresh cookie, and then back to the page it asked for.
 */
export const getSession = cache(async () => {
  try {
    const { data } = await createAuthApi(serverFetcher).me();
    return data;
  } catch (e) {
    if (isApiError(e) && e.statusCode === 401) {
      const headerStore = await headers();
      const here = headerStore.get('x-dt-path') ?? '/dashboard';
      redirect(`/session/refresh?next=${encodeURIComponent(here)}`);
    }
    throw e;
  }
});
