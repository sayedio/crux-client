import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ForbiddenPanel } from '@/components/feedback/forbidden';
import { getSession } from '@/features/auth/get-session';
import { createTaxonomiesApi } from '@/features/taxonomies/api';
import { taxonomyQuery } from '@/features/taxonomies/queries';
import { loadVocabularySearchParams } from '@/features/taxonomies/search-params';
import { VocabulariesView } from '@/features/taxonomies/vocabularies-view';
import { serverFetcher } from '@/lib/api/server-fetcher';
import { getServerQueryClient } from '@/lib/query/server-query-client';
import { hasPermission } from '@/shared';

export const metadata: Metadata = { title: 'Vocabularies' };

export default async function VocabulariesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (
    !session.permissions.includes('taxonomy:manage') &&
    !hasPermission(session.user.role, 'taxonomy:manage')
  ) {
    return <ForbiddenPanel message="Your role can view vocabularies in forms but can't edit them." />;
  }

  const { type } = await loadVocabularySearchParams(searchParams);
  const qc = getServerQueryClient();
  await qc.prefetchQuery(taxonomyQuery(createTaxonomiesApi(serverFetcher), type, true));

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense>
        <VocabulariesView />
      </Suspense>
    </HydrationBoundary>
  );
}
