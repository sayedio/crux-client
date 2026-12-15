import type { Metadata } from 'next';
import { ProfileView } from '@/features/settings/profile-view';

export const metadata: Metadata = { title: 'Settings' };

export default function SettingsPage() {
  return <ProfileView />;
}
