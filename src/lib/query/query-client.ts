import { defaultShouldDehydrateQuery, isServer, QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api/api-error';

/** Default options from the data-fetching plan. Per-query overrides live next to each query. */
export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: true,
        retry: (count, err) => err instanceof ApiError && err.statusCode >= 500 && count < 2,
      },
      mutations: { retry: false },
      dehydrate: {
        // Pending queries are dehydrated too, so the dashboard can stream panel by panel.
        shouldDehydrateQuery: (q) => defaultShouldDehydrateQuery(q) || q.state.status === 'pending',
      },
    },
  });
}

let browserClient: QueryClient | undefined;

/** One client per request on the server, one singleton in the browser. */
export function getBrowserQueryClient(): QueryClient {
  if (isServer) return makeQueryClient();
  browserClient ??= makeQueryClient();
  return browserClient;
}
