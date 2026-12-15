'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import { Link2, Stethoscope, UsersRound } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import * as React from 'react';
import { ChartFigures, ChartPanel, ChartTable } from '@/components/charts/chart-panel';
import { Histogram } from '@/components/charts/histogram';
import { Avatar } from '@/components/ui/avatar';
import { buttonVariants } from '@/components/ui/button';
import { RankedBars } from '@/components/charts/ranked-bars';
import { SegmentedBar } from '@/components/charts/segmented-bar';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Skeleton } from '@/components/ui/skeleton';
import { Tag } from '@/components/ui/tag';
import { auditApi } from '@/features/audit/client';
import { auditFeedQuery } from '@/features/audit/queries';
import { patientsApi } from '@/features/patients/client';
import { patientListQuery } from '@/features/patients/queries';
import { formatDate, formatMonth, formatRelative, formatShortDate } from '@/lib/format/date';
import { CARE_STATUS_LABELS, SEVERITY_LABELS } from '@/lib/format/labels';
import { describeChange, formatDecimal, formatNumber, pluralize } from '@/lib/format/number';
import { withDoctorPrefix } from '@/lib/format/person';
import { cn } from '@/lib/cn';
import { asRoute } from '@/lib/routes';
import { CARE_STATUSES, SEVERITIES, type DistributionDto, type TrendMetric } from '@/shared';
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

  const total = trend.points.reduce((n, p) => n + p.count, 0);
  const average = trend.points.length ? total / trend.points.length : 0;
  const peak = trend.points.reduce<(typeof trend.points)[number] | undefined>(
    (best, p) => (!best || p.count > best.count ? p : best),
    undefined,
  );
  const per = interval === 'day' ? 'day' : interval === 'week' ? 'week' : 'month';
  const peakLabel = peak
    ? interval === 'month'
      ? formatMonth(peak.bucket)
      : interval === 'week'
        ? `week of ${formatShortDate(peak.bucket)}`
        : formatShortDate(peak.bucket)
    : '';

  return (
    <ChartPanel
      title={metric === 'patients' ? 'Patient intake' : 'Doctors onboarded'}
      takeaway={takeaway}
      height={236}
      summary={
        <ChartFigures
          items={[
            { label: `New ${metric}`, value: formatNumber(total) },
            { label: `Average per ${per}`, value: formatDecimal(average) },
            {
              label: peak && peak.count > 0 ? `Busiest, ${peakLabel}` : 'Busiest',
              value: formatNumber(peak?.count ?? 0),
            },
          ]}
        />
      }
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
      height={320}
      compactHeight={258}
      table={
        <ChartTable
          caption="Patients by severity"
          columns={['Severity', 'Patients', 'Share']}
          rows={segments.map((s) => [s.label, s.value, percent(s.share)])}
        />
      }
    >
      <div className="flex h-full flex-col">
        <SegmentedBar segments={segments} unit="patients" />
        <Link
          href={asRoute('/patients?severity=HIGH,CRITICAL')}
          className={cn(buttonVariants({ variant: 'secondary', size: 'md' }), 'mt-auto w-full')}
        >
          Review high and critical patients
        </Link>
      </div>
    </ChartPanel>
  );
}

