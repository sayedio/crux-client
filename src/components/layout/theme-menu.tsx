'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import * as React from 'react';
import { IconButton } from '@/components/ui/button';

/** Light and dark are both designed. This toggle flips between them; "System" is in the account menu. */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
  const dark = mounted && resolvedTheme === 'dark';
  return (
    <IconButton
      label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      size="icon-sm"
      className={className}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    >
      {mounted ? dark ? <Sun /> : <Moon /> : <Monitor />}
    </IconButton>
  );
}
