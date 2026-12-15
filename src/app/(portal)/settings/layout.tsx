import { SignBand } from '@/components/layout/sign-band';
import { SettingsNav } from '@/features/settings/settings-nav';

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <SignBand zone="ink" title="Settings" />
      <SettingsNav />
      {children}
    </div>
  );
}
