'use client';

import { CalendarRange } from 'lucide-react';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import * as React from 'react';
import { Select } from '@/components/ui/select';
import { DASHBOARD_RANGES, RANGE_LABELS, type DashboardRange } from './queries';

const parser = parseAsStringLiteral(DASHBOARD_RANGES).withDefault('30d');

/** The date range lives in the URL (`?range=`) and re-renders the server prefetch when it changes. */
export function RangeSelect({ onPendingChange }: { onPendingChange?: (pending: boolean) => void }) {
  const [isPending, startTransition] = React.useTransition();
  const [range, setRange] = useQueryState('range', parser.withOptions({ shallow: false, startTransition }));

  React.useEffect(() => {
    onPendingChange?.(isPending);
  }, [isPending, onPendingChange]);

  return (
    <div className="flex items-center gap-2">
      <CalendarRange className="size-4 text-ink-muted" aria-hidden />
      <Select
        aria-label="Date range"
        value={range}
        onValueChange={(v) => void setRange(v === '30d' ? null : (v as DashboardRange))}
        options={DASHBOARD_RANGES.map((r) => ({ value: r, label: RANGE_LABELS[r] }))}
        className="w-48"
      />
    </div>
  );
}
