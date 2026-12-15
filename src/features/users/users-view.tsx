'use client';

import { useQuery } from '@tanstack/react-query';
import { KeyRound, Plus, ShieldCheck, UserCheck, UserX, UsersRound } from 'lucide-react';
import { useQueryStates } from 'nuqs';
import * as React from 'react';
import { DataTable, type ColumnDef, type RowAction } from '@/components/data/data-table';
import { FilterBar } from '@/components/data/filter-bar';
import { multiFilter } from '@/components/data/filters';
import { Pagination } from '@/components/data/pagination';
import { ConfirmDialog } from '@/components/feedback/confirm-dialog';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Tag } from '@/components/ui/tag';
import { useSession } from '@/features/auth/session-provider';
import { cn } from '@/lib/cn';
import { ROLE_LABELS, USER_STATUS_LABELS } from '@/lib/format/labels';
import { pluralize } from '@/lib/format/number';
import { DateText } from '@/lib/format/time';
import { ROLES, USER_STATUSES, type UserDto, type UserSort } from '@/shared';
import { usersApi } from './client';
import { userListQuery } from './queries';
import { toUserListParams, userSearchParams } from './search-params';
import { ChangeRoleDialog, ResetPasswordDialog, useUpdateUser } from './user-dialogs';
import { UserSheet } from './user-sheet';

const SORT_OPTIONS: { value: UserSort; label: string }[] = [
  { value: '-createdAt', label: 'Newest' },
  { value: 'createdAt', label: 'Oldest' },
  { value: 'name', label: 'Name A to Z' },
  { value: '-name', label: 'Name Z to A' },
];

const SELF_REASON = 'You can\u2019t change your own role or status';

function StatusLabel({ status }: { status: UserDto['status'] }) {
  return (
    <span className="inline-flex items-center gap-2 text-body">
      <span
        aria-hidden
        className={cn('size-2 rounded-full', status === 'ACTIVE' ? 'bg-scrub' : 'bg-line-strong')}
      />
      {USER_STATUS_LABELS[status]}
    </span>
  );
}

