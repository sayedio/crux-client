'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { VersionConflictDialog } from '@/components/feedback/confirm-dialog';
import { ErrorSummary, flattenErrors } from '@/components/form/error-summary';
import { FormSheet } from '@/components/form/form-sheet';
import { Combobox } from '@/components/ui/combobox';
import { DatePicker } from '@/components/ui/date-picker';
import { describedBy, Field, Input, Textarea } from '@/components/ui/field';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Select } from '@/components/ui/select';
import { SeverityMeter } from '@/components/ui/severity-meter';
import { doctorsApi } from '@/features/doctors/client';
import { doctorOptionsQuery } from '@/features/doctors/queries';
import { taxonomiesApi } from '@/features/taxonomies/client';
import { taxonomyQuery } from '@/features/taxonomies/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { errorMessage, isApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/cn';
import { ageFromDob, toLocalDateString } from '@/lib/format/date';
import { BLOOD_GROUP_OPTIONS, CARE_STATUS_LABELS, GENDER_LABELS, toOptions } from '@/lib/format/labels';
import { withDoctorPrefix } from '@/lib/format/person';
import { invalidateAfterPatientWrite } from '@/lib/query/invalidate';
import { qk } from '@/lib/query/query-keys';
import { SEVERITIES, type DoctorOptionDto, type PatientDto, type UpdatePatientInput } from '@/shared';
import { patientsApi } from './client';
import {
  emptyPatientValues,
  patientResolver,
  patientToFormValues,
  type PatientFormValues,
} from './patient-form';
import { patientDetailQuery } from './queries';

const FORM_ID = 'patient-form';
const idFor = (field: string) => `${FORM_ID}-${field.replace(/\./g, '-')}`;
const LABELS: Record<string, string> = {
  name: 'Name',
  dateOfBirth: 'Date of birth',
  gender: 'Sex',
  phone: 'Phone',
  email: 'Email',
  bloodGroup: 'Blood group',
  condition: 'Condition',
  severity: 'Severity',
  careStatus: 'Care status',
  intakeDate: 'Intake date',
  dischargedAt: 'Discharge date',
  notes: 'Notes',
  doctorIds: 'Doctors',
  'address.line1': 'Address',
};

interface PatientSheetProps {
  mode: 'create' | 'edit';
  patientId?: string | null;
  /** Create the patient under this doctor: the doctor is fixed and the picker is hidden. */
  fixedDoctor?: { id: string; name: string };
  onClose: () => void;
  onCreated?: (patient: PatientDto) => void;
}

export function PatientSheet(props: PatientSheetProps) {
  const detail = useQuery({
    ...patientDetailQuery(patientsApi, props.patientId ?? ''),
    enabled: props.mode === 'edit' && Boolean(props.patientId),
  });

  if (props.mode === 'edit' && !detail.data) {
    return (
      <FormSheet
        open
        onClose={props.onClose}
        title="Edit patient"
        zone="scrub"
        formId={FORM_ID}
        submitLabel="Save changes"
        isSubmitting
        isDirty={false}
      >
        <p className="py-10 text-center text-body text-ink-muted" role="status">
          {detail.isError ? errorMessage(detail.error) : 'Loading patient'}
        </p>
      </FormSheet>
    );
  }
  return <PatientForm {...props} patient={detail.data} />;
}

