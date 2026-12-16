'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Eye, EyeOff, Info, Loader2, ShieldCheck, UserCog } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { describedBy, Field, Input } from '@/components/ui/field';
import { clientFetcher } from '@/lib/api/client-fetcher';
import { ApiError } from '@/lib/api/api-error';
import { markSignedIn, safeNextPath } from '@/lib/auth/session-marker';
import { publicEnv, type DemoAccount } from '@/lib/env';
import { asRoute } from '@/lib/routes';
import { ensureTimeZoneCookie } from '@/lib/tz';
import { loginSchema } from '@/shared';
import { createAuthApi } from './api';

const authApi = createAuthApi(clientFetcher);
type LoginFormValues = z.input<typeof loginSchema>;

function lockoutMessage(error: ApiError): string {
  if (error.is('AUTH_ACCOUNT_LOCKED', 'RATE_LIMITED')) {
    const minutes = error.retryAfter ? Math.max(1, Math.ceil(error.retryAfter / 60)) : null;
    return minutes
      ? `Too many attempts. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`
      : 'Too many attempts. Wait a little, then try again.';
  }
  if (error.is('AUTH_INVALID_CREDENTIALS')) {
    return "That email and password don't match. Check both and try again.";
  }
  if (error.is('AUTH_USER_DISABLED'))
    return 'This account has been disabled. Ask a super admin to turn it back on.';
  return error.message;
}

/** An icon and a one-line reminder of what the role can do, picked from the account's label. */
function demoRole(label: string) {
  const text = label.toLowerCase();
  if (text.includes('super')) return { Icon: ShieldCheck, hint: 'Full access' };
  if (text.includes('admin')) return { Icon: UserCog, hint: 'Edit records' };
  return { Icon: Eye, hint: 'Read only' };
}

export function LoginForm({ next, reason }: { next?: string | undefined; reason?: string | undefined }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showPassword, setShowPassword] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    clearErrors,
    control,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '', rememberMe: false },
  });

  // The session cookies for this account are about to change, so nothing cached belongs to the new user.
  /** Signs in and leaves the page. Resolves to false, with the reason on screen, when it fails. */
  const signIn = async (credentials: { email: string; password: string; rememberMe: boolean }) => {
    setFormError(null);
    try {
      await authApi.login(credentials);
      markSignedIn();
      ensureTimeZoneCookie();
      queryClient.clear();
      router.replace(asRoute(safeNextPath(next)));
      router.refresh();
      return true;
    } catch (e) {
      if (e instanceof ApiError) {
        setFormError(lockoutMessage(e));
        if (e.is('AUTH_INVALID_CREDENTIALS')) setFocus('password');
      } else {
        setFormError('Something went wrong. Try again.');
      }
      return false;
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    await signIn({ email: values.email, password: values.password, rememberMe: values.rememberMe ?? false });
  });

  // One click, no typing: the seeded demo accounts exist so a reviewer can try each role quickly.
  const [demoEmail, setDemoEmail] = React.useState<string | null>(null);
  const signInAsDemo = async (account: DemoAccount) => {
    setDemoEmail(account.email);
    // Leaving the empty email box to press this button must not leave "enter a valid email" on screen.
    clearErrors();
    setValue('email', account.email, { shouldValidate: false });
    setValue('password', account.password, { shouldValidate: false });
    const ok = await signIn({ email: account.email, password: account.password, rememberMe: false });
    if (!ok) setDemoEmail(null);
  };

  const rememberMe = useWatch({ control, name: 'rememberMe' });

  return (
    <div className="w-full max-w-[380px]">
      <h1 className="text-title-1">Sign in</h1>
      <p className="mt-1.5 text-body-lg text-ink-muted">Welcome back. Use your work email to continue.</p>

      {reason === 'expired' && (
        <p
          role="status"
          className="mt-6 flex items-start gap-2.5 rounded-control bg-surface-2 px-3.5 py-3 text-body text-ink"
        >
          <Info className="mt-0.5 size-4 shrink-0 text-ink-muted" aria-hidden />
          Your session ended. Sign in again to continue.
        </p>
      )}

      {/* method="post" keeps credentials out of the URL if someone submits before the page hydrates. */}
      <form method="post" onSubmit={onSubmit} noValidate className="mt-6 flex flex-col gap-4">
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            {...describedBy('email', { error: !!errors.email })}
            {...register('email')}
          />
        </Field>

        <Field label="Password" htmlFor="password" error={errors.password?.message}>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className="pe-12"
              {...describedBy('password', { error: !!errors.password })}
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="absolute inset-y-0 end-0 grid w-11 place-items-center rounded-e-control text-ink-muted hover:text-ink"
            >
              {showPassword ? (
                <EyeOff className="size-4.5" aria-hidden />
              ) : (
                <Eye className="size-4.5" aria-hidden />
              )}
            </button>
          </div>
        </Field>

        <Checkbox
          id="rememberMe"
          label="Keep me signed in on this device"
          checked={!!rememberMe}
          onCheckedChange={(c) => setValue('rememberMe', c === true)}
        />

        {formError && (
          <p role="alert" className="flex items-start gap-2 text-body font-semibold text-danger">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {formError}
          </p>
        )}

        <Button
          type="submit"
          size="lg"
          loading={isSubmitting}
          disabled={demoEmail !== null}
          className="mt-1 w-full"
        >
          Sign in
        </Button>
      </form>

      {publicEnv.demoMode && publicEnv.demoAccounts.length > 0 && (
        <section aria-labelledby="demo-heading" className="mt-6 border-t border-line pt-5">
          <h2 id="demo-heading" className="text-label text-ink">
            Demo accounts
          </h2>
          <p className="mt-0.5 text-caption text-ink-muted">One click opens the portal with that role.</p>
          <ul className="mt-3 grid grid-cols-3 gap-2">
            {publicEnv.demoAccounts.map((account) => {
              const { Icon, hint } = demoRole(account.label);
              const pending = demoEmail === account.email;
              return (
                <li key={account.email} className="min-w-0">
                  <button
                    type="button"
                    title={account.email}
                    // Pressing the button must not blur the email box first, which would flag it as empty.
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => void signInAsDemo(account)}
                    disabled={demoEmail !== null || isSubmitting}
                    aria-busy={pending}
                    className="flex h-full w-full flex-col items-start gap-1.5 rounded-control border border-line bg-surface px-3 py-2.5 text-start transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {pending ? (
                      <Loader2 className="size-4 animate-spin text-ink-muted" aria-hidden />
                    ) : (
                      <Icon className="size-4 text-ink-muted" aria-hidden />
                    )}
                    <span className="block w-full truncate text-label text-ink">{account.label}</span>
                    <span className="block w-full truncate text-caption text-ink-muted">{hint}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
