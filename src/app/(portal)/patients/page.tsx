import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { createPatientsApi } from '@/features/patients/api';
import { PatientsView } from '@/features/patients/patients-view';
import { patientListQuery } from '@/features/patients/queries';
import { loadPatientSearchParams, toPatientListParams } from '@/features/patients/search-params';
import { createTaxonomiesApi } from '@/features/taxonomies/api';
import { taxonomyQuery } from '@/features/taxonomies/queries';
import { serverFetcher } from '@/lib/api/server-fetcher';
import { getServerQueryClient } from '@/lib/query/server-query-client';
import { getRequestTimeZone } from '@/lib/tz.server';

export const metadata: Metadata = { title: 'Patients' };

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [url, tz] = await Promise.all([loadPatientSearchParams(searchParams), getRequestTimeZone()]);
  const qc = getServerQueryClient();

  await Promise.all([
    qc.prefetchQuery(patientListQuery(createPatientsApi(serverFetcher), toPatientListParams(url, tz))),
    qc.prefetchQuery(taxonomyQuery(createTaxonomiesApi(serverFetcher), 'CONDITION')),
  ]);

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense>
        <PatientsView tz={tz} />
      </Suspense>
    </HydrationBoundary>
  );
}
