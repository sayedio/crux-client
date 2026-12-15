import * as React from 'react';
import { cn } from '@/lib/cn';

type Zone = 'ink' | 'ceil' | 'scrub';

const surface: Record<Zone, string> = {
  ink: 'bg-surface-2',
  ceil: 'bg-ceil-tint',
  scrub: 'bg-scrub-tint',
};
const stripe: Record<Zone, string> = { ink: 'bg-ink', ceil: 'bg-ceil', scrub: 'bg-scrub' };
const heading: Record<Zone, string> = { ink: 'text-ink', ceil: 'text-ceil', scrub: 'text-scrub' };

interface SignBandProps {
  zone: Zone;
  title: React.ReactNode;
  /** Small muted text beside the title, e.g. "124 doctors". */
  count?: React.ReactNode;
  /** Right-aligned actions. */
  actions?: React.ReactNode;
  /** A 2px progress line in the zone color runs along the bottom while data refetches. */
  fetching?: boolean;
  /** Extra content under the title row (detail pages: code, tags, status). */
  children?: React.ReactNode;
  className?: string;
}

/**
 * The sign band: every page header is a hospital sign plate with a solid zone stripe on its left edge
 * and the page name set large. It is the one bold element on each page; everything else stays quiet.
 */
export function SignBand({ zone, title, count, actions, fetching, children, className }: SignBandProps) {
  return (
    <header
      className={cn(
        'sign-band relative overflow-hidden rounded-panel py-4 pe-4 ps-7 sm:pe-5 sm:ps-8 md:min-h-[76px]',
        surface[zone],
        className,
      )}
    >
      <span aria-hidden className={cn('absolute inset-y-0 start-0 w-1.5', stripe[zone])} />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3.5 gap-y-1">
          <h1 className={cn('text-title-1', heading[zone])}>{title}</h1>
          {count != null && <p className="tnum text-body text-ink-muted">{count}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children && <div className="mt-2">{children}</div>}
      {fetching && (
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden">
          <span
            className={cn('block h-full w-2/5', stripe[zone])}
            style={{ animation: 'progress-line 1.1s var(--ease-out) infinite' }}
          />
        </span>
      )}
    </header>
  );
}
