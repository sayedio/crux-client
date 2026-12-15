'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Sparkles } from 'lucide-react';
import * as React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';
import { ErrorSummary, flattenErrors } from '@/components/form/error-summary';
import { FormSheet } from '@/components/form/form-sheet';
import { Button } from '@/components/ui/button';
import { describedBy, Field, Input } from '@/components/ui/field';
import { Select } from '@/components/ui/select';
import { errorMessage, isApiError } from '@/lib/api/api-error';
import { withFriendlyMessages } from '@/lib/forms/friendly-resolver';
import { ROLE_LABELS, toOptions } from '@/lib/format/labels';
import { generatePassword } from '@/lib/password';
import { qk } from '@/lib/query/query-keys';
import { createUserSchema, type CreateUserInput } from '@/shared';
import { usersApi } from './client';

type FormInput = z.input<typeof createUserSchema>;

const FORM_ID = 'user-form';
const idFor = (field: string) => `${FORM_ID}-${field}`;
const LABELS: Record<string, string> = {
  name: 'Name',
  email: 'Email',
  role: 'Role',
  password: 'Temporary password',
};

const ROLE_HINT: Record<string, string> = {
  SUPER_ADMIN: 'Everything, including managing other users.',
  ADMIN: 'Manages doctors, patients, assignments and vocabularies.',
  VIEWER: 'Can look, cannot change anything.',
};

/** The one-time password needs to be copied by whoever creates the account, so it is shown in the open. */
export function CopyablePassword({
  value,
  onChange,
  id,
  invalid,
  describedById,
  inputRef,
}: {
  value: string;
  onChange: (value: string) => void;
  id: string;
  invalid: boolean;
  describedById?: string;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  const [copied, setCopied] = React.useState(false);
  return (
    <div className="flex gap-2">
      <Input
        id={id}
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
        spellCheck={false}
        className="tnum font-mono"
        data-invalid={invalid || undefined}
        aria-describedby={describedById}
      />
      <Button
        variant="secondary"
        className="shrink-0"
        onClick={() => {
          onChange(generatePassword());
          setCopied(false);
        }}
      >
        <Sparkles /> Generate
      </Button>
      <Button
        variant="secondary"
        className="shrink-0"
        disabled={!value}
        aria-label="Copy password"
        onClick={() => {
          void navigator.clipboard.writeText(value).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
          });
        }}
      >
        {copied ? <Check /> : <Copy />}
        <span className="sr-only sm:not-sr-only">{copied ? 'Copied' : 'Copy'}</span>
      </Button>
    </div>
  );
}

export function UserSheet({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [formMessage, setFormMessage] = React.useState<string | null>(null);
  const summaryRef = React.useRef<HTMLDivElement>(null);

  const form = useForm<FormInput, unknown, CreateUserInput>({
    resolver: withFriendlyMessages(zodResolver(createUserSchema)),
    mode: 'onTouched',
    defaultValues: { name: '', email: '', role: 'VIEWER', password: '' },
  });
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = form;

  const mutation = useMutation({
    mutationFn: async (values: CreateUserInput) => (await usersApi.create(values)).data,
    onSuccess: async (user) => {
      await queryClient.invalidateQueries({ queryKey: qk.users.all });
      toast.success('User added', { description: `${user.name} can sign in with the temporary password.` });
      onClose();
    },
    onError: (error) => {
      if (isApiError(error)) {
        if (error.is('USER_EMAIL_TAKEN')) {
          setError('email', { type: 'server', message: 'Another user already uses this email' });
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

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) =>
    handleSubmit(
      (values) => {
        setFormMessage(null);
        mutation.mutate(values);
      },
      () => {
        requestAnimationFrame(() => summaryRef.current?.focus());
      },
    )(event);

  return (
    <FormSheet
      open
      onClose={onClose}
      title="Add user"
      description="They sign in with this email and the temporary password, then can change it in Settings."
      zone="ink"
      formId={FORM_ID}
      submitLabel="Add user"
      isSubmitting={mutation.isPending}
      isDirty={isDirty}
    >
      <form id={FORM_ID} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <ErrorSummary
          ref={summaryRef}
          items={flattenErrors(errors)}
          idFor={idFor}
          message={formMessage}
          labels={LABELS}
        />

        <Field label="Name" htmlFor={idFor('name')} required error={errors.name?.message}>
          <Input
            id={idFor('name')}
            autoComplete="off"
            placeholder="Sara Khan"
            {...describedBy(idFor('name'), { error: Boolean(errors.name) })}
            {...register('name')}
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

        <Controller
          control={control}
          name="role"
          render={({ field }) => (
            <Field
              label="Role"
              htmlFor={idFor('role')}
              required
              error={errors.role?.message}
              hint={ROLE_HINT[field.value]}
            >
              <Select
                id={idFor('role')}
                value={field.value}
                onValueChange={field.onChange}
                options={toOptions(ROLE_LABELS)}
                invalid={Boolean(errors.role)}
              />
            </Field>
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field }) => (
            <Field
              label="Temporary password"
              htmlFor={idFor('password')}
              required
              error={errors.password?.message}
              hint="At least 12 characters with a letter and a number. Share it with them privately."
            >
              <CopyablePassword
                id={idFor('password')}
                value={field.value}
                onChange={field.onChange}
                inputRef={field.ref}
                invalid={Boolean(errors.password)}
                describedById={`${idFor('password')}-hint`}
              />
            </Field>
          )}
        />
      </form>
    </FormSheet>
  );
}
