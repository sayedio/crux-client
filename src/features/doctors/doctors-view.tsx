'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Pencil, Plus, Stethoscope, Trash2 } from 'lucide-react';
import { useQueryStates } from 'nuqs';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { DataTable, RowLink, type ColumnDef, type RowAction } from '@/components/data/data-table';
import { FilterBar } from '@/components/data/filter-bar';
import { dateRangeFilter, multiFilter, numberRangeFilter } from '@/components/data/filters';
import { Pagination } from '@/components/data/pagination';
import { ConfirmDialog } from '@/components/feedback/confirm-dialog';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { SignBand } from '@/components/layout/sign-band';
import { Button } from '@/components/ui/button';
import { Tag } from '@/components/ui/tag';
import { StatusDot } from '@/components/ui/status-dot';
import { useCan } from '@/features/auth/session-provider';
import { asRoute } from '@/lib/routes';
import { DateText } from '@/lib/format/time';
import { DOCTOR_STATUS_LABELS } from '@/lib/format/labels';
import { pluralize } from '@/lib/format/number';
import { withDoctorPrefix } from '@/lib/format/person';
import { DOCTOR_STATUSES, type DoctorListItemDto, type DoctorSort } from '@/shared';
import { doctorsApi } from './client';
import { LoadBar, NameCell } from './doctor-cells';
import { DoctorSheet } from './doctor-sheet';
import { useDeleteDoctor } from './mutations';
import { doctorDetailQuery, doctorFacetsQuery, doctorListQuery } from './queries';
import { doctorSearchParams, toDoctorListParams } from './search-params';

const SORT_OPTIONS: { value: DoctorSort; label: string }[] = [
  { value: '-createdAt', label: 'Newest' },
  { value: 'createdAt', label: 'Oldest' },
  { value: 'name', label: 'Name A to Z' },
  { value: '-name', label: 'Name Z to A' },
  { value: '-activePatientCount', label: 'Most patients' },
  { value: 'activePatientCount', label: 'Fewest patients' },
];

