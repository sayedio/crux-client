import { SignBand } from '@/components/layout/sign-band';
import { SettingsNav } from '@/features/settings/settings-nav';

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <SignBand
        zone="ink"
        icon="settings"
        title="Settings"
        description="Your profile, display preferences and workspace administration."
      />
      <SettingsNav />
      {children}
    </div>
  );
}
