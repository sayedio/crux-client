'use client';

import { QueryErrorResetBoundary } from '@tanstack/react-query';
import * as React from 'react';
import { ErrorState } from '@/components/feedback/error-state';
import { PanelSkeleton } from '@/components/feedback/skeletons';

interface BoundaryProps {
  title: string;
  onReset: () => void;
  children: React.ReactNode;
}

class ErrorCatcher extends React.Component<BoundaryProps, { error: unknown; failed: boolean }> {
  override state = { error: undefined as unknown, failed: false };

  static getDerivedStateFromError(error: unknown) {
    return { error, failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="panel flex h-full items-center justify-center">
        <ErrorState
          compact
          title={`Couldn't load ${this.props.title.toLowerCase()}`}
          error={this.state.error}
          onRetry={() => {
            this.props.onReset();
            this.setState({ error: undefined, failed: false });
          }}
        />
      </section>
    );
  }
}

/**
 * One dashboard panel: its own loading skeleton and its own error state, so a single failing
 * request never blanks the page.
 */
export function Panel({
  title,
  height,
  className,
  children,
}: {
  title: string;
  height: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <QueryErrorResetBoundary>
        {({ reset }) => (
          <ErrorCatcher title={title} onReset={reset}>
            <React.Suspense fallback={<PanelSkeleton height={height} className="h-full" />}>
              {children}
            </React.Suspense>
          </ErrorCatcher>
        )}
      </QueryErrorResetBoundary>
    </div>
  );
}
