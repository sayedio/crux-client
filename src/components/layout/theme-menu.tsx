'use client';

import { Monitor, Moon, SunDim } from 'lucide-react';
import { useTheme } from 'next-themes';
import * as React from 'react';
import { IconButton } from '@/components/ui/button';

/**
 * Light and dark are both designed. This toggle flips between them; "System" is in the account menu.
 * By default the icon shows the theme you will switch to. `indicator` shows the theme you are in.
 */
export function ThemeToggle({ className, indicator = false }: { className?: string; indicator?: boolean }) {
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
      {mounted ? dark !== indicator ? <SunDim /> : <Moon /> : <Monitor />}
    </IconButton>
  );
}
