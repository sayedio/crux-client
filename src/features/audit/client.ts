import { clientFetcher } from '@/lib/api/client-fetcher';
import { createAuditApi } from './api';

/** Browser-side API instance (same-origin, CSRF aware, refreshes on 401). */
export const auditApi = createAuditApi(clientFetcher);
