'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronDown,
  Eye,
  Mail,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserMinus,
  UserPlus,
  UsersRound,
} from 'lucide-react';
import { parseAsStringLiteral, useQueryState, useQueryStates } from 'nuqs';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { DataTable, RowLink, type ColumnDef, type RowAction } from '@/components/data/data-table';
import { FilterBar } from '@/components/data/filter-bar';
import { dateRangeFilter, multiFilter } from '@/components/data/filters';
import { Pagination } from '@/components/data/pagination';
import { ConfirmDialog } from '@/components/feedback/confirm-dialog';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { SignBand } from '@/components/layout/sign-band';
import { Avatar } from '@/components/ui/avatar';
import { Button, IconButton } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SeverityMeter } from '@/components/ui/severity-meter';
import { StatusDot } from '@/components/ui/status-dot';
import { Tag } from '@/components/ui/tag';
import { analyticsApi } from '@/features/dashboard/client';
import { summaryQuery } from '@/features/dashboard/queries';
import { useCan } from '@/features/auth/session-provider';
import { NameCell } from '@/features/doctors/doctor-cells';
import { PatientSheet } from '@/features/patients/patient-sheet';
import { patientsApi } from '@/features/patients/client';
import { patientDetailQuery } from '@/features/patients/queries';
import { taxonomiesApi } from '@/features/taxonomies/client';
import { taxonomyQuery } from '@/features/taxonomies/queries';
import { cn } from '@/lib/cn';
import { CARE_STATUS_LABELS, SEVERITY_LABELS, toOptions } from '@/lib/format/labels';
import { pluralize } from '@/lib/format/number';
import { withDoctorPrefix } from '@/lib/format/person';
import { formatPhone, telHref } from '@/lib/format/phone';
import { DateText } from '@/lib/format/time';
import { asRoute } from '@/lib/routes';
import { PATIENT_SORTS, SEVERITIES, type PatientListItemDto, type PatientSort } from '@/shared';
import { AddExistingPatientDialog } from './add-existing-patient';
import { doctorsApi } from './client';
import { DoctorSheet } from './doctor-sheet';
import { useDeleteDoctor, useUnlinkPatient } from './mutations';
import { doctorDetailQuery, doctorPatientsQuery } from './queries';
import { rosterSearchParams, toRosterParams } from './roster-params';

const SORT_LABELS: Record<PatientSort, string> = {
  '-intakeDate': 'Newest intake',
  intakeDate: 'Oldest intake',
  name: 'Name A to Z',
  '-name': 'Name Z to A',
};
const SORT_OPTIONS = PATIENT_SORTS.map((value) => ({ value, label: SORT_LABELS[value] }));

const sheetParser = parseAsStringLiteral(['edit', 'new-patient'] as const);

