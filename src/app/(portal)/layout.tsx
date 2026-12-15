import { AppShell } from '@/components/layout/app-shell';
import { getSession } from '@/features/auth/get-session';
import { SessionProvider } from '@/features/auth/session-provider';

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <SessionProvider session={session}>
      <AppShell>{children}</AppShell>
    </SessionProvider>
  );
}
