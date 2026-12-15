'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import * as React from 'react';
import { ChartPanel, ChartTable } from '@/components/charts/chart-panel';
import { Histogram } from '@/components/charts/histogram';
import { RankedBars } from '@/components/charts/ranked-bars';
import { SegmentedBar } from '@/components/charts/segmented-bar';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Skeleton } from '@/components/ui/skeleton';
import { Tag } from '@/components/ui/tag';
import { auditApi } from '@/features/audit/client';
import { auditFeedQuery } from '@/features/audit/queries';
import { patientsApi } from '@/features/patients/client';
import { patientListQuery } from '@/features/patients/queries';
import { formatDate, formatMonth, formatRelative } from '@/lib/format/date';
import { SEVERITY_LABELS } from '@/lib/format/labels';
import { describeChange, formatNumber, pluralize } from '@/lib/format/number';
import { withDoctorPrefix } from '@/lib/format/person';
import { asRoute } from '@/lib/routes';
import { SEVERITIES, type DistributionDto, type TrendMetric } from '@/shared';
import { analyticsApi } from './client';
import {
  RANGE_INTERVAL,
  RANGE_PREVIOUS,
  distributionQuery,
  patientsPerDoctorQuery,
  summaryQuery,
  trendsQuery,
  type DashboardRange,
} from './queries';

