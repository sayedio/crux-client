import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ForbiddenPanel } from '@/components/feedback/forbidden';
import { getSession } from '@/features/auth/get-session';
import { createUsersApi } from '@/features/users/api';
import { userListQuery } from '@/features/users/queries';
import { loadUserSearchParams, toUserListParams } from '@/features/users/search-params';
import { UsersView } from '@/features/users/users-view';
import { serverFetcher } from '@/lib/api/server-fetcher';
import { getServerQueryClient } from '@/lib/query/server-query-client';
import { hasPermission } from '@/shared';

export const metadata: Metadata = { title: 'Users' };

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session.permissions.includes('user:read') && !hasPermission(session.user.role, 'user:read')) {
    return <ForbiddenPanel message="Only super admins can manage users." />;
  }

  const url = await loadUserSearchParams(searchParams);
  const qc = getServerQueryClient();
  await qc.prefetchQuery(userListQuery(createUsersApi(serverFetcher), toUserListParams(url)));

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense>
        <UsersView />
      </Suspense>
    </HydrationBoundary>
  );
}
