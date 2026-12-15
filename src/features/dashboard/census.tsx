'use client';

import { TZDate } from '@date-fns/tz';
import { useSuspenseQuery } from '@tanstack/react-query';
import Link from 'next/link';
import * as React from 'react';
import { cn } from '@/lib/cn';
import { toLocalDateString } from '@/lib/format/date';
import { describeChange, formatNumber } from '@/lib/format/number';
import { asRoute } from '@/lib/routes';
import { analyticsApi } from './client';
import { CountUp } from './count-up';
import { RANGE_PHRASES, RANGE_PREVIOUS, rangeBounds, summaryQuery, type DashboardRange } from './queries';

function Figure({
  value,
  href,
  tone,
  children,
}: {
  value: number;
  href: string;
  tone: 'ceil' | 'scrub' | 'ink';
  children?: React.ReactNode;
}) {
  return (
    <Link
      href={asRoute(href)}
      className={cn(
        'inline-flex items-baseline gap-2 rounded-control font-extrabold underline decoration-line-strong decoration-2 underline-offset-[6px] hover:decoration-current',
        tone === 'ceil' && 'text-ceil',
        tone === 'scrub' && 'text-scrub',
      )}
    >
      <CountUp value={value} />
      {children}
    </Link>
  );
}

/** The dashboard headline, written as sentences. Every number is a link to the list behind it. */
export function Census({ range, tz }: { range: DashboardRange; tz: string }) {
  const { data: s } = useSuspenseQuery(summaryQuery(analyticsApi, range, tz));
  const from = toLocalDateString(new TZDate(rangeBounds(range, tz).from, tz));

  const doctors = s.doctors.total;
  const patients = s.patients.total;
  const change = describeChange(s.patients.newInRange, s.patients.newPrevRange);
  const comparison =
    change === 'the same as'
      ? `the same as ${RANGE_PREVIOUS[range]}`
      : change === 'up from none'
        ? `up from none in ${RANGE_PREVIOUS[range]}`
        : `${change} on ${RANGE_PREVIOUS[range]}`;

  return (
    <section aria-label="Census" className="panel px-6 py-7 sm:px-8 sm:py-8">
      <p className="text-census text-balance">
        <Figure value={doctors} href="/doctors" tone="ceil" />
        <span> {doctors === 1 ? 'doctor is' : 'doctors are'} caring for </span>
        <Figure value={patients} href="/patients" tone="scrub" />
        <span> {patients === 1 ? 'patient' : 'patients'}.</span>
      </p>
      <p className="mt-2 text-census text-balance">
        <Figure value={s.patients.critical} href="/patients?severity=CRITICAL" tone="ink" />
        <span> {s.patients.critical === 1 ? 'is' : 'are'} critical, and </span>
        <Figure value={s.patients.unassigned} href="/patients?unassigned=true" tone="ink" />
        <span> {s.patients.unassigned === 1 ? 'has' : 'have'} no doctor yet.</span>
      </p>
      <p className="mt-4 text-body-lg text-ink-muted">
        <Link
          href={asRoute(`/patients?from=${from}`)}
          className="tnum rounded-control font-semibold text-ink underline decoration-line-strong decoration-2 underline-offset-4 hover:decoration-current"
        >
          {formatNumber(s.patients.newInRange)} new {s.patients.newInRange === 1 ? 'patient' : 'patients'}
        </Link>{' '}
        in {RANGE_PHRASES[range]}, {comparison}.
      </p>
    </section>
  );
}
