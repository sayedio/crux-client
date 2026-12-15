'use client';

import { TZDate } from '@date-fns/tz';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { cn } from '@/lib/cn';
import { toLocalDateString } from '@/lib/format/date';
import { formatNumber, percentChange } from '@/lib/format/number';
import { asRoute } from '@/lib/routes';
import { analyticsApi } from './client';
import { CountUp } from './count-up';
import {
  RANGE_PHRASES,
  RANGE_PREVIOUS,
  rangeBounds,
  summaryQuery,
  trendsQuery,
  type DashboardRange,
} from './queries';

type Tone = 'ceil' | 'scrub' | 'danger' | 'warn';

const dotTone: Record<Tone, string> = {
  ceil: 'bg-ceil',
  scrub: 'bg-scrub',
  danger: 'bg-sev-critical',
  warn: 'bg-sev-moderate',
};

/** A change chip: arrow plus percent, colored by direction only when the direction means something. */
function Delta({ current, previous, label }: { current: number; previous: number; label: string }) {
  const change = percentChange(current, previous);
  if (change === undefined) return <span className="text-caption text-ink-muted">New {label}</span>;
  const rounded = Math.round(change);
  const Icon = rounded > 0 ? ArrowUpRight : rounded < 0 ? ArrowDownRight : Minus;
  return (
    <span
      className={cn(
        'tnum inline-flex h-5 items-center gap-0.5 rounded-full px-1.5 text-caption font-semibold',
        rounded > 0 && 'bg-scrub-tint text-scrub',
        rounded < 0 && 'bg-surface-3 text-ink-muted',
        rounded === 0 && 'bg-surface-3 text-ink-muted',
      )}
      title={`${rounded > 0 ? 'Up' : rounded < 0 ? 'Down' : 'No change'} ${Math.abs(rounded)}% on ${label}`}
    >
      <Icon className="size-3" aria-hidden />
      {Math.abs(rounded)}%<span className="sr-only"> on {label}</span>
    </span>
  );
}

/** A 2px line of the intake trend, drawn with plain SVG so it costs nothing to render. */
function Sparkline({ values, className }: { values: number[]; className?: string }) {
  if (values.length < 2) return null;
  const w = 120;
  const h = 32;
  const max = Math.max(1, ...values);
  const step = w / (values.length - 1);
  const pts = values.map((v, i) => [i * step, h - 2 - (v / max) * (h - 4)] as const);
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1]!;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn('h-8 w-[120px] overflow-visible', className)} aria-hidden>
      <path d={`${line} L${w} ${h} L0 ${h} Z`} fill="var(--chart-1)" opacity={0.1} />
      <path d={line} fill="none" stroke="var(--chart-1)" strokeWidth={1.75} strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r={3} fill="var(--chart-1)" stroke="var(--surface)" strokeWidth={2} />
    </svg>
  );
}

function Stat({
  label,
  tone,
  value,
  href,
  foot,
  aside,
}: {
  label: string;
  tone: Tone;
  value: number;
  href: string;
  foot: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <Link
      href={asRoute(href)}
      className="group relative flex min-w-0 flex-col gap-2.5 bg-surface p-4 transition-colors duration-[120ms] hover:bg-surface-2 sm:gap-3 sm:p-5"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-label text-ink-muted">
          <span aria-hidden className={cn('size-2 rounded-full', dotTone[tone])} />
          {label}
        </span>
        <ArrowRight
          className="size-4 -translate-x-1 text-ink-muted opacity-0 transition-[opacity,transform] duration-150 group-hover:translate-x-0 group-hover:opacity-100"
          aria-hidden
        />
      </span>
      <span className="flex items-end justify-between gap-3">
        <span className="text-figure text-ink">
          <CountUp value={value} />
        </span>
        {aside}
      </span>
      <span className="flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-caption text-ink-muted">
        {foot}
      </span>
    </Link>
  );
}

/**
 * The dashboard headline: four live totals in one strip. Every figure links to the list it counts,
 * and the patient total carries the intake trend for the selected range.
 */
export function Census({ range, tz }: { range: DashboardRange; tz: string }) {
  const { data: s } = useSuspenseQuery(summaryQuery(analyticsApi, range, tz));
  const { data: trend } = useSuspenseQuery(trendsQuery(analyticsApi, 'patients', range, tz));
  const from = toLocalDateString(new TZDate(rangeBounds(range, tz).from, tz));
  const share = (n: number) => (s.patients.total === 0 ? 0 : (n / s.patients.total) * 100);
  const pct = (n: number) => `${share(n) < 10 ? share(n).toFixed(1) : Math.round(share(n))}%`;

  return (
    <section
      aria-label="Totals"
      className="panel grid grid-cols-2 gap-px overflow-hidden bg-line xl:grid-cols-4"
    >
      <Stat
        label="Doctors"
        tone="ceil"
        value={s.doctors.total}
        href="/doctors"
        foot={
          <>
            <span>
              <span className="tnum font-semibold text-ink">{formatNumber(s.doctors.active)}</span> active
            </span>
            {s.doctors.onLeave > 0 && (
              <span>
                <span className="tnum font-semibold text-ink">{formatNumber(s.doctors.onLeave)}</span> on
                leave
              </span>
            )}
          </>
        }
      />
      <Stat
        label="Patients"
        tone="scrub"
        value={s.patients.total}
        href={`/patients?from=${from}`}
        aside={<Sparkline values={trend.points.map((p) => p.count)} className="mb-1 hidden sm:block" />}
        foot={
          <>
            <span>
              <span className="tnum font-semibold text-ink">{formatNumber(s.patients.newInRange)}</span> new
              in {RANGE_PHRASES[range]}
            </span>
            <Delta
              current={s.patients.newInRange}
              previous={s.patients.newPrevRange}
              label={RANGE_PREVIOUS[range]}
            />
          </>
        }
      />
      <Stat
        label="Critical"
        tone="danger"
        value={s.patients.critical}
        href="/patients?severity=CRITICAL"
        foot={<span>{pct(s.patients.critical)} of all patients need close attention</span>}
      />
      <Stat
        label="Without a doctor"
        tone="warn"
        value={s.patients.unassigned}
        href="/patients?unassigned=true"
        foot={
          s.patients.unassigned === 0 ? (
            <span>Every patient has a doctor</span>
          ) : (
            <span>{pct(s.patients.unassigned)} of patients are waiting to be assigned</span>
          )
        }
      />
    </section>
  );
}
