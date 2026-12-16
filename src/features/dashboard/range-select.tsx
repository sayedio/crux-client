'use client';

import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { DASHBOARD_RANGES, type DashboardRange } from './queries';

const parser = parseAsStringLiteral(DASHBOARD_RANGES).withDefault('30d');

const SHORT: Record<DashboardRange, string> = {
  '7d': '7 days',
  '30d': '30 days',
  '90d': '90 days',
  '12m': '12 months',
};

/**
 * The date range lives in the URL (`?range=`) so a view can be shared, but changing it is handled in
 * the browser. The panels re-key on it, so each one shows its own skeleton at once and fills in as its
 * request returns, instead of the whole page waiting on a server round trip first.
 */
export function useDashboardRange() {
  return useQueryState('range', parser);
}

export function RangeSelect() {
  const [range, setRange] = useDashboardRange();

  return (
    <SegmentedControl
      aria-label="Date range"
      value={range}
      onValueChange={(v) => void setRange(v === '30d' ? null : v)}
      options={DASHBOARD_RANGES.map((r) => ({ value: r, label: SHORT[r] }))}
    />
  );
}