function PatientForm({
  mode,
  patient,
  fixedDoctor,
  onClose,
  onCreated,
}: PatientSheetProps & { patient: PatientDto | undefined }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [conflict, setConflict] = React.useState(false);
  const [formMessage, setFormMessage] = React.useState<string | null>(null);
  const [addressOpen, setAddressOpen] = React.useState(() =>
    Boolean(patient?.address && Object.values(patient.address).some(Boolean)),
  );
  const summaryRef = React.useRef<HTMLDivElement>(null);

  const conditions = useQuery(taxonomyQuery(taxonomiesApi, 'CONDITION'));
  const withDoctors = mode === 'create' && !fixedDoctor;

  const form = useForm<PatientFormValues, unknown, Record<string, unknown>>({
    resolver: patientResolver(withDoctors) as never,
    mode: 'onTouched',
    defaultValues: patient ? patientToFormValues(patient) : emptyPatientValues(),
  });
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors, isDirty, dirtyFields },
  } = form;

  const careStatus = useWatch({ control, name: 'careStatus' });
  const dob = useWatch({ control, name: 'dateOfBirth' });
  const notes = useWatch({ control, name: 'notes' });
  const doctorIds = useWatch({ control, name: 'doctorIds' });
  const age = dob ? ageFromDob(dob) : undefined;
  const today = toLocalDateString(new Date());

  const conditionOptions = React.useMemo(() => {
    const list = (conditions.data ?? []).map((c) => ({ value: c.key, label: c.label }));
    if (patient && !list.some((o) => o.value === patient.condition.key)) {
      list.push({ value: patient.condition.key, label: `${patient.condition.label} (retired)` });
    }
    return list;
  }, [conditions.data, patient]);

  /* Doctors picker (create from the Patients page only) */
  const [doctorQuery, setDoctorQuery] = React.useState('');
  const debouncedDoctorQuery = useDebouncedValue(doctorQuery, 250);
  const doctorResults = useQuery({
    ...doctorOptionsQuery(doctorsApi, debouncedDoctorQuery),
    enabled: withDoctors,
  });
  const [chosenDoctors, setChosenDoctors] = React.useState<Record<string, DoctorOptionDto>>({});
  const doctorOptions = React.useMemo(() => {
    const map = new Map<string, DoctorOptionDto>(Object.entries(chosenDoctors));
    for (const d of doctorResults.data ?? []) map.set(d.id, d);
    return [...map.values()].map((d) => ({
      value: d.id,
      label: withDoctorPrefix(d.name),
      description: `${d.specialization.label}, ${d.hospital}`,
      hint: d.code,
    }));
  }, [doctorResults.data, chosenDoctors]);

  const mutation = useMutation({
    mutationFn: async (values: Record<string, unknown>) => {
      if (mode === 'create') {
        if (fixedDoctor) {
          const { doctorIds: _ignored, ...body } = values;
          return (await doctorsApi.createPatient(fixedDoctor.id, body as never)).data;
        }
        return (await patientsApi.create(values as never)).data;
      }
      // PATCH only what changed, plus the version the edit started from.
      const patch: Record<string, unknown> = {};
      for (const key of Object.keys(dirtyFields)) {
        if (key === 'doctorIds') continue;
        patch[key] = values[key];
      }
      if ('careStatus' in patch) patch['dischargedAt'] = values['dischargedAt'];
      return (
        await patientsApi.update(patient!.id, { ...patch, version: patient!.version } as UpdatePatientInput)
      ).data;
    },
    onSuccess: async (saved) => {
      queryClient.setQueryData(qk.patients.detail(saved.id), saved);
      await invalidateAfterPatientWrite(queryClient);
      if (mode === 'create') {
        toast.success('Patient added', {
          description: saved.name,
          action: { label: 'View', onClick: () => router.push(`/patients/${saved.id}` as never) },
        });
        onCreated?.(saved);
      } else {
        toast.success('Changes saved');
      }
      onClose();
    },
    onError: (error) => {
      if (!isApiError(error)) {
        setFormMessage(errorMessage(error));
        return;
      }
      if (error.is('VERSION_CONFLICT')) {
        setConflict(true);
        return;
      }
      if (error.is('PATIENT_DOCTOR_LIMIT')) {
        setError('doctorIds', { type: 'server', message: 'A patient can have at most 10 doctors' });
        return;
      }
      const fields = error.fieldErrors();
      let unmapped = false;
      for (const [field, message] of Object.entries(fields)) {
        if (field in LABELS) setError(field as keyof PatientFormValues, { type: 'server', message });
        else unmapped = true;
      }
      if (Object.keys(fields).length === 0 || unmapped) setFormMessage(error.message);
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
      () => requestAnimationFrame(() => summaryRef.current?.focus()),
    )(event);

  const items = flattenErrors(errors);
  const title = mode === 'create' ? 'Add patient' : 'Edit patient';

  return (
    <>
      <FormSheet
        open
        onClose={onClose}
        title={title}
        description={
          fixedDoctor
            ? `This patient is added to ${withDoctorPrefix(fixedDoctor.name)}'s list.`
            : mode === 'create'
              ? 'Add a patient and, if you like, choose who cares for them.'
              : undefined
        }
        zone="scrub"
        formId={FORM_ID}
        submitLabel={mode === 'create' ? 'Add patient' : 'Save changes'}
        isSubmitting={mutation.isPending}
        isDirty={isDirty}
      >
        <form id={FORM_ID} onSubmit={onSubmit} noValidate className="flex flex-col gap-7">
          <ErrorSummary ref={summaryRef} items={items} idFor={idFor} message={formMessage} labels={LABELS} />

          <fieldset className="flex flex-col gap-5">
            <legend className="mb-3 text-title-3">Identity</legend>
            <Field label="Name" htmlFor={idFor('name')} required error={errors.name?.message}>
              <Input
                id={idFor('name')}
                autoComplete="off"
                placeholder="Jane Doe"
                {...describedBy(idFor('name'), { error: Boolean(errors.name) })}
                {...register('name')}
              />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Date of birth"
                htmlFor={idFor('dateOfBirth')}
                required
                error={errors.dateOfBirth?.message}
                hint={age !== undefined ? `Age ${age}` : undefined}
              >
                <Controller
                  control={control}
                  name="dateOfBirth"
                  render={({ field }) => (
                    <DatePicker
                      id={idFor('dateOfBirth')}
                      value={field.value || undefined}
                      onValueChange={(v) => field.onChange(v ?? '')}
                      max={today}
                      defaultMonth="1990-01-01"
                      placeholder="Pick a date"
                      invalid={Boolean(errors.dateOfBirth)}
                    />
                  )}
                />
              </Field>
              <Field label="Sex" htmlFor={idFor('gender')} required error={errors.gender?.message}>
                <Controller
                  control={control}
                  name="gender"
                  render={({ field }) => (
                    <Select
                      id={idFor('gender')}
                      value={field.value || undefined}
                      onValueChange={field.onChange}
                      options={toOptions(GENDER_LABELS)}
                      placeholder="Choose"
                      invalid={Boolean(errors.gender)}
                    />
                  )}
                />
              </Field>
            </div>
            <Field label="Blood group" htmlFor={idFor('bloodGroup')} error={errors.bloodGroup?.message}>
              <Controller
                control={control}
                name="bloodGroup"
                render={({ field }) => (
                  <Select
                    id={idFor('bloodGroup')}
                    value={field.value || undefined}
                    onValueChange={field.onChange}
                    options={BLOOD_GROUP_OPTIONS}
                    placeholder="Not recorded"
                  />
                )}
              />
            </Field>
          </fieldset>

          <fieldset className="flex flex-col gap-5">
            <legend className="mb-3 text-title-3">Contact</legend>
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
              <Field label="Email" htmlFor={idFor('email')} error={errors.email?.message}>
                <Input
                  id={idFor('email')}
                  type="email"
                  autoComplete="off"
                  placeholder="Optional"
                  {...describedBy(idFor('email'), { error: Boolean(errors.email) })}
                  {...register('email')}
                />
              </Field>
            </div>
            <div>
              <button
                type="button"
                aria-expanded={addressOpen}
                onClick={() => setAddressOpen((o) => !o)}
                className="inline-flex h-9 items-center gap-1.5 rounded-control text-label text-ink hover:text-ink-muted"
              >
                <ChevronDown
                  className={cn('size-4 transition-transform', addressOpen && 'rotate-180')}
                  aria-hidden
                />
                {addressOpen ? 'Hide address' : 'Add address'}
              </button>
              {addressOpen && (
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label="Street" htmlFor={idFor('address.line1')} className="sm:col-span-2">
                    <Input id={idFor('address.line1')} autoComplete="off" {...register('address.line1')} />
                  </Field>
                  <Field label="City" htmlFor={idFor('address.city')}>
                    <Input id={idFor('address.city')} autoComplete="off" {...register('address.city')} />
                  </Field>
                  <Field label="State or region" htmlFor={idFor('address.state')}>
                    <Input id={idFor('address.state')} autoComplete="off" {...register('address.state')} />
                  </Field>
                  <Field label="Postal code" htmlFor={idFor('address.postalCode')}>
                    <Input
                      id={idFor('address.postalCode')}
                      autoComplete="off"
                      {...register('address.postalCode')}
                    />
                  </Field>
                  <Field label="Country" htmlFor={idFor('address.country')}>
                    <Input
                      id={idFor('address.country')}
                      autoComplete="off"
                      {...register('address.country')}
                    />
                  </Field>
                </div>
              )}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-5">
            <legend className="mb-3 text-title-3">Care</legend>
            <Field label="Condition" htmlFor={idFor('condition')} required error={errors.condition?.message}>
              <Controller
                control={control}
                name="condition"
                render={({ field }) => (
                  <Select
                    id={idFor('condition')}
                    value={field.value || undefined}
                    onValueChange={field.onChange}
                    options={conditionOptions}
                    placeholder={conditions.isLoading ? 'Loading' : 'Choose a condition'}
                    invalid={Boolean(errors.condition)}
                  />
                )}
              />
            </Field>

            <Controller
              control={control}
              name="severity"
              render={({ field }) => (
                <fieldset>
                  <legend className="mb-1.5 text-label text-ink">Severity</legend>
                  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Severity">
                    {SEVERITIES.map((s) => (
                      <label
                        key={s}
                        className={cn(
                          'flex min-h-12 cursor-pointer items-center rounded-control border px-3.5 transition-colors',
                          'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus',
                          field.value === s
                            ? 'border-ink bg-surface-2'
                            : 'border-line-strong bg-surface hover:border-ink-muted',
                        )}
                      >
                        <input
                          id={s === 'LOW' ? idFor('severity') : undefined}
                          type="radio"
                          name="severity"
                          value={s}
                          checked={field.value === s}
                          onChange={() => field.onChange(s)}
                          className="sr-only"
                        />
                        <SeverityMeter level={s} />
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            />

            <Field label="Care status" htmlFor={idFor('careStatus')} error={errors.careStatus?.message}>
              <Controller
                control={control}
                name="careStatus"
                render={({ field }) => (
                  <SegmentedControl
                    id={idFor('careStatus')}
                    aria-label="Care status"
                    value={field.value}
                    onValueChange={(v) => {
                      field.onChange(v);
                      if (v !== 'DISCHARGED') setValue('dischargedAt', '', { shouldDirty: true });
                    }}
                    options={toOptions(CARE_STATUS_LABELS)}
                  />
                )}
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Intake date"
                htmlFor={idFor('intakeDate')}
                required
                error={errors.intakeDate?.message}
              >
                <Controller
                  control={control}
                  name="intakeDate"
                  render={({ field }) => (
                    <DatePicker
                      id={idFor('intakeDate')}
                      value={field.value || undefined}
                      onValueChange={(v) => field.onChange(v ?? '')}
                      max={today}
                      yearsBack={30}
                      invalid={Boolean(errors.intakeDate)}
                    />
                  )}
                />
              </Field>
              {careStatus === 'DISCHARGED' && (
                <Field
                  label="Discharge date"
                  htmlFor={idFor('dischargedAt')}
                  required
                  error={errors.dischargedAt?.message}
                >
                  <Controller
                    control={control}
                    name="dischargedAt"
                    render={({ field }) => (
                      <DatePicker
                        id={idFor('dischargedAt')}
                        value={field.value || undefined}
                        onValueChange={(v) => field.onChange(v ?? '')}
                        max={today}
                        yearsBack={30}
                        invalid={Boolean(errors.dischargedAt)}
                      />
                    )}
                  />
                </Field>
              )}
            </div>
          </fieldset>

          <Field
            label="Notes"
            htmlFor={idFor('notes')}
            error={errors.notes?.message}
            aside={`${notes.length} / 2000`}
          >
            <Textarea
              id={idFor('notes')}
              rows={4}
              maxLength={2000}
              placeholder="Anything the next person should know"
              {...describedBy(idFor('notes'), { error: Boolean(errors.notes) })}
              {...register('notes')}
            />
          </Field>

          {withDoctors && (
            <Field
              label="Doctors"
              htmlFor={idFor('doctorIds')}
              hint="Optional. A patient can have up to 10 doctors."
              error={errors.doctorIds?.message}
            >
              <Combobox
                id={idFor('doctorIds')}
                multiple
                max={10}
                value={doctorIds}
                onValueChange={(ids) => {
                  setChosenDoctors((prev) => {
                    const next = { ...prev };
                    for (const d of doctorResults.data ?? []) if (ids.includes(d.id)) next[d.id] = d;
                    return next;
                  });
                  setValue('doctorIds', ids, { shouldDirty: true });
                }}
                options={doctorOptions}
                onSearchChange={setDoctorQuery}
                loading={doctorResults.isFetching}
                placeholder="Choose doctors"
                searchPlaceholder="Search doctors by name or code"
                emptyText="No doctors found"
              />
              {doctorIds.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2" aria-label="Chosen doctors">
                  {doctorIds.map((id) => {
                    const d = chosenDoctors[id];
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          onClick={() =>
                            setValue(
                              'doctorIds',
                              doctorIds.filter((x) => x !== id),
                              { shouldDirty: true },
                            )
                          }
                          aria-label={`Remove ${d ? withDoctorPrefix(d.name) : 'doctor'}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-ceil-tint ps-3 pe-2 text-label text-ceil hover:bg-ceil-tint/70"
                        >
                          {d ? withDoctorPrefix(d.name) : 'Doctor'}
                          <X className="size-3.5" aria-hidden />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Field>
          )}
        </form>
      </FormSheet>

      <VersionConflictDialog
        open={conflict}
        onOpenChange={setConflict}
        noun="patient"
        onReload={async () => {
          if (!patient) return;
          const fresh = await queryClient.fetchQuery({
            ...patientDetailQuery(patientsApi, patient.id),
            staleTime: 0,
          });
          reset(patientToFormValues(fresh));
          setConflict(false);
        }}
      />
    </>
  );
}
