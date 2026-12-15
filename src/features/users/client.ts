import { clientFetcher } from '@/lib/api/client-fetcher';
import { createUsersApi } from './api';

/** Browser-side API instance (same-origin, CSRF aware, refreshes on 401). */
export const usersApi = createUsersApi(clientFetcher);
