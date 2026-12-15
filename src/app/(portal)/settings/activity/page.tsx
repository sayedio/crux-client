import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ForbiddenPanel } from '@/components/feedback/forbidden';
import { ActivityView } from '@/features/audit/activity-view';
import { createAuditApi } from '@/features/audit/api';
import { auditInfiniteQuery } from '@/features/audit/queries';
import { loadAuditSearchParams } from '@/features/audit/search-params';
import { getSession } from '@/features/auth/get-session';
import { serverFetcher } from '@/lib/api/server-fetcher';
import { getServerQueryClient } from '@/lib/query/server-query-client';
import { hasPermission } from '@/shared';

export const metadata: Metadata = { title: 'Activity' };

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session.permissions.includes('audit:read') && !hasPermission(session.user.role, 'audit:read')) {
    return <ForbiddenPanel message="The activity log is available to admins and super admins." />;
  }

  const { entity, actor } = await loadAuditSearchParams(searchParams);
  const qc = getServerQueryClient();
  await qc.prefetchInfiniteQuery(
    auditInfiniteQuery(createAuditApi(serverFetcher), {
      limit: 25,
      ...(entity ? { entityType: entity } : {}),
      ...(actor ? { actorId: actor } : {}),
    }),
  );

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense>
        <ActivityView />
      </Suspense>
    </HydrationBoundary>
  );
}
