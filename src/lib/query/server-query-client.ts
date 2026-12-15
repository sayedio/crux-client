import 'server-only';
import { cache } from 'react';
import { makeQueryClient } from './query-client';

/** A QueryClient scoped to the current server request (React `cache` dedupes within a render). */
export const getServerQueryClient = cache(makeQueryClient);