export function DoctorDetailView({ doctorId, tz }: { doctorId: string; tz: string }) {
  const can = useCan();
  const router = useRouter();
  const qc = useQueryClient();
  const [sheet, setSheet] = useQueryState('sheet', sheetParser);
  const [url, setUrl] = useQueryStates(rosterSearchParams, { history: 'push' });

  const detail = useQuery(doctorDetailQuery(doctorsApi, doctorId));
  const roster = useQuery(doctorPatientsQuery(doctorsApi, doctorId, toRosterParams(url, tz)));
  const conditions = useQuery(taxonomyQuery(taxonomiesApi, 'CONDITION'));
  const summary = useQuery(summaryQuery(analyticsApi, '30d', tz));

  const [linkOpen, setLinkOpen] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [blocked, setBlocked] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const rosterRef = React.useRef<HTMLElement>(null);

  const doctor = detail.data;
  const deleteDoctor = useDeleteDoctor({
    onDeleted: () => router.replace('/doctors'),
    onHasPatients: () => {
      setConfirmDelete(false);
      setBlocked(true);
    },
  });
  const unlink = useUnlinkPatient(doctorId, doctor?.name ?? 'the doctor');

  const setFilters = (next: Partial<Parameters<typeof setUrl>[0] & object>) =>
    void setUrl({ ...next, rpage: 1 });
  const rows = roster.data?.data;
  const pagination = roster.data?.meta.pagination;

  React.useEffect(() => {
    if (pagination && pagination.totalPages > 0 && url.rpage > pagination.totalPages) {
      void setUrl({ rpage: pagination.totalPages }, { history: 'replace' });
    }
  }, [pagination, url.rpage, setUrl]);

  if (detail.isError && !doctor) {
    return (
      <ErrorState
        title="Couldn't load this doctor"
        error={detail.error}
        onRetry={() => void detail.refetch()}
      />
    );
  }
  if (!doctor) {
    return null;
  }

  const average = summary.data?.assignments.avgPatientsPerDoctor;
  const ratio = average && average > 0 ? doctor.activePatientCount / average : undefined;

  const filters = [
    multiFilter({
      id: 'condition',
      label: 'Condition',
      options: (conditions.data ?? []).map((c) => ({ value: c.key, label: c.label })),
      value: url.rcondition,
      onChange: (rcondition) => setFilters({ rcondition }),
      searchable: true,
    }),
    multiFilter({
      id: 'severity',
      label: 'Severity',
      options: SEVERITIES.map((s) => ({
        value: s,
        label: SEVERITY_LABELS[s],
        render: <SeverityMeter level={s} />,
      })),
      value: url.rseverity,
      onChange: (rseverity) => setFilters({ rseverity: rseverity as typeof url.rseverity }),
    }),
    multiFilter({
      id: 'care',
      label: 'Care status',
      options: toOptions(CARE_STATUS_LABELS),
      value: url.rcare,
      onChange: (rcare) => setFilters({ rcare: rcare as typeof url.rcare }),
    }),
    dateRangeFilter({
      id: 'intake',
      label: 'Intake',
      value: { from: url.rfrom ?? undefined, to: url.rto ?? undefined },
      onChange: (r) => setFilters({ rfrom: r.from ?? null, rto: r.to ?? null }),
    }),
  ];

  const clearAll = () =>
    void setUrl({
      rq: null,
      rcondition: null,
      rseverity: null,
      rcare: null,
      rfrom: null,
      rto: null,
      rpage: null,
    });

  const columns: ColumnDef<PatientListItemDto>[] = [
    {
      id: 'name',
      header: 'Patient',
      width: '30%',
      mobile: 'title',
      sortKey: { asc: 'name', desc: '-name' },
      cell: (p) => (
        <NameCell code={p.code} name={p.name} zone="scrub">
          <RowLink href={asRoute(`/patients/${p.id}`)}>{p.name}</RowLink>
        </NameCell>
      ),
    },
    {
      id: 'condition',
      header: 'Condition',
      mobile: 'subtitle',
      cell: (p) => <Tag zone="scrub">{p.condition.label}</Tag>,
    },
    {
      id: 'severity',
      header: 'Severity',
      mobile: 'badge',
      cell: (p) => <SeverityMeter level={p.severity} />,
    },
    {
      id: 'intake',
      header: 'Intake',
      hideBelow: 'md',
      mobile: 'meta',
      sortKey: { asc: 'intakeDate', desc: '-intakeDate' },
      cell: (p) => <DateText value={p.intakeDate} className="text-ink-muted" />,
    },
  ];

  const actionsFor = (p: PatientListItemDto): RowAction[] => [
    { id: 'view', label: 'View patient', icon: <Eye />, href: asRoute(`/patients/${p.id}`) },
    ...(can('assignment:manage')
      ? [
          {
            id: 'remove',
            label: 'Remove from list',
            icon: <UserMinus />,
            separated: true,
            onSelect: () => unlink.mutate({ patientId: p.id, patientName: p.name }),
          },
        ]
      : []),
  ];

  const hasFilters = url.rq !== '' || filters.some((f) => f.activeCount > 0);

  const profileRows: { id: string; label: string; primary: boolean; value: React.ReactNode }[] = [
    { id: 'hospital', label: 'Hospital', primary: true, value: doctor.hospital },
    {
      id: 'phone',
      label: 'Phone',
      primary: true,
      value: (
        <a href={telHref(doctor.phone)} className="inline-flex items-center gap-2 hover:underline">
          <Phone className="size-4 text-ink-muted" aria-hidden />
          <span className="tnum">{formatPhone(doctor.phone)}</span>
        </a>
      ),
    },
    {
      id: 'email',
      label: 'Email',
      primary: false,
      value: (
        <a
          href={`mailto:${doctor.email}`}
          className="inline-flex max-w-full min-w-0 items-center gap-2 hover:underline"
        >
          <Mail className="size-4 shrink-0 text-ink-muted" aria-hidden />
          <span className="truncate">{doctor.email}</span>
        </a>
      ),
    },
    {
      id: 'added',
      label: 'Added',
      primary: false,
      value: (
        <>
          <DateText value={doctor.createdAt} />
          {doctor.createdBy && <span className="text-ink-muted"> by {doctor.createdBy.name}</span>}
        </>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <SignBand
        zone="ceil"
        title={withDoctorPrefix(doctor.name)}
        parent={{ href: asRoute('/doctors'), label: 'Doctors' }}
        leading={<Avatar name={doctor.name} zone="ceil" size="lg" />}
        fetching={detail.isFetching && !detail.isLoading}
        actions={
          <>
            {can('doctor:update') && (
              <Button variant="secondary" onClick={() => void setSheet('edit')}>
                <Pencil /> Edit
              </Button>
            )}
            {can('patient:create') || can('assignment:manage') ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ceil">
                    <Plus /> Add patient <ChevronDown />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {can('patient:create') && (
                    <DropdownMenuItem onSelect={() => void setSheet('new-patient')}>
                      <UserPlus /> New patient
                    </DropdownMenuItem>
                  )}
                  {can('assignment:manage') && (
                    <DropdownMenuItem onSelect={() => setLinkOpen(true)}>
                      <UsersRound /> Existing patient
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
            {can('doctor:delete') && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <IconButton label="More actions" variant="secondary">
                    <MoreHorizontal />
                  </IconButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem
                    destructive
                    onSelect={() =>
                      doctor.activePatientCount > 0 ? setBlocked(true) : setConfirmDelete(true)
                    }
                  >
                    <Trash2 /> Delete doctor
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 md:ps-[62px]">
          <span className="tnum text-label font-normal text-ink-muted">{doctor.code}</span>
          <Tag zone="ceil">{doctor.specialization.label}</Tag>
          <StatusDot status={doctor.status} />
        </div>
      </SignBand>

      <div className="grid items-start gap-5 min-[1440px]:grid-cols-[340px_minmax(0,1fr)]">
        <section aria-labelledby="profile-heading" className="panel p-5 lg:sticky lg:top-6">
          <h2 id="profile-heading" className="mb-4 text-title-3">
            Profile
          </h2>
          <dl className="flex flex-col gap-4">
            {profileRows.map((r) => (
              <div key={r.id} className={cn(!r.primary && !expanded && 'max-lg:hidden')}>
                <dt className="text-caption text-ink-muted">{r.label}</dt>
                <dd className="mt-0.5 text-body">{r.value}</dd>
              </div>
            ))}
            <div>
              <dt className="text-caption text-ink-muted">Workload</dt>
              <dd className="mt-1">
                <p className="tnum text-body font-semibold">
                  {pluralize(doctor.activePatientCount, 'patient')}
                </p>
                {average !== undefined && (
                  <>
                    <div
                      className="relative mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2"
                      role="img"
                      aria-label={`${doctor.activePatientCount} patients, the average is ${average.toFixed(1)}`}
                    >
                      <span
                        className="absolute inset-y-0 start-0 rounded-full bg-ceil"
                        style={{
                          width: `${Math.min(100, (doctor.activePatientCount / Math.max(1, average * 2)) * 100)}%`,
                        }}
                      />
                      <span
                        aria-hidden
                        className="absolute inset-y-0 w-0.5 bg-ink"
                        style={{ insetInlineStart: '50%' }}
                      />
                    </div>
                    <p className="mt-1.5 text-caption text-ink-muted">
                      {ratio !== undefined && ratio > 0
                        ? `${ratio.toFixed(1)} times the average of ${average.toFixed(1)}`
                        : `The average is ${average.toFixed(1)} patients per doctor`}
                    </p>
                  </>
                )}
              </dd>
            </div>
          </dl>
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((e) => !e)}
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-control text-label text-ink hover:text-ink-muted lg:hidden"
          >
            <ChevronDown
              className={cn('size-4 transition-transform', expanded && 'rotate-180')}
              aria-hidden
            />
            {expanded ? 'Fewer details' : 'More details'}
          </button>
        </section>

        <section ref={rosterRef} aria-labelledby="roster-heading" className="panel min-w-0 overflow-hidden">
          <div className="border-b border-line p-3 sm:px-4">
            <div className="mb-3 flex items-baseline gap-2.5 px-1 pt-1">
              <h2 id="roster-heading" className="text-title-3">
                Patients
              </h2>
              {pagination && <span className="tnum text-body text-ink-muted">{pagination.total}</span>}
            </div>
            <FilterBar
              search={{
                value: url.rq,
                onChange: (rq) => setFilters({ rq }),
                placeholder: 'Search this doctor’s patients',
                label: 'Search patients on this list',
              }}
              filters={filters}
              sort={{
                value: url.rsort,
                options: SORT_OPTIONS,
                onChange: (rsort) => void setUrl({ rsort: rsort as PatientSort, rpage: 1 }),
              }}
              onClearAll={clearAll}
              resultCount={pagination?.total}
            />
          </div>

          {roster.isError && !rows ? (
            <ErrorState
              title="Couldn't load patients"
              error={roster.error}
              onRetry={() => void roster.refetch()}
            />
          ) : (
            <>
              <DataTable
                caption={`Patients of ${withDoctorPrefix(doctor.name)}`}
                zone="scrub"
                columns={columns}
                rows={rows}
                getRowId={(p) => p.id}
                getRowHref={(p) => asRoute(`/patients/${p.id}`)}
                isLoading={roster.isLoading}
                isFetching={roster.isFetching}
                sort={{
                  value: url.rsort,
                  onChange: (rsort) => void setUrl({ rsort: rsort as PatientSort, rpage: 1 }),
                }}
                rowActions={actionsFor}
                rowLabel={(p) => p.name}
                onRowIntent={(p) => void qc.prefetchQuery(patientDetailQuery(patientsApi, p.id))}
                removingId={unlink.isPending ? unlink.variables?.patientId : null}
                empty={
                  hasFilters ? (
                    <EmptyState
                      zone="scrub"
                      icon={UsersRound}
                      title="No patients match these filters"
                      description="Try removing a filter or searching for something else."
                      action={
                        <Button variant="secondary" onClick={clearAll}>
                          Clear all filters
                        </Button>
                      }
                    />
                  ) : (
                    <EmptyState
                      zone="scrub"
                      icon={UsersRound}
                      title="No patients yet"
                      description={`Add a patient to ${withDoctorPrefix(doctor.name)}'s list to start.`}
                      action={
                        can('assignment:manage') || can('patient:create') ? (
                          <>
                            {can('patient:create') && (
                              <Button variant="scrub" onClick={() => void setSheet('new-patient')}>
                                <UserPlus /> New patient
                              </Button>
                            )}
                            {can('assignment:manage') && (
                              <Button variant="secondary" onClick={() => setLinkOpen(true)}>
                                Existing patient
                              </Button>
                            )}
                          </>
                        ) : undefined
                      }
                    />
                  )
                }
              />
              <Pagination
                pagination={pagination}
                noun={{ singular: 'patient', plural: 'patients' }}
                onPageChange={(rpage) => void setUrl({ rpage })}
                onPerPageChange={(rperPage) => void setUrl({ rperPage, rpage: 1 })}
              />
            </>
          )}
        </section>
      </div>

      {sheet === 'edit' && (
        <DoctorSheet mode="edit" doctorId={doctor.id} onClose={() => void setSheet(null)} />
      )}
      {sheet === 'new-patient' && (
        <PatientSheet
          mode="create"
          fixedDoctor={{ id: doctor.id, name: doctor.name }}
          onClose={() => void setSheet(null)}
        />
      )}

      <AddExistingPatientDialog
        open={linkOpen}
        onOpenChange={setLinkOpen}
        doctor={{ id: doctor.id, name: doctor.name }}
      />

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${withDoctorPrefix(doctor.name)}?`}
        description="This profile is removed from lists and search. This can't be undone from the app."
        confirmLabel="Delete doctor"
        tone="danger"
        loading={deleteDoctor.isPending}
        onConfirm={() => deleteDoctor.mutate(doctor.id)}
      />

      <ConfirmDialog
        open={blocked}
        onOpenChange={setBlocked}
        title={`${withDoctorPrefix(doctor.name)} still has patients`}
        description={`${withDoctorPrefix(doctor.name)} still has ${pluralize(doctor.activePatientCount, 'patient')}. Remove or reassign them first.`}
        confirmLabel="View patients"
        cancelLabel="Close"
        onConfirm={() => {
          setBlocked(false);
          rosterRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
      />
    </div>
  );
}
