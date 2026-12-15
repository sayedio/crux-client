import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { createAuditApi } from '@/features/audit/api';
import { auditFeedQuery } from '@/features/audit/queries';
import { getSession } from '@/features/auth/get-session';
import { createAnalyticsApi } from '@/features/dashboard/api';
import { DashboardView } from '@/features/dashboard/dashboard-view';
import {
  distributionQuery,
  patientsPerDoctorQuery,
  summaryQuery,
  trendsQuery,
} from '@/features/dashboard/queries';
import { loadDashboardSearchParams } from '@/features/dashboard/search-params';
import { createPatientsApi } from '@/features/patients/api';
import { patientListQuery } from '@/features/patients/queries';
import { serverFetcher } from '@/lib/api/server-fetcher';
import { getServerQueryClient } from '@/lib/query/server-query-client';
import { getRequestTimeZone } from '@/lib/tz.server';
import { hasPermission } from '@/shared';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { range } = await loadDashboardSearchParams(searchParams);
  const [tz, session] = await Promise.all([getRequestTimeZone(), getSession()]);
  const canAudit =
    session.permissions.includes('audit:read') || hasPermission(session.user.role, 'audit:read');

  const qc = getServerQueryClient();
  const analytics = createAnalyticsApi(serverFetcher);

  // Not awaited on purpose: the shell and the totals paint first, and each panel streams in as its
  // own request resolves. Pending queries are dehydrated and finish on the client's side of the stream.
  void qc.prefetchQuery(summaryQuery(analytics, range, tz));
  void qc.prefetchQuery(trendsQuery(analytics, 'patients', range, tz));
  void qc.prefetchQuery(patientsPerDoctorQuery(analytics, 10));
  void qc.prefetchQuery(distributionQuery(analytics, 'severity'));
  void qc.prefetchQuery(distributionQuery(analytics, 'condition'));
  void qc.prefetchQuery(distributionQuery(analytics, 'specialization'));
  void qc.prefetchQuery(distributionQuery(analytics, 'careStatus'));
  void qc.prefetchQuery(distributionQuery(analytics, 'ageGroup'));
  if (canAudit) {
    void qc.prefetchQuery(auditFeedQuery(createAuditApi(serverFetcher), { limit: 60 }));
  } else {
    void qc.prefetchQuery(
      patientListQuery(createPatientsApi(serverFetcher), { sort: '-intakeDate', perPage: 8, page: 1 }),
    );
  }

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <DashboardView range={range} tz={tz} />
    </HydrationBoundary>
  );
}
