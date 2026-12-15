'use client';

import { useSyncExternalStore } from 'react';

/** SSR-safe media query. Returns `serverValue` on the server and during hydration. */
export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    (notify) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', notify);
      return () => mql.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

/** True from the `md` breakpoint (768px) upwards. */
export const useIsDesktop = (serverValue = true): boolean => useMediaQuery('(min-width: 768px)', serverValue);
