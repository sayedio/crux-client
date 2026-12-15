'use client';

import { parseAsStringLiteral, useQueryState } from 'nuqs';
import * as React from 'react';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { DASHBOARD_RANGES, type DashboardRange } from './queries';

const parser = parseAsStringLiteral(DASHBOARD_RANGES).withDefault('30d');

const SHORT: Record<DashboardRange, string> = {
  '7d': '7 days',
  '30d': '30 days',
  '90d': '90 days',
  '12m': '12 months',
};

/** The date range lives in the URL (`?range=`) and re-renders the server prefetch when it changes. */
export function RangeSelect({ onPendingChange }: { onPendingChange?: (pending: boolean) => void }) {
  const [isPending, startTransition] = React.useTransition();
  const [range, setRange] = useQueryState('range', parser.withOptions({ shallow: false, startTransition }));

  React.useEffect(() => {
    onPendingChange?.(isPending);
  }, [isPending, onPendingChange]);

  return (
    <SegmentedControl
      aria-label="Date range"
      value={range}
      onValueChange={(v) => void setRange(v === '30d' ? null : v)}
      options={DASHBOARD_RANGES.map((r) => ({ value: r, label: SHORT[r] }))}
    />
  );
}