export function DoctorsView({ tz }: { tz: string }) {
  const can = useCan();
  const qc = useQueryClient();
  const router = useRouter();
  const [url, setUrl] = useQueryStates(doctorSearchParams, { history: 'push' });
  const params = toDoctorListParams(url, tz);

  const list = useQuery(doctorListQuery(doctorsApi, params));
  const facets = useQuery(doctorFacetsQuery(doctorsApi));

  const [pendingDelete, setPendingDelete] = React.useState<DoctorListItemDto | null>(null);
  const [blocked, setBlocked] = React.useState<DoctorListItemDto | null>(null);
  const deleteDoctor = useDeleteDoctor({
    onDeleted: () => setPendingDelete(null),
    onHasPatients: () => {
      setBlocked(pendingDelete);
      setPendingDelete(null);
    },
  });

  const rows = list.data?.data;
  const pagination = list.data?.meta.pagination;
  const maxLoad = Math.max(1, ...(rows ?? []).map((d) => d.activePatientCount));

  // Reset to page 1 whenever a filter changes, in the same history entry.
  const setFilters = (next: Partial<Parameters<typeof setUrl>[0] & object>) =>
    void setUrl({ ...next, page: 1 });

  // A filter change can leave the current page past the end; clamp to the last page.
  React.useEffect(() => {
    if (pagination && pagination.totalPages > 0 && url.page > pagination.totalPages) {
      void setUrl({ page: pagination.totalPages }, { history: 'replace' });
    }
  }, [pagination, url.page, setUrl]);

  const filters = [
    multiFilter({
      id: 'specialization',
      label: 'Specialization',
      options: (facets.data?.specializations ?? []).map((s) => ({
        value: s.key,
        label: s.label,
        count: s.count,
      })),
      value: url.specialization,
      onChange: (specialization) => setFilters({ specialization }),
      searchable: true,
    }),
    multiFilter({
      id: 'hospital',
      label: 'Hospital',
      options: (facets.data?.hospitals ?? []).map((h) => ({ value: h.key, label: h.label, count: h.count })),
      value: url.hospital,
      onChange: (hospital) => setFilters({ hospital }),
      searchable: true,
    }),
    multiFilter({
      id: 'status',
      label: 'Status',
      options: DOCTOR_STATUSES.map((s) => ({
        value: s,
        label: DOCTOR_STATUS_LABELS[s],
        count: facets.data?.statuses.find((x) => x.key === s)?.count,
      })),
      value: url.status,
      onChange: (status) => setFilters({ status: status as typeof url.status }),
    }),
    dateRangeFilter({
      id: 'added',
      label: 'Added',
      value: { from: url.from ?? undefined, to: url.to ?? undefined },
      onChange: (r) => setFilters({ from: r.from ?? null, to: r.to ?? null }),
    }),
    numberRangeFilter({
      id: 'patients',
      label: 'Patients',
      value: { min: url.minPatients, max: url.maxPatients },
      onChange: (r) => setFilters({ minPatients: r.min, maxPatients: r.max }),
    }),
  ];

  const clearAll = () =>
    void setUrl({
      q: null,
      specialization: null,
      hospital: null,
      status: null,
      from: null,
      to: null,
      minPatients: null,
      maxPatients: null,
      page: null,
    });

  const columns: ColumnDef<DoctorListItemDto>[] = [
    {
      id: 'name',
      header: 'Doctor',
      width: '28%',
      mobile: 'title',
      sortKey: { asc: 'name', desc: '-name' },
      cell: (d) => (
        <NameCell code={d.code} name={d.name} zone="ceil">
          <RowLink href={asRoute(`/doctors/${d.id}`)}>{withDoctorPrefix(d.name)}</RowLink>
        </NameCell>
      ),
    },
    {
      id: 'specialization',
      header: 'Specialization',
      mobile: 'subtitle',
      cell: (d) => <Tag zone="ceil">{d.specialization.label}</Tag>,
    },
    {
      id: 'hospital',
      header: 'Hospital',
      hideBelow: 'lg',
      mobile: 'subtitle',
      cell: (d) => <span className="line-clamp-1">{d.hospital}</span>,
    },
    {
      id: 'patients',
      header: 'Patients',
      mobile: 'meta',
      sortKey: { asc: 'activePatientCount', desc: '-activePatientCount' },
      cell: (d) => (
        <>
          <span className="md:hidden">{pluralize(d.activePatientCount, 'patient')}</span>
          <LoadBar count={d.activePatientCount} max={maxLoad} className="hidden md:inline-flex" />
        </>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      hideBelow: 'md',
      mobile: 'badge',
      cell: (d) => <StatusDot status={d.status} />,
    },
    {
      id: 'added',
      header: 'Added',
      hideBelow: 'xl',
      mobile: 'hidden',
      sortKey: { asc: 'createdAt', desc: '-createdAt' },
      cell: (d) => <DateText value={d.createdAt} className="text-ink-muted" />,
    },
  ];

  const actionsFor = (d: DoctorListItemDto): RowAction[] => [
    { id: 'view', label: 'View', icon: <Eye />, href: asRoute(`/doctors/${d.id}`) },
    ...(can('doctor:update')
      ? [
          {
            id: 'edit',
            label: 'Edit',
            icon: <Pencil />,
            onSelect: () => void setUrl({ sheet: 'edit', edit: d.id }),
          },
        ]
      : []),
    ...(can('doctor:delete')
      ? [
          {
            id: 'delete',
            label: 'Delete',
            icon: <Trash2 />,
            destructive: true,
            separated: true,
            onSelect: () => (d.activePatientCount > 0 ? setBlocked(d) : setPendingDelete(d)),
          },
        ]
      : []),
  ];

  const hasFilters =
    url.q !== '' ||
    url.specialization.length > 0 ||
    url.hospital.length > 0 ||
    url.status.length > 0 ||
    url.from !== null ||
    url.to !== null ||
    url.minPatients !== null ||
    url.maxPatients !== null;

  const total = pagination?.total;

  return (
    <div className="flex flex-col gap-5">
      <SignBand
        zone="ceil"
        title="Doctors"
        count={total !== undefined ? pluralize(total, 'doctor') : undefined}
        fetching={list.isFetching && !list.isLoading}
        actions={
          can('doctor:create') && (
            <Button variant="ceil" onClick={() => void setUrl({ sheet: 'new', edit: null })}>
              <Plus /> Add doctor
            </Button>
          )
        }
      />

      <section aria-label="Doctor directory" className="panel overflow-hidden">
        <div className="border-b border-line p-3 sm:px-4">
          <FilterBar
            search={{
              value: url.q,
              onChange: (q) => setFilters({ q }),
              placeholder: 'Search by name, email, phone, hospital or code',
              label: 'Search doctors',
            }}
            filters={filters}
            sort={{
              value: url.sort,
              options: SORT_OPTIONS,
              onChange: (sort) => void setUrl({ sort: sort as DoctorSort, page: 1 }),
            }}
            onClearAll={clearAll}
            resultCount={total}
          />
        </div>

        {list.isError && !rows ? (
          <ErrorState title="Couldn't load doctors" error={list.error} onRetry={() => void list.refetch()} />
        ) : (
          <>
            <DataTable
              caption="Doctors"
              columns={columns}
              rows={rows}
              getRowId={(d) => d.id}
              getRowHref={(d) => asRoute(`/doctors/${d.id}`)}
              isLoading={list.isLoading}
              isFetching={list.isFetching}
              sort={{
                value: url.sort,
                onChange: (sort) => void setUrl({ sort: sort as DoctorSort, page: 1 }),
              }}
              rowActions={actionsFor}
              rowLabel={(d) => withDoctorPrefix(d.name)}
              onRowIntent={(d) => void qc.prefetchQuery(doctorDetailQuery(doctorsApi, d.id))}
              removingId={deleteDoctor.isPending ? deleteDoctor.variables : null}
              empty={
                hasFilters ? (
                  <EmptyState
                    zone="ceil"
                    icon={Stethoscope}
                    title="No doctors match these filters"
                    description="Try removing a filter or searching for something else."
                    action={
                      <Button variant="secondary" onClick={clearAll}>
                        Clear all filters
                      </Button>
                    }
                  />
                ) : (
                  <EmptyState
                    zone="ceil"
                    icon={Stethoscope}
                    title="No doctors yet"
                    description="Add the first doctor, then assign patients to their list."
                    action={
                      can('doctor:create') ? (
                        <Button variant="ceil" onClick={() => void setUrl({ sheet: 'new' })}>
                          <Plus /> Add doctor
                        </Button>
                      ) : undefined
                    }
                  />
                )
              }
            />
            <Pagination
              pagination={pagination}
              noun={{ singular: 'doctor', plural: 'doctors' }}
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
        <DoctorSheet
          key={`${url.sheet}-${url.edit ?? 'new'}`}
          mode={url.sheet === 'new' ? 'create' : 'edit'}
          doctorId={url.edit}
          onClose={() => void setUrl({ sheet: null, edit: null })}
        />
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={pendingDelete ? `Delete ${withDoctorPrefix(pendingDelete.name)}?` : 'Delete doctor?'}
        description="This profile is removed from lists and search. This can't be undone from the app."
        confirmLabel="Delete doctor"
        tone="danger"
        loading={deleteDoctor.isPending}
        onConfirm={() => {
          if (pendingDelete) deleteDoctor.mutate(pendingDelete.id);
        }}
      />

      <ConfirmDialog
        open={blocked !== null}
        onOpenChange={(open) => !open && setBlocked(null)}
        title={blocked ? `${withDoctorPrefix(blocked.name)} still has patients` : 'Doctor has patients'}
        description={
          blocked
            ? `${withDoctorPrefix(blocked.name)} still has ${pluralize(blocked.activePatientCount, 'patient')}. Remove or reassign them first.`
            : ''
        }
        confirmLabel="View patients"
        cancelLabel="Close"
        onConfirm={() => {
          if (blocked) router.push(asRoute(`/doctors/${blocked.id}`));
        }}
      />
    </div>
  );
}
