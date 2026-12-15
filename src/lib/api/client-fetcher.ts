'use client';

import { markSignedIn, markSignedOut } from '@/lib/auth/session-marker';
import { ApiError } from './api-error';
import { parseEnvelope, serializeQuery, type Fetcher, type FetchInit, type FetchResult } from './fetcher';

const API_BASE = '/api/v1';
const CSRF_COOKIE = 'dt_csrf';
const CSRF_HEADER = 'X-CSRF-Token';
const UNSAFE = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const hit = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : undefined;
}

type ExpiredHandler = () => void;
let onSessionExpired: ExpiredHandler = () => {
  const here = window.location.pathname + window.location.search;
  // Hard navigation on purpose: it also throws away every in-memory cache.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/login?reason=expired&next=${encodeURIComponent(here)}`);
};

/** The session provider registers a router-based handler; the default is a hard redirect. */
export function setSessionExpiredHandler(handler: ExpiredHandler): void {
  onSessionExpired = handler;
}

async function rawSend(path: string, init: FetchInit): Promise<Response> {
  const method = init.method ?? 'GET';
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  if (UNSAFE.has(method)) {
    const token = readCookie(CSRF_COOKIE);
    if (token) headers[CSRF_HEADER] = token;
  }
  try {
    return await fetch(`${API_BASE}${path}${serializeQuery(init.query)}`, {
      method,
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
      ...(init.body !== undefined && { body: JSON.stringify(init.body) }),
      ...(init.signal && { signal: init.signal }),
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    throw ApiError.network();
  }
}

/** Makes sure the double-submit CSRF cookie exists before an unsafe request. */
export async function ensureCsrf(force = false): Promise<void> {
  if (!force && readCookie(CSRF_COOKIE)) return;
  const res = await rawSend('/auth/csrf', {});
  await parseEnvelope(res);
}

let inflightRefresh: Promise<void> | null = null;

/**
 * Refreshes the session. Single-flight inside a tab, and serialized across tabs with the Web Locks API
 * so two tabs never rotate the refresh token at once.
 */
export function refreshSession(): Promise<void> {
  inflightRefresh ??= runRefresh().finally(() => {
    inflightRefresh = null;
  });
  return inflightRefresh;
}

async function runRefresh(): Promise<void> {
  const exec = async (): Promise<void> => {
    await ensureCsrf();
    const res = await rawSend('/auth/refresh', { method: 'POST' });
    try {
      await parseEnvelope(res);
      markSignedIn();
    } catch (e) {
      // Another tab refreshed a moment ago: the cookies are already fresh.
      if (e instanceof ApiError && e.is('AUTH_REFRESH_RACE')) {
        markSignedIn();
        return;
      }
      throw e;
    }
  };

  try {
    if ('locks' in navigator) await navigator.locks.request('dt-refresh', exec);
    else await exec();
  } catch (e) {
    if (e instanceof ApiError && e.statusCode >= 400 && e.statusCode < 500) {
      markSignedOut();
      onSessionExpired();
    }
    throw e;
  }
}

const NO_REFRESH = ['/auth/login', '/auth/refresh', '/auth/csrf', '/auth/logout'];

async function execute<T, M>(path: string, init: FetchInit, retried: boolean): Promise<FetchResult<T, M>> {
  const method = init.method ?? 'GET';
  if (UNSAFE.has(method)) await ensureCsrf();

  const res = await rawSend(path, init);
  try {
    return await parseEnvelope<T, M>(res);
  } catch (e) {
    if (!(e instanceof ApiError) || retried) throw e;

    // Expired or missing access cookie: refresh once, then replay the original request.
    if (e.statusCode === 401 && e.is('AUTH_TOKEN_EXPIRED', 'AUTH_REQUIRED') && !NO_REFRESH.includes(path)) {
      await refreshSession();
      return execute<T, M>(path, init, true);
    }
    // The CSRF cookie rotated or lapsed: fetch a new one and replay.
    if (e.is('CSRF_INVALID') && UNSAFE.has(method)) {
      await ensureCsrf(true);
      return execute<T, M>(path, init, true);
    }
    throw e;
  }
}

export const clientFetcher: Fetcher = (path, init = {}) => execute(path, init, false);
