'use client';

import * as React from 'react';

export type Density = 'comfortable' | 'compact';

const KEY = 'dt-density';
const EVENT = 'dt-density-change';

function read(): Density {
  try {
    return localStorage.getItem(KEY) === 'compact' ? 'compact' : 'comfortable';
  } catch {
    return 'comfortable';
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** Table density, kept in this browser. Applied as `data-density` on `<html>` by `<DensityApplier />`. */
export function useDensity(): [Density, (next: Density) => void] {
  const density = React.useSyncExternalStore(subscribe, read, () => 'comfortable' as Density);
  const set = React.useCallback((next: Density) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Private mode: the choice lasts for this page view only.
    }
    document.documentElement.dataset.density = next;
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [density, set];
}

/** Mount once. Mirrors the stored density onto the document so every table follows it. */
export function DensityApplier(): null {
  const [density] = useDensity();
  React.useEffect(() => {
    document.documentElement.dataset.density = density;
  }, [density]);
  return null;
}
