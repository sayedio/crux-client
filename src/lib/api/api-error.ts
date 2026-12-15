import type { ApiErrorResponse, ErrorCode, ErrorDetail } from '@/shared';

/** Codes the client invents when no API envelope came back at all. */
export type ClientErrorCode = ErrorCode | 'NETWORK_ERROR';

/** A failed API call, normalized from the error envelope (or from a network failure). */
export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: ClientErrorCode;
  readonly details: ErrorDetail[];
  readonly requestId: string | undefined;
  /** Seconds from the Retry-After header, when the API sent one (rate limits, lockouts). */
  readonly retryAfter: number | undefined;

  constructor(init: {
    statusCode: number;
    code: ClientErrorCode;
    message: string;
    details?: ErrorDetail[] | undefined;
    requestId?: string | undefined;
    retryAfter?: number | undefined;
  }) {
    super(init.message);
    this.name = 'ApiError';
    this.statusCode = init.statusCode;
    this.code = init.code;
    this.details = init.details ?? [];
    this.requestId = init.requestId;
    this.retryAfter = init.retryAfter;
  }

  static fromEnvelope(body: ApiErrorResponse, retryAfter?: number): ApiError {
    return new ApiError({
      statusCode: body.statusCode,
      code: body.error.code,
      message: body.message,
      details: body.error.details,
      requestId: body.requestId,
      retryAfter,
    });
  }

  static network(): ApiError {
    return new ApiError({
      statusCode: 0,
      code: 'NETWORK_ERROR',
      message: 'Could not reach the server. Check your connection, then try again.',
    });
  }

  is(...codes: ClientErrorCode[]): boolean {
    return codes.includes(this.code);
  }

  /** Field-level messages keyed by field path, for mapping a 422 onto a form. */
  fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const d of this.details) {
      if (d.field && !(d.field in out)) out[d.field] = d.message;
    }
    return out;
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

/** Human text for any thrown value. */
export function errorMessage(e: unknown, fallback = 'Something went wrong. Try again.'): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error && e.message) return e.message;
  return fallback;
}
