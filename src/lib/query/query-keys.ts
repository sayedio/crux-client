import type { TaxonomyType } from '@/shared';

type Params = Record<string, unknown>;

/** The single key factory for the whole app. Prefix keys let a mutation invalidate whole families. */
export const qk = {
  session: ['session'] as const,
  taxonomies: {
    all: ['taxonomies'] as const,
    list: (type: TaxonomyType, includeInactive = false) => ['taxonomies', type, { includeInactive }] as const,
  },
  doctors: {
    all: ['doctors'] as const,
    lists: () => ['doctors', 'list'] as const,
    list: (p: Params) => ['doctors', 'list', p] as const,
    detail: (id: string) => ['doctors', 'detail', id] as const,
    patients: (id: string, p: Params) => ['doctors', 'detail', id, 'patients', p] as const,
    patientsOf: (id: string) => ['doctors', 'detail', id, 'patients'] as const,
    facets: () => ['doctors', 'facets'] as const,
    options: (q: string, excludePatientId?: string) =>
      ['doctors', 'options', q, excludePatientId ?? null] as const,
  },
  patients: {
    all: ['patients'] as const,
    lists: () => ['patients', 'list'] as const,
    list: (p: Params) => ['patients', 'list', p] as const,
    detail: (id: string) => ['patients', 'detail', id] as const,
    assignments: (id: string) => ['patients', 'detail', id, 'assignments'] as const,
    options: (q: string, excludeDoctorId?: string) =>
      ['patients', 'options', q, excludeDoctorId ?? null] as const,
  },
  analytics: {
    all: ['analytics'] as const,
    summary: (p: Params) => ['analytics', 'summary', p] as const,
    trends: (p: Params) => ['analytics', 'trends', p] as const,
    perDoctor: (p: Params) => ['analytics', 'per-doctor', p] as const,
    distribution: (dimension: string) => ['analytics', 'distribution', dimension] as const,
  },
  audit: {
    all: ['audit'] as const,
    feed: (p: Params) => ['audit', 'feed', p] as const,
  },
  users: {
    all: ['users'] as const,
    list: (p: Params) => ['users', 'list', p] as const,
  },
};