export function UsersView() {
  const { user: me } = useSession();
  const [url, setUrl] = useQueryStates(userSearchParams, { history: 'push' });
  const params = toUserListParams(url);
  const list = useQuery(userListQuery(usersApi, params));

  const [roleFor, setRoleFor] = React.useState<UserDto | null>(null);
  const [passwordFor, setPasswordFor] = React.useState<UserDto | null>(null);
  const [statusFor, setStatusFor] = React.useState<UserDto | null>(null);
  const updateStatus = useUpdateUser(() => setStatusFor(null));

  const rows = list.data?.data;
  const pagination = list.data?.meta.pagination;
  const total = pagination?.total;

  const setFilters = (next: Partial<Parameters<typeof setUrl>[0] & object>) =>
    void setUrl({ ...next, page: 1 });

  React.useEffect(() => {
    if (pagination && pagination.totalPages > 0 && url.page > pagination.totalPages) {
      void setUrl({ page: pagination.totalPages }, { history: 'replace' });
    }
  }, [pagination, url.page, setUrl]);

  const filters = [
    multiFilter({
      id: 'role',
      label: 'Role',
      options: ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] })),
      value: url.role,
      onChange: (role) => setFilters({ role: role as typeof url.role }),
    }),
    multiFilter({
      id: 'status',
      label: 'Status',
      options: USER_STATUSES.map((s) => ({ value: s, label: USER_STATUS_LABELS[s] })),
      value: url.status,
      onChange: (status) => setFilters({ status: status as typeof url.status }),
    }),
  ];

  const clearAll = () => void setUrl({ q: null, role: null, status: null, page: null });
  const hasFilters = url.q !== '' || url.role.length > 0 || url.status.length > 0;

  const columns: ColumnDef<UserDto>[] = [
    {
      id: 'name',
      header: 'User',
      width: '32%',
      mobile: 'title',
      sortKey: { asc: 'name', desc: '-name' },
      cell: (u) => (
        <span className="flex min-w-0 items-center gap-3">
          <Avatar name={u.name} zone="ink" size="sm" />
          <span className="min-w-0">
            <span className="block truncate font-semibold">
              {u.name}
              {u.id === me.id && <span className="ms-2 text-caption font-normal text-ink-muted">You</span>}
            </span>
            <span className="block truncate text-caption text-ink-muted">{u.email}</span>
          </span>
        </span>
      ),
    },
    {
      id: 'role',
      header: 'Role',
      mobile: 'subtitle',
      cell: (u) => <Tag zone={u.role === 'SUPER_ADMIN' ? 'ceil' : 'neutral'}>{ROLE_LABELS[u.role]}</Tag>,
    },
    {
      id: 'status',
      header: 'Status',
      mobile: 'badge',
      cell: (u) => <StatusLabel status={u.status} />,
    },
    {
      id: 'lastLogin',
      header: 'Last sign-in',
      hideBelow: 'md',
      mobile: 'meta',
      cell: (u) =>
        u.lastLoginAt ? (
          <DateText value={u.lastLoginAt} variant="relative" className="text-ink-muted" />
        ) : (
          <span className="text-ink-muted">Never</span>
        ),
    },
    {
      id: 'added',
      header: 'Added',
      hideBelow: 'xl',
      mobile: 'hidden',
      sortKey: { asc: 'createdAt', desc: '-createdAt' },
      cell: (u) => <DateText value={u.createdAt} className="text-ink-muted" />,
    },
  ];

  const actionsFor = (u: UserDto): RowAction[] => {
    const self = u.id === me.id;
    const disabled = self ? { disabled: true, disabledReason: SELF_REASON } : {};
    return [
      { id: 'role', label: 'Change role', icon: <ShieldCheck />, onSelect: () => setRoleFor(u), ...disabled },
      {
        id: 'status',
        label: u.status === 'ACTIVE' ? 'Disable account' : 'Enable account',
        icon: u.status === 'ACTIVE' ? <UserX /> : <UserCheck />,
        onSelect: () => setStatusFor(u),
        ...disabled,
      },
      {
        id: 'password',
        label: 'Set temporary password',
        icon: <KeyRound />,
        separated: true,
        onSelect: () => setPasswordFor(u),
        ...(self ? { disabled: true, disabledReason: 'Change your own password in Profile' } : {}),
      },
    ];
  };

  return (
    <section aria-label="Users" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body text-ink-muted">
          {total !== undefined ? `${pluralize(total, 'user')} can sign in.` : 'People who can sign in.'}
        </p>
        <Button onClick={() => void setUrl({ sheet: 'new' })}>
          <Plus /> Add user
        </Button>
      </div>

      <div className="panel overflow-hidden">
        <div className="border-b border-line p-3 sm:px-4">
          <FilterBar
            search={{
              value: url.q,
              onChange: (q) => setFilters({ q }),
              placeholder: 'Search by name or email',
              label: 'Search users',
            }}
            filters={filters}
            sort={{
              value: url.sort,
              options: SORT_OPTIONS,
              onChange: (sort) => void setUrl({ sort: sort as UserSort, page: 1 }),
            }}
            onClearAll={clearAll}
            resultCount={total}
          />
        </div>

        {list.isError && !rows ? (
          <ErrorState title="Couldn't load users" error={list.error} onRetry={() => void list.refetch()} />
        ) : (
          <>
            <DataTable
              caption="Users"
              columns={columns}
              rows={rows}
              getRowId={(u) => u.id}
              isLoading={list.isLoading}
              isFetching={list.isFetching}
              sort={{
                value: url.sort,
                onChange: (sort) => void setUrl({ sort: sort as UserSort, page: 1 }),
              }}
              rowActions={actionsFor}
              rowLabel={(u) => u.name}
              empty={
                <EmptyState
                  zone="ceil"
                  icon={UsersRound}
                  title={hasFilters ? 'No users match these filters' : 'No users yet'}
                  description={
                    hasFilters
                      ? 'Try removing a filter or searching for something else.'
                      : 'Add the first user.'
                  }
                  action={
                    hasFilters ? (
                      <Button variant="secondary" onClick={clearAll}>
                        Clear all filters
                      </Button>
                    ) : undefined
                  }
                />
              }
            />
            <Pagination
              pagination={pagination}
              noun={{ singular: 'user', plural: 'users' }}
              onPageChange={(page) => void setUrl({ page })}
              onPerPageChange={(perPage) => void setUrl({ perPage, page: 1 })}
            />
          </>
        )}
      </div>

      {url.sheet === 'new' && <UserSheet onClose={() => void setUrl({ sheet: null })} />}
      {roleFor && <ChangeRoleDialog key={roleFor.id} user={roleFor} onClose={() => setRoleFor(null)} />}
      {passwordFor && (
        <ResetPasswordDialog key={passwordFor.id} user={passwordFor} onClose={() => setPasswordFor(null)} />
      )}
      <ConfirmDialog
        open={statusFor !== null}
        onOpenChange={(open) => !open && setStatusFor(null)}
        title={
          statusFor?.status === 'ACTIVE'
            ? `Disable ${statusFor.name}?`
            : `Enable ${statusFor?.name ?? 'this user'}?`
        }
        description={
          statusFor?.status === 'ACTIVE'
            ? 'They are signed out everywhere and cannot sign in until you enable the account again.'
            : 'They can sign in again with their current password.'
        }
        confirmLabel={statusFor?.status === 'ACTIVE' ? 'Disable account' : 'Enable account'}
        tone={statusFor?.status === 'ACTIVE' ? 'danger' : 'default'}
        loading={updateStatus.isPending}
        onConfirm={() => {
          if (!statusFor) return;
          const next = statusFor.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
          updateStatus.mutate({
            id: statusFor.id,
            body: { status: next },
            success: next === 'DISABLED' ? `${statusFor.name} was disabled` : `${statusFor.name} was enabled`,
          });
        }}
      />
    </section>
  );
}
