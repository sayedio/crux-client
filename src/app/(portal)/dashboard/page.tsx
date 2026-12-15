import type { Metadata } from 'next';
import { SignBand } from '@/components/layout/sign-band';

export const metadata: Metadata = { title: 'Dashboard' };

export default function DashboardPage() {
  return <SignBand zone="ink" title="Dashboard" />;
}
