'use client';

import { Check, Copy, TriangleAlert } from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/cn';

interface ErrorStateProps {
  /** What failed, in the user's terms, e.g. "Couldn't load patients". */
  title?: string;
  error?: unknown;
  onRetry?: () => void;
  className?: string;
  compact?: boolean;
}

/** Inline error for one region. Says what failed, offers a retry and the request ID for support. */
export function ErrorState({
  title = "Couldn't load this",
  error,
  onRetry,
  className,
  compact,
}: ErrorStateProps) {
  const [copied, setCopied] = React.useState(false);
  const requestId = error instanceof ApiError ? error.requestId : undefined;
  const detail =
    error instanceof ApiError && error.code !== 'NETWORK_ERROR'
      ? error.message
      : 'Check your connection, then try again.';

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center text-center',
        compact ? 'px-4 py-8' : 'px-6 py-14',
        className,
      )}
    >
      <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-danger-tint text-danger">
        <TriangleAlert className="size-5" strokeWidth={1.75} aria-hidden />
      </span>
      <h2 className="text-title-3">{title}</h2>
      <p className="mt-1 max-w-md text-body text-ink-muted">{detail}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
      {requestId && (
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(requestId).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            });
          }}
          className="mt-3 inline-flex items-center gap-1.5 rounded-control px-2 py-1 text-caption text-ink-muted hover:bg-surface-2 hover:text-ink"
        >
          Request ID: {requestId.slice(0, 8)}
          {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
          <span className="sr-only">{copied ? 'Copied' : 'Copy request ID'}</span>
        </button>
      )}
    </div>
  );
}
