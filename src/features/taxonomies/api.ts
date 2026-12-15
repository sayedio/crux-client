import type { Fetcher } from '@/lib/api/fetcher';
import type { CreateTaxonomyInput, TaxonomyDto, TaxonomyType, UpdateTaxonomyInput } from '@/shared';

export const createTaxonomiesApi = (f: Fetcher) => ({
  list: (type: TaxonomyType, includeInactive = false) =>
    f<TaxonomyDto[]>('/taxonomies', { query: { type, includeInactive: includeInactive || undefined } }),
  create: (body: CreateTaxonomyInput) => f<TaxonomyDto>('/taxonomies', { method: 'POST', body }),
  update: (id: string, body: UpdateTaxonomyInput) =>
    f<TaxonomyDto>(`/taxonomies/${id}`, { method: 'PATCH', body }),
  remove: (id: string) => f(`/taxonomies/${id}`, { method: 'DELETE' }),
});

export type TaxonomiesApi = ReturnType<typeof createTaxonomiesApi>;
