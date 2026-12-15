'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Check, Circle, LogOut } from 'lucide-react';
import { RadioGroup } from 'radix-ui';
import { useTheme } from 'next-themes';
import * as React from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { ConfirmDialog } from '@/components/feedback/confirm-dialog';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { describedBy, Field } from '@/components/ui/field';
import { PasswordInput } from '@/components/ui/password-input';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { createAuthApi } from '@/features/auth/api';
import { useSession } from '@/features/auth/session-provider';
import { useSignOut } from '@/features/auth/use-sign-out';
import { errorMessage, isApiError } from '@/lib/api/api-error';
import { clientFetcher } from '@/lib/api/client-fetcher';
import { cn } from '@/lib/cn';
import { useDensity, type Density } from '@/lib/density';
import { withFriendlyMessages } from '@/lib/forms/friendly-resolver';
import { ROLE_LABELS } from '@/lib/format/labels';
import { DateText } from '@/lib/format/time';
import { passwordSchema } from '@/shared';

const authApi = createAuthApi(clientFetcher);

const ROLE_BLURB = {
  SUPER_ADMIN: 'Full access, including user management.',
  ADMIN: 'Can manage doctors, patients, assignments and vocabularies.',
  VIEWER: 'View-only access. Doctors, patients and the dashboard are read-only.',
} as const;

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  const id = React.useId();
  return (
    <section aria-labelledby={id} className="panel p-5 sm:p-6">
      <h2 id={id} className="text-title-3">
        {title}
      </h2>
      {description && <p className="mt-0.5 text-body text-ink-muted">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

/* ----------------------------------------------------------------- account */

function AccountCard() {
  const { user } = useSession();
  return (
    <Card title="Account">
      <div className="flex items-center gap-4">
        <Avatar name={user.name} zone="ink" size="lg" />
        <div className="min-w-0">
          <p className="truncate text-title-3">{user.name}</p>
          <p className="truncate text-body text-ink-muted">{user.email}</p>
        </div>
      </div>
      <dl className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
        <div>
          <dt className="text-caption text-ink-muted">Role</dt>
          <dd className="mt-0.5 text-body font-semibold">{ROLE_LABELS[user.role]}</dd>
          <dd className="mt-0.5 text-caption text-ink-muted">{ROLE_BLURB[user.role]}</dd>
        </div>
        <div>
          <dt className="text-caption text-ink-muted">Last sign-in</dt>
          <dd className="mt-0.5 text-body">
            {user.lastLoginAt ? (
              <DateText value={user.lastLoginAt} variant="datetime" />
            ) : (
              'This is your first'
            )}
          </dd>
        </div>
      </dl>
    </Card>
  );
}

/* ---------------------------------------------------------------- password */

const formSchema = z
  .object({
    currentPassword: z.string().min(1, { error: 'Enter your current password' }).max(128),
    newPassword: passwordSchema,
    confirm: z.string().min(1, { error: 'Type the new password again' }),
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    error: 'New password must be different from the current one',
    path: ['newPassword'],
  })
  .refine((v) => v.confirm === v.newPassword, {
    error: 'The two passwords don\u2019t match',
    path: ['confirm'],
  });

type FormValues = z.input<typeof formSchema>;

function Rule({ met, children }: { met: boolean; children: React.ReactNode }) {
  return (
    <li className={cn('flex items-center gap-2 text-caption', met ? 'text-scrub' : 'text-ink-muted')}>
      {met ? <Check className="size-3.5" aria-hidden /> : <Circle className="size-3.5" aria-hidden />}
      <span>
        {children}
        <span className="sr-only">{met ? ', done' : ', not yet'}</span>
      </span>
    </li>
  );
}

function PasswordCard() {
  const form = useForm<FormValues>({
    resolver: withFriendlyMessages(zodResolver(formSchema)),
    mode: 'onTouched',
    defaultValues: { currentPassword: '', newPassword: '', confirm: '' },
  });
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = form;
  const [current, next] = useWatch({ control, name: ['currentPassword', 'newPassword'] });

  const mutation = useMutation({
    mutationFn: (values: z.output<typeof formSchema>) =>
      authApi.changePassword({ currentPassword: values.currentPassword, newPassword: values.newPassword }),
    onSuccess: () => {
      toast.success('Password changed');
      reset();
    },
    onError: (error) => {
      if (isApiError(error) && error.is('AUTH_INVALID_CREDENTIALS')) {
        setError('currentPassword', { type: 'server', message: 'That isn\u2019t your current password' });
        return;
      }
      if (isApiError(error)) {
        const fields = error.fieldErrors();
        if (fields.newPassword) {
          setError('newPassword', { type: 'server', message: fields.newPassword });
          return;
        }
      }
      toast.error(errorMessage(error));
    },
  });

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) =>
    handleSubmit((values) => mutation.mutate(formSchema.parse(values)))(event);

  return (
    <Card
      title="Change password"
      description="Use a long, unique password. You stay signed in on this device."
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Field label="Current password" htmlFor="pw-current" required error={errors.currentPassword?.message}>
          <PasswordInput
            id="pw-current"
            autoComplete="current-password"
            {...describedBy('pw-current', { error: Boolean(errors.currentPassword) })}
            {...register('currentPassword')}
          />
        </Field>
        <Field label="New password" htmlFor="pw-new" required error={errors.newPassword?.message}>
          <PasswordInput
            id="pw-new"
            autoComplete="new-password"
            aria-describedby="pw-rules"
            data-invalid={Boolean(errors.newPassword) || undefined}
            {...register('newPassword')}
          />
        </Field>
        <ul id="pw-rules" className="-mt-1 grid gap-1 sm:grid-cols-2" aria-label="Password rules">
          <Rule met={next.length >= 12}>At least 12 characters</Rule>
          <Rule met={/[A-Za-z]/.test(next)}>A letter</Rule>
          <Rule met={/\d/.test(next)}>A number</Rule>
          <Rule met={next.length > 0 && next !== current}>Different from the current one</Rule>
        </ul>
        <Field label="Confirm new password" htmlFor="pw-confirm" required error={errors.confirm?.message}>
          <PasswordInput
            id="pw-confirm"
            autoComplete="new-password"
            {...describedBy('pw-confirm', { error: Boolean(errors.confirm) })}
            {...register('confirm')}
          />
        </Field>
        <div className="flex justify-end pt-1">
          <Button type="submit" loading={mutation.isPending}>
            Change password
          </Button>
        </div>
      </form>
    </Card>
  );
}

/* ---------------------------------------------------------------- sessions */

function SessionsCard() {
  const signOut = useSignOut();
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  return (
    <Card
      title="Sessions"
      description="Signed in somewhere you no longer use? Sign out of every device, including this one."
    >
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <LogOut /> Sign out everywhere
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Sign out of all devices?"
        description="You will be signed out here too and will need to sign in again."
        confirmLabel="Sign out everywhere"
        tone="danger"
        loading={busy}
        onConfirm={async () => {
          setBusy(true);
          await signOut(true);
        }}
      />
    </Card>
  );
}

/* -------------------------------------------------------------- appearance */

type ThemeChoice = 'system' | 'light' | 'dark';

/** A tiny page drawn with the real tokens, so each card shows the actual theme. */
function MiniPage({ mode }: { mode: 'light' | 'dark' }) {
  return (
    <div data-theme={mode} className="flex size-full bg-canvas">
      <div className="w-1/4 border-e border-line bg-surface p-1.5">
        <span className="block h-1.5 w-full rounded-full bg-ink" />
        <span className="mt-1.5 block h-1.5 w-3/4 rounded-full bg-ceil" />
        <span className="mt-1 block h-1.5 w-3/4 rounded-full bg-scrub" />
      </div>
      <div className="flex-1 p-1.5">
        <span className="block h-3 w-full rounded-[3px] bg-surface-2" />
        <span className="mt-1.5 block h-6 w-full rounded-[3px] border border-line bg-surface" />
      </div>
    </div>
  );
}

function ThemePreview({ choice }: { choice: ThemeChoice }) {
  if (choice !== 'system') return <MiniPage mode={choice} />;
  return (
    <div className="relative size-full">
      <MiniPage mode="light" />
      <div className="absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)]">
        <MiniPage mode="dark" />
      </div>
    </div>
  );
}

const THEME_CHOICES: { value: ThemeChoice; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

function AppearanceCard() {
  const { theme, setTheme } = useTheme();
  const [density, setDensity] = useDensity();
  const mounted = React.useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );

  return (
    <Card title="Appearance" description="Both themes are designed. System follows your device.">
      <RadioGroup.Root
        aria-label="Theme"
        value={mounted ? (theme ?? 'system') : ''}
        onValueChange={setTheme}
        className="grid grid-cols-3 gap-3"
      >
        {THEME_CHOICES.map((c) => (
          <RadioGroup.Item
            key={c.value}
            value={c.value}
            className={cn(
              'group rounded-panel border border-line bg-surface p-2 text-start transition-colors duration-[120ms]',
              'hover:border-ink-muted data-[state=checked]:border-ink data-[state=checked]:outline data-[state=checked]:outline-1 data-[state=checked]:outline-ink',
            )}
          >
            <span className="block aspect-[8/5] overflow-hidden rounded-control border border-line">
              <ThemePreview choice={c.value} />
            </span>
            <span className="mt-2 flex items-center justify-between px-1 text-label">
              {c.label}
              <RadioGroup.Indicator>
                <Check className="size-4" aria-hidden />
              </RadioGroup.Indicator>
            </span>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <div>
          <p id="density-label" className="text-label">
            Table density
          </p>
          <p className="text-caption text-ink-muted">Compact fits more rows on screen.</p>
        </div>
        <SegmentedControl<Density>
          aria-label="Table density"
          value={density}
          onValueChange={setDensity}
          options={[
            { value: 'comfortable', label: 'Comfortable' },
            { value: 'compact', label: 'Compact' },
          ]}
        />
      </div>
    </Card>
  );
}

export function ProfileView() {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <div className="flex flex-col gap-5">
        <AccountCard />
        <AppearanceCard />
      </div>
      <div className="flex flex-col gap-5">
        <PasswordCard />
        <SessionsCard />
      </div>
    </div>
  );
}