const TrendArea = dynamic(() => import('@/components/charts/trend-area'), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

interface RangeProps {
  range: DashboardRange;
  tz: string;
}

/** "Intake is up 8% on the previous 30 days". */
function changeSentence(subject: string, current: number, previous: number, range: DashboardRange): string {
  const change = describeChange(current, previous);
  const before = RANGE_PREVIOUS[range];
  if (change === 'the same as') return `${subject} is the same as ${before}`;
  if (change === 'up from none') return `${subject} is up from none in ${before}`;
  return `${subject} is ${change} on ${before}`;
}

/**
 * Keep the biggest named categories and fold the rest, plus the catch-all "Other" taxonomy entry,
 * into one honest bucket at the end.
 */
function foldTail(dist: DistributionDto, keep: number, tailLabel: string) {
  const isCatchAll = (key: string) => key === 'other';
  const named = dist.items.filter((i) => !isCatchAll(i.key)).sort((a, b) => b.count - a.count);
  const catchAll = dist.items.find((i) => isCatchAll(i.key));
  const head = named.slice(0, keep);
  const rest = [...named.slice(keep), ...(catchAll ? [catchAll] : [])];
  if (rest.length === 0) return head;
  const count = rest.reduce((n, i) => n + i.count, 0);
  const label = named.length > keep ? tailLabel : 'Other';
  return [...head, { key: '__tail', label, count, share: count / Math.max(1, dist.total) }];
}

const percent = (share: number): string => `${Math.round(share * 100)}%`;
const noDash = (label: string): string => label.replace(/\u2013/g, '-');

export function IntakePanel({ range, tz }: RangeProps) {
  const [metric, setMetric] = React.useState<TrendMetric>('patients');
  const [, startTransition] = React.useTransition();
  const { data: summary } = useSuspenseQuery(summaryQuery(analyticsApi, range, tz));
  const { data: trend } = useSuspenseQuery(trendsQuery(analyticsApi, metric, range, tz));
  const interval = RANGE_INTERVAL[range];

  const takeaway =
    metric === 'patients'
      ? changeSentence('Intake', summary.patients.newInRange, summary.patients.newPrevRange, range)
      : changeSentence('Doctor onboarding', summary.doctors.newInRange, summary.doctors.newPrevRange, range);

  return (
    <ChartPanel
      title={metric === 'patients' ? 'Patient intake' : 'Doctors onboarded'}
      takeaway={takeaway}
      height={280}
      controls={
        <SegmentedControl
          size="sm"
          aria-label="Series"
          value={metric}
          onValueChange={(m) => startTransition(() => setMetric(m))}
          options={[
            { value: 'patients', label: 'Patients' },
            { value: 'doctors', label: 'Doctors' },
          ]}
        />
      }
      table={
        <ChartTable
          caption={`New ${metric} per ${interval}`}
          columns={[interval === 'day' ? 'Day' : interval === 'week' ? 'Week of' : 'Month', 'New']}
          rows={trend.points.map((p) => [
            interval === 'month' ? formatMonth(p.bucket) : formatDate(p.bucket),
            p.count,
          ])}
        />
      }
    >
      <TrendArea points={trend.points} interval={interval} series={metric} />
    </ChartPanel>
  );
}

export function SeverityPanel() {
  const { data } = useSuspenseQuery(distributionQuery(analyticsApi, 'severity'));
  const byKey = new Map(data.items.map((i) => [i.key, i]));
  const segments = SEVERITIES.map((key) => {
    const item = byKey.get(key);
    return {
      key,
      label: SEVERITY_LABELS[key],
      value: item?.count ?? 0,
      share: item?.share ?? 0,
      color: `var(--sev-${key.toLowerCase()})`,
      href: `/patients?severity=${key}`,
    };
  });
  const urgent = (byKey.get('HIGH')?.count ?? 0) + (byKey.get('CRITICAL')?.count ?? 0);
  const urgentShare = data.total === 0 ? 0 : urgent / data.total;

  return (
    <ChartPanel
      title="Severity mix"
      takeaway={`${formatNumber(urgent)} patients (${percent(urgentShare)}) are high or critical`}
      height={280}
      table={
        <ChartTable
          caption="Patients by severity"
          columns={['Severity', 'Patients', 'Share']}
          rows={segments.map((s) => [s.label, s.value, percent(s.share)])}
        />
      }
    >
      <SegmentedBar segments={segments} unit="patients" />
    </ChartPanel>
  );
}

export function PerDoctorPanel() {
  const { data } = useSuspenseQuery(patientsPerDoctorQuery(analyticsApi, 10));
  const top = data.top[0];
  return (
    <ChartPanel
      title="Patients per doctor"
      takeaway={
        top
          ? `${withDoctorPrefix(top.doctor.name)} has the most, with ${pluralize(top.activePatientCount, 'patient')}`
          : 'No doctors yet'
      }
      height={480}
      table={
        <ChartTable
          caption="Doctors with the most patients"
          columns={['Doctor', 'Patients']}
          rows={data.top.map((d) => [withDoctorPrefix(d.doctor.name), d.activePatientCount])}
        />
      }
    >
      <RankedBars
        color="--chart-2"
        unit="patients"
        items={data.top.map((d) => ({
          key: d.doctor.id,
          label: withDoctorPrefix(d.doctor.name),
          sublabel: d.doctor.specialization.label,
          value: d.activePatientCount,
          href: `/doctors/${d.doctor.id}`,
        }))}
      />
    </ChartPanel>
  );
}

export function WorkloadPanel() {
  const { data } = useSuspenseQuery(patientsPerDoctorQuery(analyticsApi, 10));
  const heavy = data.distribution.find((b) => b.bucket === '51+')?.count ?? 0;
  const buckets = data.distribution.map((b) => ({ key: b.bucket, label: noDash(b.bucket), count: b.count }));
  return (
    <ChartPanel
      title="Doctor workload"
      takeaway={
        heavy === 0
          ? 'No doctor has more than 50 patients'
          : `${pluralize(heavy, 'doctor')} ${heavy === 1 ? 'cares' : 'care'} for more than 50 patients each`
      }
      height={480}
      table={
        <ChartTable
          caption="Doctors by number of patients"
          columns={['Patients per doctor', 'Doctors']}
          rows={buckets.map((b) => [b.label, b.count])}
        />
      }
    >
      <Histogram buckets={buckets} noun="doctors" unit="patients" />
    </ChartPanel>
  );
}

export function ConditionsPanel() {
  const { data } = useSuspenseQuery(distributionQuery(analyticsApi, 'condition'));
  const items = foldTail(data, 8, 'Other and less common');
  const top = items[0];
  return (
    <ChartPanel
      title="Conditions"
      takeaway={
        top ? `${top.label} is the most common, at ${percent(top.share)} of patients` : 'No patients yet'
      }
      height={430}
      table={
        <ChartTable
          caption="Patients by condition"
          columns={['Condition', 'Patients', 'Share']}
          rows={items.map((i) => [i.label, i.count, percent(i.share)])}
        />
      }
    >
      <RankedBars
        color="--chart-1"
        unit="patients"
        items={items.map((i) => ({
          key: i.key,
          label: i.label,
          value: i.count,
          href: i.key === '__tail' ? undefined : `/patients?condition=${encodeURIComponent(i.key)}`,
        }))}
      />
    </ChartPanel>
  );
}

export function SpecializationsPanel() {
  const { data } = useSuspenseQuery(distributionQuery(analyticsApi, 'specialization'));
  const items = foldTail(data, 8, 'Other and less common');
  const top = items[0];
  return (
    <ChartPanel
      title="Specializations"
      takeaway={top ? `${top.label} has the most doctors, with ${formatNumber(top.count)}` : 'No doctors yet'}
      height={430}
      table={
        <ChartTable
          caption="Doctors by specialization"
          columns={['Specialization', 'Doctors', 'Share']}
          rows={items.map((i) => [i.label, i.count, percent(i.share)])}
        />
      }
    >
      <RankedBars
        color="--chart-2"
        unit="doctors"
        items={items.map((i) => ({
          key: i.key,
          label: i.label,
          value: i.count,
          href: i.key === '__tail' ? undefined : `/doctors?specialization=${encodeURIComponent(i.key)}`,
        }))}
      />
    </ChartPanel>
  );
}

function FeedShell({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="panel flex h-full flex-col p-5 sm:p-6">
      <h2 className="text-title-3">{title}</h2>
      <p className="mt-0.5 mb-3 text-body text-ink-muted">{note}</p>
      {children}
    </section>
  );
}

const ENTITY_ROUTE: Record<string, string | undefined> = { DOCTOR: '/doctors', PATIENT: '/patients' };
const FEED_ENTITIES = new Set(['DOCTOR', 'PATIENT', 'ASSIGNMENT']);

/** Last eight changes to doctors, patients and assignments. Needs `audit:read`. */
export function ActivityPanel() {
  const { data } = useSuspenseQuery(auditFeedQuery(auditApi, { limit: 60 }));
  const entries = data.filter((e) => FEED_ENTITIES.has(e.entityType)).slice(0, 8);

  return (
    <FeedShell title="Recent activity" note="The latest changes to doctors and patients">
      {entries.length === 0 ? (
        <p className="py-6 text-body text-ink-muted">No changes to doctors or patients yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {entries.map((e) => {
            const base = ENTITY_ROUTE[e.entityType];
            const inner = (
              <>
                <span className="block text-body">{e.summary}</span>
                <span className="block text-caption text-ink-muted" suppressHydrationWarning>
                  {formatRelative(e.createdAt)}
                  {e.actor ? ` by ${e.actor.name}` : ''}
                </span>
              </>
            );
            return (
              <li key={e.id}>
                {base && e.entityId ? (
                  <Link
                    href={asRoute(`${base}/${e.entityId}`)}
                    className="-mx-2 block rounded-control px-2 py-2.5 hover:bg-surface-2"
                  >
                    {inner}
                  </Link>
                ) : (
                  <div className="py-2.5">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </FeedShell>
  );
}

/** For roles without `audit:read`: the eight newest patients instead. */
export function NewestPatientsPanel() {
  const { data } = useSuspenseQuery(
    patientListQuery(patientsApi, { sort: '-intakeDate', perPage: 8, page: 1 }),
  );
  return (
    <FeedShell title="Newest patients" note="The latest admissions">
      <ul className="flex flex-col divide-y divide-line">
        {data.data.map((p) => (
          <li key={p.id}>
            <Link
              href={asRoute(`/patients/${p.id}`)}
              className="-mx-2 flex items-center justify-between gap-3 rounded-control px-2 py-2.5 hover:bg-surface-2"
            >
              <span className="min-w-0">
                <span className="block truncate text-body font-semibold">{p.name}</span>
                <span className="block text-caption text-ink-muted">{formatDate(p.intakeDate)}</span>
              </span>
              <Tag zone="scrub">{p.condition.label}</Tag>
            </Link>
          </li>
        ))}
      </ul>
    </FeedShell>
  );
}
