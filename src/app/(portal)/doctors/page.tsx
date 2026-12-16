import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { createDoctorsApi } from '@/features/doctors/api';
import { DoctorsView } from '@/features/doctors/doctors-view';
import { doctorFacetsQuery, doctorListQuery } from '@/features/doctors/queries';
import { loadDoctorSearchParams, toDoctorListParams } from '@/features/doctors/search-params';
import { createTaxonomiesApi } from '@/features/taxonomies/api';
import { taxonomyQuery } from '@/features/taxonomies/queries';
import { serverFetcher } from '@/lib/api/server-fetcher';
import { getServerQueryClient } from '@/lib/query/server-query-client';
import { getRequestTimeZone } from '@/lib/tz.server';

export const metadata: Metadata = { title: 'Doctors' };

export default async function DoctorsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [url, tz] = await Promise.all([loadDoctorSearchParams(searchParams), getRequestTimeZone()]);
  const qc = getServerQueryClient();
  const api = createDoctorsApi(serverFetcher);

  await Promise.all([
    qc.prefetchQuery(doctorListQuery(api, toDoctorListParams(url, tz))),
    qc.prefetchQuery(doctorFacetsQuery(api)),
    qc.prefetchQuery(taxonomyQuery(createTaxonomiesApi(serverFetcher), 'SPECIALIZATION')),
  ]);

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense>
        <DoctorsView tz={tz} />
      </Suspense>
    </HydrationBoundary>
  );
}
