'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent } from '@/components/ui/dialog';
import { describedBy, Field, Input, Textarea } from '@/components/ui/field';
import { errorMessage, isApiError } from '@/lib/api/api-error';
import { withFriendlyMessages } from '@/lib/forms/friendly-resolver';
import { qk } from '@/lib/query/query-keys';
import { taxonomyKey, type TaxonomyDto, type TaxonomyType } from '@/shared';
import { taxonomiesApi } from './client';

const formSchema = z.object({
  label: z
    .string()
    .trim()
    .min(2, { error: 'Enter at least 2 characters' })
    .max(80, { error: 'Use at most 80 characters' }),
  key: taxonomyKey,
  description: z.string().trim().max(300, { error: 'Use at most 300 characters' }),
  sortOrder: z
    .string()
    .regex(/^\d{1,5}$/, { error: 'Enter a whole number from 0 to 100000' })
    .refine((v) => Number(v) <= 100_000, { error: 'Enter a whole number from 0 to 100000' }),
});
type FormValues = z.input<typeof formSchema>;

const slugify = (label: string): string =>
  label
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

interface TaxonomyDialogProps {
  type: TaxonomyType;
  /** The entry to edit, or null to add a new one. */
  entry: TaxonomyDto | null;
  nextSortOrder: number;
  noun: string;
  onClose: () => void;
}

/** Add or edit one vocabulary entry. The key is generated from the label and cannot change afterwards. */
export function TaxonomyDialog({ type, entry, nextSortOrder, noun, onClose }: TaxonomyDialogProps) {
  const queryClient = useQueryClient();
  const [keyTouched, setKeyTouched] = React.useState(false);
  const editing = entry !== null;

  const form = useForm<FormValues>({
    resolver: withFriendlyMessages(zodResolver(formSchema)),
    mode: 'onTouched',
    defaultValues: {
      label: entry?.label ?? '',
      key: entry?.key ?? '',
      description: entry?.description ?? '',
      sortOrder: String(entry?.sortOrder ?? nextSortOrder),
    },
  });
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = form;

  const mutation = useMutation({
    mutationFn: async (values: z.output<typeof formSchema>) => {
      const sortOrder = Number(values.sortOrder);
      const description = values.description === '' ? null : values.description;
      if (entry) {
        return (await taxonomiesApi.update(entry.id, { label: values.label, description, sortOrder })).data;
      }
      return (
        await taxonomiesApi.create({
          type,
          key: values.key,
          label: values.label,
          description,
          sortOrder,
          isActive: true,
        })
      ).data;
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: qk.taxonomies.all });
      toast.success(editing ? 'Changes saved' : `${saved.label} added`);
      onClose();
    },
    onError: (error) => {
      if (isApiError(error) && error.is('TAXONOMY_KEY_TAKEN')) {
        setError('key', { type: 'server', message: 'That key is already used' });
        return;
      }
      toast.error(errorMessage(error));
    },
  });

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) =>
    handleSubmit((values) => mutation.mutate(formSchema.parse(values)))(event);

  const labelField = register('label');

  return (
    <Dialog open onOpenChange={(open) => !open && !mutation.isPending && onClose()}>
      <DialogContent
        size="md"
        title={editing ? `Edit ${entry.label}` : `Add ${noun}`}
        description={
          editing ? 'The key is fixed once created.' : 'Appears in forms and filters straight away.'
        }
        hideClose
      >
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <Field label="Label" htmlFor="tx-label" required error={errors.label?.message}>
            <Input
              id="tx-label"
              autoComplete="off"
              {...describedBy('tx-label', { error: Boolean(errors.label) })}
              {...labelField}
              onChange={(e) => {
                void labelField.onChange(e);
                if (!editing && !keyTouched) {
                  setValue('key', slugify(e.target.value), { shouldValidate: errors.key !== undefined });
                }
              }}
            />
          </Field>

          <Field
            label="Key"
            htmlFor="tx-key"
            required
            error={errors.key?.message}
            hint={
              editing
                ? 'Used in links and filters. Cannot be changed.'
                : 'Lowercase letters, numbers and hyphens.'
            }
          >
            <Input
              id="tx-key"
              autoComplete="off"
              spellCheck={false}
              readOnly={editing}
              disabled={editing}
              className="font-mono"
              {...describedBy('tx-key', { error: Boolean(errors.key), hint: true })}
              {...register('key', {
                onChange: () => {
                  setKeyTouched(true);
                },
              })}
            />
          </Field>

          <Field label="Description" htmlFor="tx-description" error={errors.description?.message}>
            <Textarea
              id="tx-description"
              rows={2}
              {...describedBy('tx-description', { error: Boolean(errors.description) })}
              {...register('description')}
            />
          </Field>

          <Field
            label="Sort order"
            htmlFor="tx-sort"
            error={errors.sortOrder?.message}
            hint="Lower numbers come first in lists."
          >
            <Input
              id="tx-sort"
              inputMode="numeric"
              className="max-w-32"
              {...describedBy('tx-sort', { error: Boolean(errors.sortOrder), hint: true })}
              {...register('sortOrder')}
            />
          </Field>

          <div className="mt-2 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="secondary" disabled={mutation.isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" loading={mutation.isPending}>
              {editing ? 'Save changes' : `Add ${noun}`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
