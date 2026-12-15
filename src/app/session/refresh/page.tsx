import type { Metadata } from 'next';
import { SessionRefresh } from '@/features/auth/session-refresh';

export const metadata: Metadata = { title: 'Restoring your session' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function SessionRefreshPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = Array.isArray(params['next']) ? params['next'][0] : params['next'];
  return <SessionRefresh next={next} />;
}
