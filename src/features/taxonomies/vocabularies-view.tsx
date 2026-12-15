'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ListPlus, Pencil, Tags, Trash2 } from 'lucide-react';
import { useQueryState } from 'nuqs';
import * as React from 'react';
import { toast } from 'sonner';
import { DataTable, type ColumnDef, type RowAction } from '@/components/data/data-table';
import { ConfirmDialog } from '@/components/feedback/confirm-dialog';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tag } from '@/components/ui/tag';
import { errorMessage } from '@/lib/api/api-error';
import { pluralize } from '@/lib/format/number';
import { qk } from '@/lib/query/query-keys';
import { TAXONOMY_TYPES, type TaxonomyDto, type TaxonomyType } from '@/shared';
import { taxonomiesApi } from './client';
import { taxonomyQuery } from './queries';
import { vocabularySearchParams } from './search-params';
import { TaxonomyDialog } from './taxonomy-dialog';

const TYPE_COPY: Record<
  TaxonomyType,
  { tab: string; noun: string; plural: string; zone: 'ceil' | 'scrub'; blurb: string }
> = {
  SPECIALIZATION: {
    tab: 'Specializations',
    noun: 'specialization',
    plural: 'specializations',
    zone: 'ceil',
    blurb: 'What a doctor practises. Used in the doctor form, filters and the dashboard.',
  },
  CONDITION: {
    tab: 'Conditions',
    noun: 'condition',
    plural: 'conditions',
    zone: 'scrub',
    blurb: 'What a patient is being treated for. Used in the patient form, filters and the dashboard.',
  },
};

function VocabularyList({ type }: { type: TaxonomyType }) {
  const copy = TYPE_COPY[type];
  const qc = useQueryClient();
  const list = useQuery(taxonomyQuery(taxonomiesApi, type, true));
  const [editing, setEditing] = React.useState<TaxonomyDto | 'new' | null>(null);
  const [deleting, setDeleting] = React.useState<TaxonomyDto | null>(null);

  const toggle = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      taxonomiesApi.update(id, { isActive }),
    onMutate: async ({ id, isActive }) => {
      const key = qk.taxonomies.list(type, true);
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<TaxonomyDto[]>(key);
      qc.setQueryData<TaxonomyDto[]>(key, (rows) => rows?.map((r) => (r.id === id ? { ...r, isActive } : r)));
      return { previous, key };
    },
    onError: (error, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(ctx.key, ctx.previous);
      toast.error(errorMessage(error));
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: qk.taxonomies.all }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => taxonomiesApi.remove(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: qk.taxonomies.all });
      toast.success('Removed');
      setDeleting(null);
    },
    onError: (error) => {
      // The API says exactly how many records use it; keep the dialog open so the message stays readable.
      toast.error(errorMessage(error));
      setDeleting(null);
    },
  });

  const rows = list.data;
  const nextSortOrder = (rows ?? []).reduce((max, r) => Math.max(max, r.sortOrder), 0) + 10;
  const activeCount = (rows ?? []).filter((r) => r.isActive).length;

  const columns: ColumnDef<TaxonomyDto>[] = [
    {
      id: 'label',
      header: 'Name',
      width: '34%',
      mobile: 'title',
      cell: (t) => (
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-semibold">{t.label}</span>
          {t.description && <span className="truncate text-caption text-ink-muted">{t.description}</span>}
        </span>
      ),
    },
    {
      id: 'key',
      header: 'Key',
      hideBelow: 'md',
      mobile: 'subtitle',
      cell: (t) => <Tag zone={copy.zone}>{t.key}</Tag>,
    },
    {
      id: 'order',
      header: 'Order',
      hideBelow: 'lg',
      mobile: 'hidden',
      cell: (t) => <span className="tnum text-ink-muted">{t.sortOrder}</span>,
    },
    {
      id: 'active',
      header: 'Available',
      mobile: 'badge',
      cell: (t) => (
        <span className="inline-flex items-center gap-2.5">
          <Switch
            checked={t.isActive}
            aria-label={`${t.label} available in forms`}
            onCheckedChange={(isActive) => toggle.mutate({ id: t.id, isActive })}
          />
          <span className="text-body text-ink-muted">{t.isActive ? 'On' : 'Off'}</span>
        </span>
      ),
    },
  ];

  const actionsFor = (t: TaxonomyDto): RowAction[] => [
    { id: 'edit', label: 'Edit', icon: <Pencil />, onSelect: () => setEditing(t) },
    {
      id: 'delete',
      label: 'Delete',
      icon: <Trash2 />,
      destructive: true,
      separated: true,
      onSelect: () => setDeleting(t),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-body text-ink-muted">
          {copy.blurb}
          {rows && (
            <>
              {' '}
              <span className="tnum text-ink">
                {activeCount} of {pluralize(rows.length, copy.noun)}
              </span>{' '}
              available.
            </>
          )}
        </p>
        <Button onClick={() => setEditing('new')}>
          <ListPlus /> Add {copy.noun}
        </Button>
      </div>

      <div className="panel overflow-hidden">
        {list.isError && !rows ? (
          <ErrorState
            title={`Couldn't load ${copy.plural}`}
            error={list.error}
            onRetry={() => void list.refetch()}
          />
        ) : (
          <DataTable
            caption={copy.tab}
            columns={columns}
            rows={rows}
            getRowId={(t) => t.id}
            isLoading={list.isLoading}
            isFetching={list.isFetching}
            zone={copy.zone}
            rowActions={actionsFor}
            rowLabel={(t) => t.label}
            empty={
              <EmptyState
                zone={copy.zone}
                icon={Tags}
                title={`No ${copy.plural} yet`}
                description={`Add the first ${copy.noun} so it can be chosen in forms.`}
                action={
                  <Button onClick={() => setEditing('new')}>
                    <ListPlus /> Add {copy.noun}
                  </Button>
                }
              />
            }
          />
        )}
      </div>

      {editing && (
        <TaxonomyDialog
          key={editing === 'new' ? 'new' : editing.id}
          type={type}
          entry={editing === 'new' ? null : editing}
          nextSortOrder={nextSortOrder}
          noun={copy.noun}
          onClose={() => setEditing(null)}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={deleting ? `Delete ${deleting.label}?` : `Delete ${copy.noun}?`}
        description="If anything uses it, deleting is refused and you can turn it off instead. Turning it off hides it from forms but keeps existing records."
        confirmLabel={`Delete ${copy.noun}`}
        tone="danger"
        loading={remove.isPending}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting.id);
        }}
      />
    </div>
  );
}

export function VocabulariesView() {
  const [type, setType] = useQueryState('type', vocabularySearchParams.type.withOptions({ history: 'push' }));
  return (
    <Tabs value={type} onValueChange={(v) => void setType(v as TaxonomyType)}>
      <TabsList aria-label="Vocabulary">
        {TAXONOMY_TYPES.map((t) => (
          <TabsTrigger key={t} value={t}>
            {TYPE_COPY[t].tab}
          </TabsTrigger>
        ))}
      </TabsList>
      {TAXONOMY_TYPES.map((t) => (
        <TabsContent key={t} value={t}>
          {t === type && <VocabularyList type={t} />}
        </TabsContent>
      ))}
    </Tabs>
  );
}
