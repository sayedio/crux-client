import { ChevronRight, Gauge, Settings2, Stethoscope, UsersRound, type LucideIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import * as React from 'react';
import { cn } from '@/lib/cn';

type Zone = 'ink' | 'ceil' | 'scrub';

const tile: Record<Zone, string> = {
  ink: 'bg-surface text-ink border border-line shadow-card',
  ceil: 'bg-ceil-tint text-ceil',
  scrub: 'bg-scrub-tint text-scrub',
};
const bar: Record<Zone, string> = { ink: 'bg-ink', ceil: 'bg-ceil', scrub: 'bg-scrub' };
const zoneIcon: Record<Zone, LucideIcon> = { ink: Gauge, ceil: Stethoscope, scrub: UsersRound };

interface SignBandProps {
  zone: Zone;
  title: React.ReactNode;
  /** Small muted text beside the title, e.g. "124 doctors". */
  count?: React.ReactNode;
  /** One line under the title. */
  description?: React.ReactNode;
  /** Right-aligned actions. */
  actions?: React.ReactNode;
  /** A thin progress line in the zone color runs under the header while data refetches. */
  fetching?: boolean;
  /** Replaces the zone icon tile, e.g. an avatar on detail pages. */
  leading?: React.ReactNode;
  /** Parent page link shown above the title on detail pages. */
  parent?: { href: Route; label: string };
  /** Settings uses its own icon instead of the zone icon. */
  icon?: 'settings';
  /** Extra content under the title row (detail pages: code, tags, status). */
  children?: React.ReactNode;
  className?: string;
}

/**
 * The page header. Each zone keeps its color through a small icon tile, so people always know
 * which part of the app they are in, while the title itself stays quiet ink.
 */
export function SignBand({
  zone,
  title,
  count,
  description,
  actions,
  fetching,
  leading,
  parent,
  icon,
  children,
  className,
}: SignBandProps) {
  const Icon = icon === 'settings' ? Settings2 : zoneIcon[zone];
  return (
    <header className={cn('sign-band relative pb-1', className)}>
      {parent && (
        <nav aria-label="Breadcrumb" className="mb-3">
          <ol className="flex items-center gap-1 text-label text-ink-muted">
            <li>
              <Link
                href={parent.href}
                className="rounded-sm hover:text-ink hover:underline hover:underline-offset-4"
              >
                {parent.label}
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRight className="size-3.5 opacity-60" />
            </li>
            <li aria-current="page" className="max-w-[40ch] truncate text-ink">
              {title}
            </li>
          </ol>
        </nav>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 items-center gap-3.5">
          {leading ?? (
            <span
              aria-hidden
              className={cn('grid size-10 shrink-0 place-items-center rounded-[10px]', tile[zone])}
            >
              <Icon className="size-[19px]" strokeWidth={1.8} />
            </span>
          )}
          <div className="min-w-0">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <h1 className="truncate text-title-1 text-ink">{title}</h1>
              {count != null && (
                <p className="tnum rounded-full bg-surface-3/70 px-2 py-0.5 text-caption font-semibold text-ink-muted">
                  {count}
                </p>
              )}
            </div>
            {description && <p className="mt-0.5 text-body text-ink-muted">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children && <div className="mt-3">{children}</div>}
      <span aria-hidden className="absolute inset-x-0 -bottom-2 h-px overflow-hidden">
        {fetching && (
          <span
            className={cn('block h-full w-2/5', bar[zone])}
            style={{ animation: 'progress-line 1.1s var(--ease-out) infinite' }}
          />
        )}
      </span>
    </header>
  );
}
