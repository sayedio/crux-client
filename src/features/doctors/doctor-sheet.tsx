'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';
import { VersionConflictDialog } from '@/components/feedback/confirm-dialog';
import { ErrorSummary, flattenErrors } from '@/components/form/error-summary';
import { FormSheet } from '@/components/form/form-sheet';
import { Combobox } from '@/components/ui/combobox';
import { describedBy, Field, Input } from '@/components/ui/field';
import { Select } from '@/components/ui/select';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { isApiError, errorMessage } from '@/lib/api/api-error';
import { withFriendlyMessages } from '@/lib/forms/friendly-resolver';
import { invalidateAfterDoctorWrite } from '@/lib/query/invalidate';
import { qk } from '@/lib/query/query-keys';
import { DOCTOR_STATUS_LABELS, toOptions } from '@/lib/format/labels';
import { taxonomiesApi } from '@/features/taxonomies/client';
import { taxonomyQuery } from '@/features/taxonomies/queries';
import { createDoctorSchema, type CreateDoctorInput, type DoctorDto, type UpdateDoctorInput } from '@/shared';
import { doctorsApi } from './client';
import { doctorDetailQuery, doctorFacetsQuery } from './queries';

type FormInput = z.input<typeof createDoctorSchema>;

const FORM_ID = 'doctor-form';
const idFor = (field: string) => `${FORM_ID}-${field}`;
const LABELS: Record<string, string> = {
  name: 'Name',
  specialization: 'Specialization',
  hospital: 'Hospital',
  phone: 'Phone',
  email: 'Email',
  status: 'Status',
};

const emptyValues: FormInput = {
  name: '',
  specialization: '',
  hospital: '',
  phone: '',
  email: '',
  status: 'ACTIVE',
};

const toFormValues = (d: DoctorDto): FormInput => ({
  name: d.name,
  specialization: d.specialization.key,
  hospital: d.hospital,
  phone: d.phone,
  email: d.email,
  status: d.status,
});

interface DoctorSheetProps {
  mode: 'create' | 'edit';
  /** The doctor to edit (edit mode). Loaded fresh from the detail query. */
  doctorId?: string | null;
  onClose: () => void;
}

export function DoctorSheet({ mode, doctorId, onClose }: DoctorSheetProps) {
  const detail = useQuery({
    ...doctorDetailQuery(doctorsApi, doctorId ?? ''),
    enabled: mode === 'edit' && Boolean(doctorId),
  });

  // Edit forms mount only once the doctor has loaded, so defaultValues are always the real record.
  if (mode === 'edit' && !detail.data) {
    return (
      <FormSheet
        open
        onClose={onClose}
        title="Edit doctor"
        zone="ceil"
        formId={FORM_ID}
        submitLabel="Save changes"
        isSubmitting
        isDirty={false}
      >
        <p className="py-10 text-center text-body text-ink-muted" role="status">
          {detail.isError ? errorMessage(detail.error) : 'Loading doctor'}
        </p>
      </FormSheet>
    );
  }

  return <DoctorForm mode={mode} doctor={detail.data} onClose={onClose} />;
}

