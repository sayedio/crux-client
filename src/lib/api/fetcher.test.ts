import { describe, expect, it } from 'vitest';
import { ApiError, errorMessage, isApiError } from './api-error';
import { parseEnvelope, serializeQuery } from './fetcher';

describe('serializeQuery', () => {
  it('drops empty values, joins arrays and sorts keys', () => {
    expect(serializeQuery({ b: 2, a: 'x', c: undefined, d: null, e: '', f: [] })).toBe('?a=x&b=2');
    expect(serializeQuery({ severity: ['HIGH', 'CRITICAL'], page: 1 })).toBe('?page=1&severity=HIGH%2CCRITICAL');
    expect(serializeQuery(undefined)).toBe('');
    expect(serializeQuery({})).toBe('');
  });

  it('keeps false and zero, which are real values', () => {
    expect(serializeQuery({ unassigned: false, minPatients: 0 })).toBe('?minPatients=0&unassigned=false');
  });
});

describe('parseEnvelope', () => {
  const json = (body: unknown, init?: ResponseInit) =>
    new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' }, ...init });

  it('returns data and meta from a success envelope', async () => {
    const res = await parseEnvelope<{ id: string }[], { pagination: { total: number } }>(
      json({
        success: true,
        statusCode: 200,
        message: 'OK',
        data: [{ id: 'a' }],
        meta: { pagination: { total: 1 } },
      }),
    );
    expect(res.data).toEqual([{ id: 'a' }]);
    expect(res.meta).toEqual({ pagination: { total: 1 } });
  });

  it('throws an ApiError carrying the code, details and request id', async () => {
    const body = {
      success: false,
      statusCode: 422,
      message: 'Check the highlighted fields',
      error: { code: 'VALIDATION_FAILED', details: [{ field: 'email', message: 'Enter a valid email' }] },
      requestId: 'req-1',
    };
    const error = await parseEnvelope(json(body, { status: 422 })).catch((e: unknown) => e);
    expect(isApiError(error)).toBe(true);
    const api = error as ApiError;
    expect(api.is('VALIDATION_FAILED')).toBe(true);
    expect(api.fieldErrors()).toEqual({ email: 'Enter a valid email' });
    expect(api.requestId).toBe('req-1');
  });

  it('turns a non-JSON server error into a calm message', async () => {
    const error = (await parseEnvelope(new Response('<html>', { status: 502 })).catch(
      (e: unknown) => e,
    )) as ApiError;
    expect(error.statusCode).toBe(502);
    expect(error.code).toBe('INTERNAL_ERROR');
    expect(errorMessage(error)).toMatch(/server had a problem/i);
  });

  it('reads Retry-After as seconds', async () => {
    const body = { success: false, statusCode: 429, message: 'Slow down', error: { code: 'RATE_LIMITED' } };
    const error = (await parseEnvelope(json(body, { status: 429, headers: { 'retry-after': '30' } })).catch(
      (e: unknown) => e,
    )) as ApiError;
    expect(error.retryAfter).toBe(30);
  });
});

describe('errorMessage', () => {
  it('handles ApiError, Error and unknown values', () => {
    expect(errorMessage(ApiError.network())).toMatch(/could not reach/i);
    expect(errorMessage(new Error('boom'))).toBe('boom');
    expect(errorMessage(42)).toBe('Something went wrong. Try again.');
    expect(errorMessage(undefined, 'Custom')).toBe('Custom');
  });
});
