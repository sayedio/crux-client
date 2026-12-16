'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Pencil, Plus, Trash2, UsersRound } from 'lucide-react';
import { useQueryStates } from 'nuqs';
import * as React from 'react';
import { DataTable, RowLink, type ColumnDef, type RowAction } from '@/components/data/data-table';
import { FilterBar } from '@/components/data/filter-bar';
import {
  customFilter,
  dateRangeFilter,
  multiFilter,
  numberRangeFilter,
  toggleFilter,
} from '@/components/data/filters';
import { Pagination } from '@/components/data/pagination';
import { ConfirmDialog } from '@/components/feedback/confirm-dialog';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { SignBand } from '@/components/layout/sign-band';
import { Button } from '@/components/ui/button';
import { SeverityMeter } from '@/components/ui/severity-meter';
import { Tag } from '@/components/ui/tag';
import { useCan } from '@/features/auth/session-provider';
import { NameCell } from '@/features/doctors/doctor-cells';
import { taxonomiesApi } from '@/features/taxonomies/client';
import { taxonomyQuery } from '@/features/taxonomies/queries';
import { asRoute } from '@/lib/routes';
import { formatAge } from '@/lib/format/person';
import { DateText } from '@/lib/format/time';
import { CARE_STATUS_LABELS, GENDER_LABELS, SEVERITY_LABELS, toOptions } from '@/lib/format/labels';
import { pluralize } from '@/lib/format/number';
import { PATIENT_SORTS, SEVERITIES, type PatientListItemDto, type PatientSort } from '@/shared';
import { patientsApi } from './client';
import { DoctorFilterContent, useDoctorName } from './doctor-filter';
import { DoctorsCell } from './patient-cells';
import { PatientSheet } from './patient-sheet';
import { useDeletePatient } from './mutations';
import { patientDetailQuery, patientListQuery } from './queries';
import { patientSearchParams, toPatientListParams } from './search-params';

const SORT_LABELS: Record<PatientSort, string> = {
  '-intakeDate': 'Newest intake',
  intakeDate: 'Oldest intake',
  name: 'Name A to Z',
  '-name': 'Name Z to A',
};
const SORT_OPTIONS = PATIENT_SORTS.map((value) => ({ value, label: SORT_LABELS[value] }));

