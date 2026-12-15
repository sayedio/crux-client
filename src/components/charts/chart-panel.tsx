'use client';

import { BarChart3, Table2 } from 'lucide-react';
import * as React from 'react';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { cn } from '@/lib/cn';

interface ChartPanelProps {
  title: string;
  /** One computed sentence that says what the chart shows, e.g. "Intake is up 8% on the previous 30 days". */
  takeaway?: React.ReactNode;
  /** Extra controls placed beside the Chart/Table toggle. */
  controls?: React.ReactNode;
  /** The accessible table equivalent. Omit to hide the toggle. */
  table?: React.ReactNode;
  /** Fixed height of the chart region, so panels never shift the layout. */
  height: number;
  children: React.ReactNode;
  className?: string;
}

/** Title, takeaway, Chart/Table toggle and a fixed-height body. Every dashboard chart sits in one. */
export function ChartPanel({
  title,
  takeaway,
  controls,
  table,
  height,
  children,
  className,
}: ChartPanelProps) {
  const [view, setView] = React.useState<'chart' | 'table'>('chart');
  const headingId = React.useId();

  return (
    <section aria-labelledby={headingId} className={cn('panel flex h-full flex-col p-5 sm:p-6', className)}>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h2 id={headingId} className="text-title-3">
            {title}
          </h2>
          {takeaway && <p className="mt-0.5 text-body text-ink-muted">{takeaway}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {controls}
          {table && (
            <SegmentedControl
              size="sm"
              aria-label={`${title} view`}
              value={view}
              onValueChange={setView}
              options={[
                { value: 'chart', label: <BarChart3 className="size-4" />, ariaLabel: 'Chart' },
                { value: 'table', label: <Table2 className="size-4" />, ariaLabel: 'Table' },
              ]}
            />
          )}
        </div>
      </div>
      <div style={{ height }} className="min-h-0">
        {view === 'table' && table ? <div className="h-full overflow-auto">{table}</div> : children}
      </div>
    </section>
  );
}

/** The table view of a chart: same numbers, readable by anything. */
export function ChartTable({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: [string, string, ...string[]];
  rows: (string | number)[][];
}) {
  return (
    <table className="w-full text-body">
      <caption className="sr-only">{caption}</caption>
      <thead className="sticky top-0 bg-surface text-caption text-ink-muted">
        <tr>
          {columns.map((c, i) => (
            <th key={c} scope="col" className={cn('py-1.5 font-medium', i === 0 ? 'text-start' : 'text-end')}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={String(row[0])} className="border-t border-line">
            {row.map((cell, i) =>
              i === 0 ? (
                <th key={i} scope="row" className="py-2 text-start font-normal">
                  {cell}
                </th>
              ) : (
                <td key={i} className="tnum py-2 text-end">
                  {typeof cell === 'number' ? cell.toLocaleString('en-US') : cell}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
