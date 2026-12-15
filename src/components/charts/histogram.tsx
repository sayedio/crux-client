import { formatNumber } from '@/lib/format/number';

export interface HistogramBucket {
  key: string;
  label: string;
  count: number;
}

/** Ordinal columns in one hue. The count sits above each column, the bucket label below it. */
export function Histogram({
  buckets,
  noun,
  unit,
}: {
  buckets: HistogramBucket[];
  noun: string;
  unit: string;
}) {
  const max = Math.max(1, ...buckets.map((b) => b.count));
  return (
    <ul className="flex h-full items-stretch gap-1.5" aria-label={`${noun} by ${unit}`}>
      {buckets.map((b) => (
        <li
          key={b.key}
          aria-label={`${b.label} ${unit}: ${formatNumber(b.count)} ${noun}`}
          className="flex min-w-0 flex-1 flex-col"
        >
          <div className="flex flex-1 flex-col justify-end gap-1.5 border-b border-[var(--chart-axis)]">
            <span className="tnum text-center text-label">{formatNumber(b.count)}</span>
            <span
              aria-hidden
              className="block rounded-t-[4px] bg-[var(--chart-2)]"
              style={{ height: `${b.count === 0 ? 0 : Math.max(3, (b.count / max) * 78)}%` }}
            />
          </div>
          <span className="tnum mt-2 text-center text-caption text-ink-muted">{b.label}</span>
        </li>
      ))}
    </ul>
  );
}
