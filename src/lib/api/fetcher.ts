import type { ApiErrorResponse, ApiSuccessResponse } from '@/shared';
import { ApiError } from './api-error';

export type QueryValue = string | number | boolean | null | undefined | readonly string[];

export interface FetchInit {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Record<string, QueryValue>;
  body?: unknown;
  signal?: AbortSignal | undefined;
}

export interface FetchResult<T, M> {
  data: T;
  meta: M;
  message: string;
  statusCode: number;
}

/** The one signature both the browser and the server implement, so feature APIs run in either place. */
export type Fetcher = <T = undefined, M = undefined>(
  path: string,
  init?: FetchInit,
) => Promise<FetchResult<T, M>>;

/**
 * Stable query string: drops empty values, joins arrays with commas and sorts keys so the same
 * filters always produce the same URL (and the same cache key).
 */
export function serializeQuery(query: FetchInit['query']): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const key of Object.keys(query).sort()) {
    const raw = query[key];
    if (raw === undefined || raw === null || raw === '') continue;
    if (Array.isArray(raw)) {
      if (raw.length === 0) continue;
      params.set(key, raw.join(','));
    } else {
      params.set(key, String(raw));
    }
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

/** Parses a response into the API envelope, throwing ApiError for failures. */
export async function parseEnvelope<T, M>(res: Response): Promise<FetchResult<T, M>> {
  const retryAfterHeader = res.headers.get('retry-after');
  const retryAfter = retryAfterHeader ? Number(retryAfterHeader) : undefined;

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new ApiError({
      statusCode: res.status,
      code: res.status >= 500 ? 'INTERNAL_ERROR' : 'NETWORK_ERROR',
      message:
        res.status >= 500
          ? 'The server had a problem. Try again in a moment.'
          : 'The server sent an unexpected response.',
      requestId: res.headers.get('x-request-id') ?? undefined,
    });
  }

  const envelope = body as Partial<ApiSuccessResponse<T, M>> & Partial<ApiErrorResponse>;
  if (envelope.success === false || !res.ok) {
    if (envelope.error)
      throw ApiError.fromEnvelope(
        envelope as ApiErrorResponse,
        Number.isFinite(retryAfter) ? retryAfter : undefined,
      );
    throw new ApiError({
      statusCode: res.status,
      code: 'INTERNAL_ERROR',
      message: 'The server sent an unexpected response.',
      requestId: res.headers.get('x-request-id') ?? undefined,
    });
  }

  return {
    data: envelope.data as T,
    meta: envelope.meta as M,
    message: envelope.message ?? '',
    statusCode: res.status,
  };
}