export function PatientsView({ tz }: { tz: string }) {
  const can = useCan();
  const qc = useQueryClient();
  const [url, setUrl] = useQueryStates(patientSearchParams, { history: 'push' });
  const params = toPatientListParams(url, tz);

  const list = useQuery(patientListQuery(patientsApi, params));
  const conditions = useQuery(taxonomyQuery(taxonomiesApi, 'CONDITION'));
  const doctorName = useDoctorName(url.doctorId);

  const [pendingDelete, setPendingDelete] = React.useState<PatientListItemDto | null>(null);
  const deletePatient = useDeletePatient({ onDeleted: () => setPendingDelete(null) });

  const rows = list.data?.data;
  const pagination = list.data?.meta.pagination;

  const setFilters = (next: Partial<Parameters<typeof setUrl>[0] & object>) =>
    void setUrl({ ...next, page: 1 });

  React.useEffect(() => {
    if (pagination && pagination.totalPages > 0 && url.page > pagination.totalPages) {
      void setUrl({ page: pagination.totalPages }, { history: 'replace' });
    }
  }, [pagination, url.page, setUrl]);

  const filters = [
    multiFilter({
      id: 'condition',
      label: 'Condition',
      options: (conditions.data ?? []).map((c) => ({ value: c.key, label: c.label })),
      value: url.condition,
      onChange: (condition) => setFilters({ condition }),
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
      value: url.severity,
      onChange: (severity) => setFilters({ severity: severity as typeof url.severity }),
    }),
    multiFilter({
      id: 'careStatus',
      label: 'Care status',
      options: toOptions(CARE_STATUS_LABELS),
      value: url.careStatus,
      onChange: (careStatus) => setFilters({ careStatus: careStatus as typeof url.careStatus }),
    }),
    multiFilter({
      id: 'gender',
      label: 'Sex',
      options: toOptions(GENDER_LABELS),
      value: url.gender,
      onChange: (gender) => setFilters({ gender: gender as typeof url.gender }),
    }),
    customFilter({
      id: 'doctor',
      label: 'Doctor',
      activeCount: url.doctorId ? 1 : 0,
      chips: url.doctorId
        ? [
            {
              key: 'doctor',
              label: `Doctor: ${doctorName ?? 'Selected'}`,
              onRemove: () => setFilters({ doctorId: null }),
            },
          ]
        : [],
      content: (
        <DoctorFilterContent
          value={url.doctorId}
          onChange={(doctorId) => setFilters({ doctorId, unassigned: doctorId ? false : url.unassigned })}
        />
      ),
      width: 340,
    }),
    toggleFilter({
      id: 'unassigned',
      label: 'Unassigned',
      description: 'Only patients who have no doctor yet',
      value: url.unassigned,
      onChange: (unassigned) => setFilters({ unassigned, doctorId: unassigned ? null : url.doctorId }),
    }),
    dateRangeFilter({
      id: 'intake',
      label: 'Intake',
      value: { from: url.from ?? undefined, to: url.to ?? undefined },
      onChange: (r) => setFilters({ from: r.from ?? null, to: r.to ?? null }),
    }),
    numberRangeFilter({
      id: 'age',
      label: 'Age',
      max: 130,
      value: { min: url.ageMin, max: url.ageMax },
      onChange: (r) => setFilters({ ageMin: r.min, ageMax: r.max }),
    }),
  ];

  const clearAll = () =>
    void setUrl({
      q: null,
      condition: null,
      severity: null,
      careStatus: null,
      gender: null,
      doctorId: null,
      unassigned: null,
      from: null,
      to: null,
      ageMin: null,
      ageMax: null,
      page: null,
    });

  const columns: ColumnDef<PatientListItemDto>[] = [
    {
      id: 'name',
      header: 'Patient',
      width: '24%',
      mobile: 'title',
      sortKey: { asc: 'name', desc: '-name' },
      cell: (p) => (
        <NameCell code={p.code} name={p.name} zone="scrub">
          <RowLink href={asRoute(`/patients/${p.id}`)}>{p.name}</RowLink>
        </NameCell>
      ),
    },
    {
      id: 'age',
      header: 'Age',
      hideBelow: 'md',
      mobile: 'subtitle',
      cell: (p) => (
        <span className="tnum">
          <span className="md:hidden">Age </span>
          {formatAge(p.age)}
        </span>
      ),
    },
    {
      id: 'gender',
      header: 'Sex',
      hideBelow: 'lg',
      mobile: 'hidden',
      cell: (p) => GENDER_LABELS[p.gender],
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
      id: 'care',
      header: 'Care',
      hideBelow: 'lg',
      mobile: 'hidden',
      cell: (p) => CARE_STATUS_LABELS[p.careStatus],
    },
    {
      id: 'doctors',
      header: 'Doctors',
      mobile: 'meta',
      cell: (p) => <DoctorsCell doctors={p.doctors} total={p.activeDoctorCount} />,
    },
    {
      id: 'intake',
      header: 'Intake',
      hideBelow: 'xl',
      mobile: 'hidden',
      sortKey: { asc: 'intakeDate', desc: '-intakeDate' },
      cell: (p) => <DateText value={p.intakeDate} className="text-ink-muted" />,
    },
  ];

  const actionsFor = (p: PatientListItemDto): RowAction[] => [
    { id: 'view', label: 'View', icon: <Eye />, href: asRoute(`/patients/${p.id}`) },
    ...(can('patient:update')
      ? [
          {
            id: 'edit',
            label: 'Edit',
            icon: <Pencil />,
            onSelect: () => void setUrl({ sheet: 'edit', edit: p.id }),
          },
        ]
      : []),
    ...(can('patient:delete')
      ? [
          {
            id: 'delete',
            label: 'Delete',
            icon: <Trash2 />,
            destructive: true,
            separated: true,
            onSelect: () => setPendingDelete(p),
          },
        ]
      : []),
  ];

  const hasFilters = url.q !== '' || filters.some((f) => f.activeCount > 0);
  const total = pagination?.total;

  return (
    <div className="flex flex-col gap-5">
      <SignBand
        zone="scrub"
        title="Patients"
        count={total !== undefined ? pluralize(total, 'patient') : undefined}
        fetching={list.isFetching && !list.isLoading}
        actions={
          can('patient:create') && (
            <Button variant="scrub" onClick={() => void setUrl({ sheet: 'new', edit: null })}>
              <Plus /> Add patient
            </Button>
          )
        }
      />

      <section aria-label="Patient directory" className="panel overflow-hidden">
        <div className="border-b border-line p-3 sm:px-4">
          <FilterBar
            search={{
              value: url.q,
              onChange: (q) => setFilters({ q }),
              placeholder: 'Search by name, code, phone or email',
              label: 'Search patients',
            }}
            filters={filters}
            sort={{
              value: url.sort,
              options: SORT_OPTIONS,
              onChange: (sort) => void setUrl({ sort: sort as PatientSort, page: 1 }),
            }}
            onClearAll={clearAll}
            resultCount={total}
          />
        </div>

        {list.isError && !rows ? (
          <ErrorState title="Couldn't load patients" error={list.error} onRetry={() => void list.refetch()} />
        ) : (
          <>
            <DataTable
              caption="Patients"
              zone="scrub"
              columns={columns}
              rows={rows}
              getRowId={(p) => p.id}
              getRowHref={(p) => asRoute(`/patients/${p.id}`)}
              isLoading={list.isLoading}
              isFetching={list.isFetching}
              sort={{
                value: url.sort,
                onChange: (sort) => void setUrl({ sort: sort as PatientSort, page: 1 }),
              }}
              rowActions={actionsFor}
              rowLabel={(p) => p.name}
              onRowIntent={(p) => void qc.prefetchQuery(patientDetailQuery(patientsApi, p.id))}
              removingId={deletePatient.isPending ? deletePatient.variables : null}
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
                    description="Add the first patient and choose who cares for them."
                    action={
                      can('patient:create') ? (
                        <Button variant="scrub" onClick={() => void setUrl({ sheet: 'new' })}>
                          <Plus /> Add patient
                        </Button>
                      ) : undefined
                    }
                  />
                )
              }
            />
            <Pagination
              pagination={pagination}
              noun={{ singular: 'patient', plural: 'patients' }}
              onPageChange={(page) => {
                void setUrl({ page });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onPerPageChange={(perPage) => void setUrl({ perPage, page: 1 })}
            />
          </>
        )}
      </section>

      {url.sheet && (
        <PatientSheet
          key={`${url.sheet}-${url.edit ?? 'new'}`}
          mode={url.sheet === 'new' ? 'create' : 'edit'}
          patientId={url.edit}
          onClose={() => void setUrl({ sheet: null, edit: null })}
        />
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={pendingDelete ? `Delete ${pendingDelete.name} (${pendingDelete.code})?` : 'Delete patient?'}
        description={
          pendingDelete
            ? `${pendingDelete.activeDoctorCount > 0 ? `This patient will be removed from the lists of ${pluralize(pendingDelete.activeDoctorCount, 'doctor')}. ` : ''}This can't be undone from the app.`
            : ''
        }
        confirmLabel="Delete patient"
        tone="danger"
        loading={deletePatient.isPending}
        onConfirm={() => {
          if (pendingDelete) deletePatient.mutate(pendingDelete.id);
        }}
      />
    </div>
  );
}
