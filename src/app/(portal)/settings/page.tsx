import type { Metadata } from 'next';
import { SignBand } from '@/components/layout/sign-band';

export const metadata: Metadata = { title: 'Settings' };

export default function SettingsPage() {
  return <SignBand zone="ink" title="Settings" />;
}
