import { queryOptions } from '@tanstack/react-query';
import { qk } from '@/lib/query/query-keys';
import type { TaxonomyType } from '@/shared';
import type { TaxonomiesApi } from './api';

export const taxonomyQuery = (api: TaxonomiesApi, type: TaxonomyType, includeInactive = false) =>
  queryOptions({
    queryKey: qk.taxonomies.list(type, includeInactive),
    queryFn: ({ signal: _signal }) => api.list(type, includeInactive).then((r) => r.data),
    staleTime: 5 * 60_000,
  });
