import { formatNumber } from '@/lib/format/number';

export interface HistogramBucket {
  key: string;
  label: string;
  count: number;
}

/**
 * Ordinal columns in one hue with a 4px rounded top on a shared baseline. The count sits above each
 * column and the bucket label below it.
 */
export function Histogram({
  buckets,
  noun,
  unit,
  color = '--chart-2',
}: {
  buckets: HistogramBucket[];
  noun: string;
  unit: string;
  color?: '--chart-1' | '--chart-2';
}) {
  const max = Math.max(1, ...buckets.map((b) => b.count));
  return (
    <ul className="flex h-full items-stretch gap-2" aria-label={`${noun} by ${unit}`}>
      {buckets.map((b) => (
        <li
          key={b.key}
          aria-label={`${b.label} ${unit}: ${formatNumber(b.count)} ${noun}`}
          className="flex min-w-0 flex-1 flex-col"
        >
          <div className="flex flex-1 flex-col justify-end gap-1.5 border-b border-[var(--chart-axis)]">
            <span className="tnum text-center text-caption font-semibold">{formatNumber(b.count)}</span>
            <span
              aria-hidden
              className="mx-auto block w-full max-w-10 rounded-t-[4px]"
              style={{
                height: `${b.count === 0 ? 0 : Math.max(3, (b.count / max) * 80)}%`,
                backgroundColor: `var(${color})`,
              }}
            />
          </div>
          <span className="tnum mt-1.5 truncate text-center text-caption text-ink-muted">{b.label}</span>
        </li>
      ))}
    </ul>
  );
}
