import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { createDoctorsApi } from '@/features/doctors/api';
import { DoctorDetailView } from '@/features/doctors/doctor-detail-view';
import { doctorDetailQuery, doctorPatientsQuery } from '@/features/doctors/queries';
import { loadRosterSearchParams, toRosterParams } from '@/features/doctors/roster-params';
import { createAnalyticsApi } from '@/features/dashboard/api';
import { summaryQuery } from '@/features/dashboard/queries';
import { createTaxonomiesApi } from '@/features/taxonomies/api';
import { taxonomyQuery } from '@/features/taxonomies/queries';
import { isApiError } from '@/lib/api/api-error';
import { serverFetcher } from '@/lib/api/server-fetcher';
import { getServerQueryClient } from '@/lib/query/server-query-client';
import { getRequestTimeZone } from '@/lib/tz.server';
import { withDoctorPrefix } from '@/lib/format/person';

interface Props {
  params: Promise<{ doctorId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function loadDoctor(doctorId: string) {
  const qc = getServerQueryClient();
  try {
    return await qc.fetchQuery(doctorDetailQuery(createDoctorsApi(serverFetcher), doctorId));
  } catch (error) {
    if (
      isApiError(error) &&
      (error.statusCode === 404 || error.statusCode === 400 || error.statusCode === 422)
    ) {
      notFound();
    }
    throw error;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { doctorId } = await params;
  try {
    const doctor = await loadDoctor(doctorId);
    return { title: withDoctorPrefix(doctor.name) };
  } catch {
    return { title: 'Doctor' };
  }
}

export default async function DoctorPage({ params, searchParams }: Props) {
  const { doctorId } = await params;
  const [roster, tz] = await Promise.all([loadRosterSearchParams(searchParams), getRequestTimeZone()]);
  await loadDoctor(doctorId);

  const qc = getServerQueryClient();
  await Promise.all([
    qc.prefetchQuery(doctorPatientsQuery(createDoctorsApi(serverFetcher), doctorId, toRosterParams(roster, tz))),
    qc.prefetchQuery(taxonomyQuery(createTaxonomiesApi(serverFetcher), 'CONDITION')),
    qc.prefetchQuery(summaryQuery(createAnalyticsApi(serverFetcher), '30d', tz)),
  ]);

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense>
        <DoctorDetailView doctorId={doctorId} tz={tz} />
      </Suspense>
    </HydrationBoundary>
  );
}
