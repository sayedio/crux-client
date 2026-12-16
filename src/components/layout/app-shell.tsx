'use client';

import { usePathname, useRouter } from 'next/navigation';
import * as React from 'react';
import { useCan } from '@/features/auth/session-provider';
import { CommandPalette } from '@/features/command-palette/command-palette';
import { ShortcutsDialog } from '@/features/command-palette/shortcuts-dialog';
import { useHotkeys } from '@/hooks/use-hotkeys';
import { MobileTabBar, MobileTopbar } from './mobile-nav';
import { Rail } from './rail';
import { Sidebar } from './sidebar';

const GO_TARGETS: Record<string, string> = { H: '/dashboard', D: '/doctors', P: '/patients', S: '/settings' };

/** Sidebar (lg), icon rail (md), top bar + tab bar (mobile), plus the global shortcuts and palette. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const can = useCan();
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [helpOpen, setHelpOpen] = React.useState(false);

  useHotkeys({
    onPalette: () => setPaletteOpen((o) => !o),
    onGo: (key) => {
      const target = GO_TARGETS[key];
      if (target) router.push(target as never);
    },
    onNew: () => {
      if (pathname === '/doctors' && can('doctor:create')) router.push('/doctors?sheet=new' as never);
      else if (pathname === '/patients' && can('patient:create')) router.push('/patients?sheet=new' as never);
    },
    onFocusSearch: () => document.querySelector<HTMLInputElement>('[data-search-input]')?.focus(),
    onHelp: () => setHelpOpen(true),
  });

  const openPalette = () => setPaletteOpen(true);

  return (
    <div className="min-h-dvh">
      <Sidebar onOpenPalette={openPalette} />
      <Rail onOpenPalette={openPalette} />
      <MobileTopbar onOpenPalette={openPalette} />
      <div className="md:ps-[76px] xl:ps-[240px]">
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1400px] px-4 pb-28 pt-5 outline-none md:px-7 md:pb-14 md:pt-7 lg:pt-8 xl:px-6 min-[1440px]:px-10"
        >
          {children}
        </main>
      </div>
      <MobileTabBar />
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      <ShortcutsDialog open={helpOpen} onOpenChange={setHelpOpen} />
    </div>
  );
}
