import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PatientDetailView } from '@/features/patients/patient-detail-view';
import { createPatientsApi } from '@/features/patients/api';
import { patientAssignmentsQuery, patientDetailQuery } from '@/features/patients/queries';
import { isApiError } from '@/lib/api/api-error';
import { serverFetcher } from '@/lib/api/server-fetcher';
import { getServerQueryClient } from '@/lib/query/server-query-client';

interface Props {
  params: Promise<{ patientId: string }>;
}

async function loadPatient(patientId: string) {
  const qc = getServerQueryClient();
  try {
    return await qc.fetchQuery(patientDetailQuery(createPatientsApi(serverFetcher), patientId));
  } catch (error) {
    if (isApiError(error) && [400, 404, 422].includes(error.statusCode)) notFound();
    throw error;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { patientId } = await params;
  try {
    return { title: (await loadPatient(patientId)).name };
  } catch {
    return { title: 'Patient' };
  }
}

export default async function PatientPage({ params }: Props) {
  const { patientId } = await params;
  await loadPatient(patientId);

  const qc = getServerQueryClient();
  await qc.prefetchQuery(patientAssignmentsQuery(createPatientsApi(serverFetcher), patientId));

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense>
        <PatientDetailView patientId={patientId} />
      </Suspense>
    </HydrationBoundary>
  );
}
