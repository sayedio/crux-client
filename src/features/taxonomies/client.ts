import { clientFetcher } from '@/lib/api/client-fetcher';
import { createTaxonomiesApi } from './api';

/** Browser-side API instance (same-origin, CSRF aware, refreshes on 401). */
export const taxonomiesApi = createTaxonomiesApi(clientFetcher);
