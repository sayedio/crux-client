'use client';

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { ScrollText } from 'lucide-react';
import Link from 'next/link';
import { useQueryStates } from 'nuqs';
import * as React from 'react';
import { DataTable, type ColumnDef } from '@/components/data/data-table';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import { Select } from '@/components/ui/select';
import { Tag } from '@/components/ui/tag';
import { useCan } from '@/features/auth/session-provider';
import { usersApi } from '@/features/users/client';
import { userListQuery } from '@/features/users/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatNumber } from '@/lib/format/number';
import { DateText } from '@/lib/format/time';
import { asRoute } from '@/lib/routes';
import type { AuditLogDto } from '@/shared';
import { auditApi } from './client';
import { auditInfiniteQuery } from './queries';
import { AUDIT_ENTITIES, auditSearchParams } from './search-params';

const ENTITY_LABELS: Record<(typeof AUDIT_ENTITIES)[number], string> = {
  USER: 'Users',
  DOCTOR: 'Doctors',
  PATIENT: 'Patients',
  ASSIGNMENT: 'Assignments',
  TAXONOMY: 'Vocabularies',
  SESSION: 'Sessions',
};

const ALL = 'ALL';
const PAGE_SIZE = 25;
const LINKS: Record<string, string | undefined> = { DOCTOR: '/doctors', PATIENT: '/patients' };

export function ActivityView() {
  const can = useCan();
  const [url, setUrl] = useQueryStates(auditSearchParams, { history: 'push' });
  const [actorQuery, setActorQuery] = React.useState('');
  const [actorLabel, setActorLabel] = React.useState<string | undefined>(undefined);
  const debouncedActorQuery = useDebouncedValue(actorQuery, 250);
  const canFilterActor = can('user:read');

  const users = useQuery({
    ...userListQuery(usersApi, { q: debouncedActorQuery || undefined, perPage: 20, page: 1 }),
    enabled: canFilterActor,
  });

  const feed = useInfiniteQuery(
    auditInfiniteQuery(auditApi, {
      limit: PAGE_SIZE,
      ...(url.entity ? { entityType: url.entity } : {}),
      ...(url.actor ? { actorId: url.actor } : {}),
    }),
  );

  const rows = feed.data?.pages.flatMap((p) => p.data);
  const filtered = url.entity !== null || url.actor !== null;

  const columns: ColumnDef<AuditLogDto>[] = [
    {
      id: 'summary',
      header: 'What happened',
      width: '44%',
      mobile: 'title',
      cell: (e) => <span className="line-clamp-2">{e.summary}</span>,
    },
    {
      id: 'actor',
      header: 'Who',
      mobile: 'subtitle',
      cell: (e) => (e.actor ? e.actor.name : <span className="text-ink-muted">System</span>),
    },
    {
      id: 'record',
      header: 'Record',
      hideBelow: 'lg',
      mobile: 'hidden',
      cell: (e) => {
        const base = LINKS[e.entityType];
        const label =
          e.entityCode ?? ENTITY_LABELS[e.entityType as keyof typeof ENTITY_LABELS] ?? e.entityType;
        return base && e.entityId ? (
          <Link href={asRoute(`${base}/${e.entityId}`)} className="rounded-control hover:underline">
            <Tag zone={e.entityType === 'DOCTOR' ? 'ceil' : 'scrub'}>{label}</Tag>
          </Link>
        ) : (
          <Tag>{label}</Tag>
        );
      },
    },
    {
      id: 'when',
      header: 'When',
      mobile: 'meta',
      cell: (e) => <DateText value={e.createdAt} variant="datetime" className="text-ink-muted" />,
    },
  ];

  const actorOptions = (users.data?.data ?? []).map((u) => ({
    value: u.id,
    label: u.name,
    description: u.email,
  }));

  return (
    <section aria-label="Activity" className="flex flex-col gap-5">
      <p className="text-body text-ink-muted">Every change and sign-in, newest first.</p>

      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-end gap-3 border-b border-line p-3 sm:px-4">
          <div className="w-full sm:w-52">
            <label htmlFor="activity-entity" className="mb-1.5 block text-label">
              Record type
            </label>
            <Select
              id="activity-entity"
              value={url.entity ?? ALL}
              onValueChange={(v) => void setUrl({ entity: v === ALL ? null : (v as typeof url.entity) })}
              options={[
                { value: ALL, label: 'Everything' },
                ...AUDIT_ENTITIES.map((e) => ({ value: e, label: ENTITY_LABELS[e] })),
              ]}
            />
          </div>
          {canFilterActor && (
            <div className="w-full sm:w-72">
              <label htmlFor="activity-actor" className="mb-1.5 block text-label">
                Done by
              </label>
              <Combobox
                id="activity-actor"
                value={url.actor ?? undefined}
                onValueChange={(id) => {
                  const label = actorOptions.find((o) => o.value === id)?.label;
                  setActorLabel(label);
                  void setUrl({ actor: id ?? null });
                }}
                options={actorOptions}
                onSearchChange={setActorQuery}
                loading={users.isFetching}
                clearable
                selectedLabel={actorLabel ?? 'Selected user'}
                placeholder="Anyone"
                searchPlaceholder="Search users"
                emptyText="No users found"
              />
            </div>
          )}
          {filtered && (
            <Button
              variant="ghost"
              onClick={() => {
                setActorLabel(undefined);
                void setUrl({ entity: null, actor: null });
              }}
            >
              Clear filters
            </Button>
          )}
        </div>

        {feed.isError && !rows ? (
          <ErrorState title="Couldn't load activity" error={feed.error} onRetry={() => void feed.refetch()} />
        ) : (
          <>
            <DataTable
              caption="Activity log"
              columns={columns}
              rows={rows}
              getRowId={(e) => e.id}
              isLoading={feed.isLoading}
              isFetching={feed.isFetching && !feed.isFetchingNextPage}
              empty={
                <EmptyState
                  zone="ceil"
                  icon={ScrollText}
                  title={filtered ? 'Nothing matches these filters' : 'No activity yet'}
                  description={
                    filtered
                      ? 'Try a different record type or person.'
                      : 'Changes and sign-ins will appear here.'
                  }
                />
              }
            />
            {rows && rows.length > 0 && (
              <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-5">
                <p className="tnum text-caption text-ink-muted" aria-live="polite">
                  Showing {formatNumber(rows.length)} {rows.length === 1 ? 'entry' : 'entries'}
                  {feed.hasNextPage ? '' : ', that is all of them'}
                </p>
                {feed.hasNextPage && (
                  <Button
                    variant="secondary"
                    loading={feed.isFetchingNextPage}
                    onClick={() => void feed.fetchNextPage()}
                  >
                    Load more
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