export function PerDoctorPanel({ range, tz }: RangeProps) {
  const { data } = useSuspenseQuery(patientsPerDoctorQuery(analyticsApi, 10));
  const { data: summary } = useSuspenseQuery(summaryQuery(analyticsApi, range, tz));
  const average = summary.assignments.avgPatientsPerDoctor;
  const top = data.top[0];
  const ratio = top && average > 0 ? top.activePatientCount / average : 0;
  return (
    <ChartPanel
      title="Caseload by doctor"
      takeaway={
        top
          ? ratio >= 1.15
            ? `${withDoctorPrefix(top.doctor.name)} carries ${formatDecimal(ratio)} times the average caseload`
            : `${withDoctorPrefix(top.doctor.name)} has the most, with ${pluralize(top.activePatientCount, 'patient')}`
          : 'No doctors yet'
      }
      height={420}
      table={
        <ChartTable
          caption="Doctors with the most patients"
          columns={['Doctor', 'Specialization', 'Patients']}
          rows={data.top.map((d) => [
            withDoctorPrefix(d.doctor.name),
            d.doctor.specialization.label,
            d.activePatientCount,
          ])}
        />
      }
    >
      <RankedBars
        color="--chart-2"
        unit="patients"
        reference={
          average > 0
            ? {
                value: average,
                label: `Dashed line: the average of ${formatDecimal(average)} patients per active doctor`,
              }
            : undefined
        }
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

const CARE_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)'] as const;

/** Who the patients are: care status as one split bar, then age groups as columns. */
export function ProfilePanel() {
  const { data: care } = useSuspenseQuery(distributionQuery(analyticsApi, 'careStatus'));
  const { data: age } = useSuspenseQuery(distributionQuery(analyticsApi, 'ageGroup'));
  const byKey = new Map(care.items.map((i) => [i.key, i]));
  const statuses = CARE_STATUSES.map((key, i) => ({
    key,
    label: CARE_STATUS_LABELS[key],
    count: byKey.get(key)?.count ?? 0,
    share: byKey.get(key)?.share ?? 0,
    color: CARE_COLORS[i] ?? 'var(--chart-1)',
  }));
  const buckets = age.items.map((b) => ({ key: b.key, label: noDash(b.label), count: b.count }));
  const biggestAge = [...buckets].sort((a, b) => b.count - a.count)[0];
  const biggestCare = [...statuses].sort((a, b) => b.count - a.count)[0];

  return (
    <ChartPanel
      title="Patient profile"
      takeaway={
        biggestCare && biggestAge && biggestCare.count > 0
          ? `${percent(biggestCare.share)} are ${biggestCare.label.toLowerCase()}, and ${biggestAge.label} is the largest age group`
          : 'No patients yet'
      }
      height={420}
      table={
        <ChartTable
          caption="Patients by care status and age group"
          columns={['Group', 'Patients', 'Share']}
          rows={[
            ...statuses.map((st) => [st.label, st.count, percent(st.share)]),
            ...age.items.map((b) => [`Age ${noDash(b.label)}`, b.count, percent(b.share)]),
          ]}
        />
      }
    >
      <div className="flex h-full flex-col">
        <h3 className="text-label text-ink">Care status</h3>
        <div
          role="img"
          aria-label={statuses.map((st) => `${st.label}: ${formatNumber(st.count)} patients`).join(', ')}
          className="mt-2.5 flex h-2.5 shrink-0 gap-[2px] overflow-hidden rounded-full"
        >
          {statuses
            .filter((st) => st.count > 0)
            .map((st) => (
              <span key={st.key} style={{ flex: `${st.count} 1 0`, backgroundColor: st.color }} />
            ))}
        </div>
        <ul className="mt-3 grid shrink-0 grid-cols-3 gap-2">
          {statuses.map((st) => (
            <li key={st.key}>
              <Link
                href={asRoute(`/patients?careStatus=${st.key}`)}
                className="-mx-1.5 block rounded-[7px] px-1.5 py-1 transition-colors hover:bg-surface-2"
              >
                <span className="flex items-center gap-1.5 text-caption text-ink-muted">
                  <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: st.color }} />
                  {st.label}
                </span>
                <span className="tnum text-label text-ink">{formatNumber(st.count)}</span>
                <span className="tnum ms-1.5 text-caption text-ink-muted">{percent(st.share)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <h3 className="mt-6 shrink-0 text-label text-ink">Age</h3>
        <div className="mt-3 min-h-0 flex-1">
          <Histogram buckets={buckets} noun="patients" unit="years old" color="--chart-1" />
        </div>
      </div>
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
      height={392}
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
      height={392}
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
    <section aria-label={title} className="panel flex h-full flex-col p-5">
      <h2 className="text-title-3">{title}</h2>
      <p className="mt-0.5 mb-3 text-label font-normal text-ink-muted">{note}</p>
      {children}
    </section>
  );
}

const ENTITY_ROUTE: Record<string, string | undefined> = { DOCTOR: '/doctors', PATIENT: '/patients' };
const FEED_ENTITIES = new Set(['DOCTOR', 'PATIENT', 'ASSIGNMENT']);
const ENTITY_STYLE: Record<string, { icon: typeof Stethoscope; tile: string }> = {
  DOCTOR: { icon: Stethoscope, tile: 'bg-ceil-tint text-ceil' },
  PATIENT: { icon: UsersRound, tile: 'bg-scrub-tint text-scrub' },
  ASSIGNMENT: { icon: Link2, tile: 'bg-surface-3 text-ink' },
};

/** Last seven changes to doctors, patients and assignments, as a timeline. Needs `audit:read`. */
export function ActivityPanel() {
  const { data } = useSuspenseQuery(auditFeedQuery(auditApi, { limit: 60 }));
  const entries = data.filter((e) => FEED_ENTITIES.has(e.entityType)).slice(0, 7);

  return (
    <FeedShell title="Recent activity" note="The latest changes to doctors and patients">
      {entries.length === 0 ? (
        <p className="py-6 text-body text-ink-muted">No changes to doctors or patients yet.</p>
      ) : (
        <ol className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          {entries.map((e, i) => {
            const base = ENTITY_ROUTE[e.entityType];
            const style = ENTITY_STYLE[e.entityType] ?? ENTITY_STYLE['ASSIGNMENT']!;
            const Icon = style.icon;
            const inner = (
              <>
                <span className="relative flex flex-col items-center">
                  <span
                    aria-hidden
                    className={cn('z-[1] grid size-7 place-items-center rounded-full', style.tile)}
                  >
                    <Icon className="size-3.5" strokeWidth={2} />
                  </span>
                  {i < entries.length - 1 && (
                    <span aria-hidden className="absolute top-7 -bottom-3 w-px bg-line" />
                  )}
                </span>
                <span className="min-w-0 flex-1 pb-3">
                  <span className="line-clamp-2 text-body leading-5">{e.summary}</span>
                  <span
                    className="mt-0.5 flex items-center gap-1.5 text-caption text-ink-muted"
                    suppressHydrationWarning
                  >
                    {e.actor && (
                      <Avatar name={e.actor.name} zone="ink" size="xs" className="size-4 text-[8px]" />
                    )}
                    {formatRelative(e.createdAt)}
                    {e.actor ? ` by ${e.actor.name}` : ''}
                  </span>
                </span>
              </>
            );
            return (
              <li key={e.id}>
                {base && e.entityId ? (
                  <Link
                    href={asRoute(`${base}/${e.entityId}`)}
                    className="-mx-2 flex gap-3 rounded-[8px] px-2 pt-1.5 transition-colors hover:bg-surface-2"
                  >
                    {inner}
                  </Link>
                ) : (
                  <div className="flex gap-3 pt-1.5">{inner}</div>
                )}
              </li>
            );
          })}
        </ol>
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