function DoctorForm({
  mode,
  doctor,
  onClose,
}: {
  mode: 'create' | 'edit';
  doctor: DoctorDto | undefined;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [conflict, setConflict] = React.useState(false);
  const [formMessage, setFormMessage] = React.useState<string | null>(null);
  const summaryRef = React.useRef<HTMLDivElement>(null);

  const specializations = useQuery(taxonomyQuery(taxonomiesApi, 'SPECIALIZATION'));
  const facets = useQuery(doctorFacetsQuery(doctorsApi));

  const form = useForm<FormInput, unknown, CreateDoctorInput>({
    resolver: withFriendlyMessages(zodResolver(createDoctorSchema)),
    mode: 'onTouched',
    defaultValues: doctor ? toFormValues(doctor) : emptyValues,
  });
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty, dirtyFields },
  } = form;

  const specOptions = React.useMemo(() => {
    const list = (specializations.data ?? []).map((s) => ({ value: s.key, label: s.label }));
    // A retired specialization stays selectable on the record that uses it.
    if (doctor && !list.some((o) => o.value === doctor.specialization.key)) {
      list.push({ value: doctor.specialization.key, label: `${doctor.specialization.label} (retired)` });
    }
    return list;
  }, [specializations.data, doctor]);

  const hospitalOptions = (facets.data?.hospitals ?? []).map((h) => ({
    value: h.label,
    label: h.label,
    hint: String(h.count),
  }));

  const mutation = useMutation({
    mutationFn: async (values: CreateDoctorInput) => {
      if (mode === 'create') return (await doctorsApi.create(values)).data;
      // PATCH only what changed, plus the version the edit started from.
      const patch: Record<string, unknown> = {};
      for (const key of Object.keys(dirtyFields) as (keyof CreateDoctorInput)[]) patch[key] = values[key];
      return (
        await doctorsApi.update(doctor!.id, { ...patch, version: doctor!.version } as UpdateDoctorInput)
      ).data;
    },
    onSuccess: async (saved) => {
      queryClient.setQueryData(qk.doctors.detail(saved.id), saved);
      await invalidateAfterDoctorWrite(queryClient);
      if (mode === 'create') {
        toast.success('Doctor added', {
          description: saved.name,
          action: { label: 'View', onClick: () => router.push(`/doctors/${saved.id}` as never) },
        });
      } else {
        toast.success('Changes saved');
      }
      onClose();
    },
    onError: (error) => {
      if (isApiError(error)) {
        if (error.is('VERSION_CONFLICT')) {
          setConflict(true);
          return;
        }
        if (error.is('DOCTOR_EMAIL_TAKEN')) {
          setError('email', { type: 'server', message: 'Another doctor already uses this email' });
          return;
        }
        const fields = error.fieldErrors();
        let unmapped = false;
        for (const [field, message] of Object.entries(fields)) {
          if (field in LABELS) setError(field as keyof FormInput, { type: 'server', message });
          else unmapped = true;
        }
        if (Object.keys(fields).length === 0 || unmapped) setFormMessage(error.message);
        else summaryRef.current?.focus();
      } else {
        setFormMessage(errorMessage(error));
      }
    },
  });

  // handleSubmit is called inside the handler so the refs it touches are only read in an event.
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) =>
    handleSubmit(
      (values) => {
        setFormMessage(null);
        if (mode === 'edit' && Object.keys(dirtyFields).length === 0) {
          onClose();
          return;
        }
        mutation.mutate(values);
      },
      () => {
        // Move focus to the summary so assistive tech announces what is wrong, then to the first field.
        requestAnimationFrame(() => summaryRef.current?.focus());
      },
    )(event);

  const items = flattenErrors(errors);

  return (
    <>
      <FormSheet
        open
        onClose={onClose}
        title={mode === 'create' ? 'Add doctor' : 'Edit doctor'}
        description={
          mode === 'create' ? 'Create a doctor profile. You can add patients afterwards.' : undefined
        }
        zone="ceil"
        formId={FORM_ID}
        submitLabel={mode === 'create' ? 'Add doctor' : 'Save changes'}
        isSubmitting={mutation.isPending}
        isDirty={isDirty}
      >
        <form id={FORM_ID} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          <ErrorSummary ref={summaryRef} items={items} idFor={idFor} message={formMessage} labels={LABELS} />

          <Field label="Name" htmlFor={idFor('name')} required error={errors.name?.message}>
            <Input
              id={idFor('name')}
              autoComplete="off"
              placeholder="Arif Rahman"
              {...describedBy(idFor('name'), { error: Boolean(errors.name) })}
              {...register('name')}
            />
          </Field>

          <Field
            label="Specialization"
            htmlFor={idFor('specialization')}
            required
            error={errors.specialization?.message}
          >
            <Controller
              control={control}
              name="specialization"
              render={({ field }) => (
                <Select
                  id={idFor('specialization')}
                  value={field.value || undefined}
                  onValueChange={field.onChange}
                  options={specOptions}
                  placeholder={specializations.isLoading ? 'Loading' : 'Choose a specialization'}
                  invalid={Boolean(errors.specialization)}
                />
              )}
            />
          </Field>

          <Field label="Hospital" htmlFor={idFor('hospital')} required error={errors.hospital?.message}>
            <Controller
              control={control}
              name="hospital"
              render={({ field }) => (
                <Combobox
                  id={idFor('hospital')}
                  value={field.value || undefined}
                  onValueChange={(v) => field.onChange(v ?? '')}
                  options={hospitalOptions}
                  allowCustom
                  placeholder="Choose or type a hospital"
                  searchPlaceholder="Search or type a new name"
                  emptyText="Type a name to add it"
                  invalid={Boolean(errors.hospital)}
                />
              )}
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Phone"
              htmlFor={idFor('phone')}
              required
              hint="Include the country code, e.g. +44 20 7946 0958"
              error={errors.phone?.message}
            >
              <Input
                id={idFor('phone')}
                type="tel"
                inputMode="tel"
                autoComplete="off"
                placeholder="+880 1712 345678"
                {...describedBy(idFor('phone'), { error: Boolean(errors.phone), hint: true })}
                {...register('phone')}
              />
            </Field>
            <Field label="Email" htmlFor={idFor('email')} required error={errors.email?.message}>
              <Input
                id={idFor('email')}
                type="email"
                autoComplete="off"
                placeholder="name@hospital.org"
                {...describedBy(idFor('email'), { error: Boolean(errors.email) })}
                {...register('email')}
              />
            </Field>
          </div>

          <Field label="Status" htmlFor={idFor('status')} error={errors.status?.message}>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <SegmentedControl
                  id={idFor('status')}
                  aria-label="Status"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={toOptions(DOCTOR_STATUS_LABELS)}
                />
              )}
            />
          </Field>
        </form>
      </FormSheet>

      <VersionConflictDialog
        open={conflict}
        onOpenChange={setConflict}
        noun="doctor"
        onReload={async () => {
          if (!doctor) return;
          const fresh = await queryClient.fetchQuery({
            ...doctorDetailQuery(doctorsApi, doctor.id),
            staleTime: 0,
          });
          reset(toFormValues(fresh));
          setConflict(false);
        }}
      />
    </>
  );
}
