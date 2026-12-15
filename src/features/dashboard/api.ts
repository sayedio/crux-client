import type { Fetcher } from '@/lib/api/fetcher';
import type {
  DistributionDimension,
  DistributionDto,
  PatientsPerDoctorDto,
  SummaryDto,
  TrendDto,
  TrendInterval,
  TrendMetric,
} from '@/shared';

export interface RangeParams {
  from?: string | undefined;
  to?: string | undefined;
}

export interface TrendParams extends RangeParams {
  metric: TrendMetric;
  interval: TrendInterval;
  tz: string;
}

export const createAnalyticsApi = (f: Fetcher) => ({
  summary: (p: RangeParams, signal?: AbortSignal) =>
    f<SummaryDto>('/analytics/summary', { query: { ...p }, signal }),
  trends: (p: TrendParams, signal?: AbortSignal) =>
    f<TrendDto>('/analytics/trends', { query: { ...p }, signal }),
  patientsPerDoctor: (p: { limit?: number; specialization?: string[] } = {}, signal?: AbortSignal) =>
    f<PatientsPerDoctorDto>('/analytics/patients-per-doctor', { query: { ...p }, signal }),
  distribution: (dimension: DistributionDimension, signal?: AbortSignal) =>
    f<DistributionDto>('/analytics/distribution', { query: { dimension }, signal }),
});

export type AnalyticsApi = ReturnType<typeof createAnalyticsApi>;
