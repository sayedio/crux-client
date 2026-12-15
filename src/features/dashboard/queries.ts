import { queryOptions } from '@tanstack/react-query';
import { TZDate } from '@date-fns/tz';
import { qk } from '@/lib/query/query-keys';
import type { DistributionDimension, TrendInterval, TrendMetric } from '@/shared';
import type { AnalyticsApi } from './api';

export const DASHBOARD_RANGES = ['7d', '30d', '90d', '12m'] as const;
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];

export const RANGE_LABELS: Record<DashboardRange, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  '12m': 'Last 12 months',
};

/** Phrase used in sentences: "in the last 30 days". */
export const RANGE_PHRASES: Record<DashboardRange, string> = {
  '7d': 'the last 7 days',
  '30d': 'the last 30 days',
  '90d': 'the last 90 days',
  '12m': 'the last 12 months',
};

export const RANGE_INTERVAL: Record<DashboardRange, TrendInterval> = {
  '7d': 'day',
  '30d': 'day',
  '90d': 'week',
  '12m': 'month',
};

/** The window ends now and starts at the beginning of a local day, measured in the viewer's zone. */
export function rangeBounds(range: DashboardRange, tz: string): { from: string; to: string } {
  const now = Date.now();
  const end = new TZDate(now, tz);
  const start = new TZDate(now, tz);
  start.setHours(0, 0, 0, 0);
  if (range === '12m') {
    start.setMonth(start.getMonth() - 11, 1);
  } else {
    start.setDate(start.getDate() - (Number.parseInt(range, 10) - 1));
  }
  return { from: start.toISOString(), to: end.toISOString() };
}

/** Keys use the range name, not timestamps, so the server prefetch and the browser hit the same cache entry. */
export const summaryQuery = (api: AnalyticsApi, range: DashboardRange, tz: string) =>
  queryOptions({
    queryKey: qk.analytics.summary({ range, tz }),
    queryFn: ({ signal }) => api.summary(rangeBounds(range, tz), signal).then((r) => r.data),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

export const trendsQuery = (api: AnalyticsApi, metric: TrendMetric, range: DashboardRange, tz: string) =>
  queryOptions({
    queryKey: qk.analytics.trends({ metric, range, tz }),
    queryFn: ({ signal }) =>
      api
        .trends({ metric, interval: RANGE_INTERVAL[range], tz, ...rangeBounds(range, tz) }, signal)
        .then((r) => r.data),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

export const patientsPerDoctorQuery = (api: AnalyticsApi, limit = 10) =>
  queryOptions({
    queryKey: qk.analytics.perDoctor({ limit }),
    queryFn: ({ signal }) => api.patientsPerDoctor({ limit }, signal).then((r) => r.data),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

export const distributionQuery = (api: AnalyticsApi, dimension: DistributionDimension) =>
  queryOptions({
    queryKey: qk.analytics.distribution(dimension),
    queryFn: ({ signal }) => api.distribution(dimension, signal).then((r) => r.data),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

/** Used to word the comparison, e.g. "up 8% on the previous 30 days". */
export const RANGE_PREVIOUS: Record<DashboardRange, string> = {
  '7d': 'the previous 7 days',
  '30d': 'the previous 30 days',
  '90d': 'the previous 90 days',
  '12m': 'the previous 12 months',
};
