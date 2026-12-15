import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { qk } from '@/lib/query/query-keys';
import type { AuditApi, AuditListParams } from './api';

/** First page only: used for the short history on a patient page. */
export const auditFeedQuery = (api: AuditApi, params: AuditListParams) =>
  queryOptions({
    queryKey: qk.audit.feed({ ...params }),
    queryFn: ({ signal }) => api.list(params, signal).then((r) => r.data),
    staleTime: 15_000,
  });

/** Cursor pages for the full activity log with Load more. */
export const auditInfiniteQuery = (api: AuditApi, params: Omit<AuditListParams, 'cursor'>) =>
  infiniteQueryOptions({
    queryKey: [...qk.audit.feed({ ...params }), 'infinite'] as const,
    queryFn: ({ pageParam, signal }) => api.list({ ...params, cursor: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) =>
      last.meta.cursor.hasNextPage ? (last.meta.cursor.nextCursor ?? undefined) : undefined,
  });
