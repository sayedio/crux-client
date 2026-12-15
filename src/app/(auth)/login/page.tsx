import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/layout/logo';
import { ThemeToggle } from '@/components/layout/theme-menu';
import { BrandPanel } from '@/features/auth/brand-panel';
import { LoginForm } from '@/features/auth/login-form';

export const metadata: Metadata = { title: 'Sign in' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <header className="flex items-center justify-between">
          <Link href="/" aria-label="Crux Doctor Tracker, home" className="flex items-center gap-3 text-ink">
            <Logo variant="lockup" height={24} decorative />
            <span aria-hidden className="h-4 w-px bg-line-strong/50" />
            <span className="text-label text-ink-muted">Doctor Tracker</span>
          </Link>
          <ThemeToggle />
        </header>

        <div className="flex flex-1 items-center justify-center py-12">
          <LoginForm next={first(params['next'])} reason={first(params['reason'])} />
        </div>

        <p className="text-caption text-ink-muted">
          Access is for authorized staff. Ask an administrator if you need an account.
        </p>
      </div>

      <BrandPanel className="hidden lg:flex" />
    </div>
  );
}
