'use client';

import * as React from 'react';

export interface ChartTheme {
  patients: string;
  doctors: string;
  third: string;
  fourth: string;
  grid: string;
  axis: string;
  ink: string;
  inkMuted: string;
  surface: string;
  line: string;
}

const VARS = [
  '--chart-1',
  '--chart-2',
  '--chart-3',
  '--chart-4',
  '--chart-grid',
  '--chart-axis',
  '--ink',
  '--ink-muted',
  '--surface',
  '--line-strong',
] as const;

const FALLBACK = '#5a6576|#4f66b0|#c07a1c|#b0527e|#e7ebf0|#c2c8d2|#18202b|#5a6576|#ffffff|#8a94a5';

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

function snapshot(): string {
  const styles = getComputedStyle(document.documentElement);
  return VARS.map((v) => styles.getPropertyValue(v).trim()).join('|');
}

/**
 * SVG presentation attributes can't reliably resolve CSS variables, so charts get the resolved
 * colors as strings. The snapshot is a plain string, which keeps `useSyncExternalStore` stable.
 */
export function useChartTheme(): ChartTheme {
  const raw = React.useSyncExternalStore(subscribe, snapshot, () => FALLBACK);
  return React.useMemo(() => {
    const [patients, doctors, third, fourth, grid, axis, ink, inkMuted, surface, line] = raw.split('|') as [
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    return { patients, doctors, third, fourth, grid, axis, ink, inkMuted, surface, line };
  }, [raw]);
}
