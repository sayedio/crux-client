import 'server-only';
import { cookies, headers } from 'next/headers';
import { serverEnv } from '@/lib/env.server';
import { ApiError } from './api-error';
import { parseEnvelope, serializeQuery, type Fetcher } from './fetcher';

/**
 * Server-side fetcher: calls the API directly (not through the rewrite), forwarding the visitor's
 * cookies so the API authenticates them. It never refreshes tokens: `proxy.ts` and the
 * `/session/refresh` bridge guarantee a live access token before a page renders.
 */
export const serverFetcher: Fetcher = async (path, init = {}) => {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const method = init.method ?? 'GET';

  const requestHeaders: Record<string, string> = {
    Accept: 'application/json',
    Cookie: cookieStore.toString(),
  };
  const forwardedFor = headerStore.get('x-forwarded-for');
  if (forwardedFor) requestHeaders['X-Forwarded-For'] = forwardedFor;
  const requestId = headerStore.get('x-request-id');
  if (requestId) requestHeaders['X-Request-Id'] = requestId;
  if (init.body !== undefined) requestHeaders['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`${serverEnv.API_INTERNAL_URL}/api/v1${path}${serializeQuery(init.query)}`, {
      method,
      headers: requestHeaders,
      cache: 'no-store',
      ...(init.body !== undefined && { body: JSON.stringify(init.body) }),
      ...(init.signal && { signal: init.signal }),
    });
  } catch {
    throw ApiError.network();
  }
  return parseEnvelope(res);
};
