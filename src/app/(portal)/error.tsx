'use client';

import { ErrorState } from '@/components/feedback/error-state';

export default function PortalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="panel">
      <ErrorState title="This page couldn't load" error={error} onRetry={reset} />
    </div>
  );
}
