import type { Metadata } from 'next';
import { Logo } from '@/components/layout/logo';
import { LoginForm } from '@/features/auth/login-form';
import { WayfindingPanel } from '@/features/auth/wayfinding-panel';

export const metadata: Metadata = { title: 'Sign in' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)]">
      <WayfindingPanel className="hidden lg:flex" />

      <div className="flex flex-col">
        {/* Compact version of the signage for small screens. */}
        <header className="flex items-center gap-4 bg-[#121820] px-5 py-4 text-[#E7ECF3] lg:hidden">
          <div className="flex items-center gap-3">
            <Logo variant="lockup" height={26} tone="on-dark" />
            <span aria-hidden className="h-6 w-px bg-white/15" />
            <span className="text-caption font-semibold text-[#97A3B5]">Doctor Tracker</span>
          </div>
        </header>

        <div className="flex flex-1 items-center justify-center px-5 py-12 sm:px-10">
          <LoginForm next={first(params['next'])} reason={first(params['reason'])} />
        </div>
      </div>
    </div>
  );
}
