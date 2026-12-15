import Link from 'next/link';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format/number';
import { asRoute } from '@/lib/routes';

export interface RankedItem {
  key: string;
  label: string;
  /** Small muted text under the label. */
  sublabel?: string | undefined;
  value: number;
  href?: string | undefined;
}

interface RankedBarsProps {
  items: RankedItem[];
  /** A chart-token color variable, e.g. `--chart-1`. */
  color: '--chart-1' | '--chart-2';
  /** Unit read out for assistive tech, e.g. "patients". */
  unit: string;
  className?: string;
}

/**
 * Horizontal ranked bars: one hue, sorted by the caller, the value printed at the end of each bar.
 * Each row is a link when it has an `href`. Built from plain elements so it follows the theme with CSS alone.
 */
export function RankedBars({ items, color, unit, className }: RankedBarsProps) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ol className={cn('flex h-full flex-col justify-between gap-1', className)}>
      {items.map((item) => {
        const body = (
          <>
            <span className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-body leading-5">{item.label}</span>
              {item.sublabel && (
                <span className="shrink-0 truncate text-caption leading-5 text-ink-muted">
                  {item.sublabel}
                </span>
              )}
            </span>
            <span className="mt-0.5 flex items-center gap-3">
              <span aria-hidden className="h-2.5 min-w-0 flex-1 rounded-e-[4px] bg-transparent">
                <span
                  className="block h-full rounded-e-[4px]"
                  style={{
                    width: `${Math.max(2, (item.value / max) * 100)}%`,
                    backgroundColor: `var(${color})`,
                  }}
                />
              </span>
              <span className="tnum w-12 shrink-0 text-end text-label leading-4">
                {formatNumber(item.value)}
              </span>
            </span>
          </>
        );
        const cls = '-mx-2 block rounded-control px-2 py-0.5';
        return (
          <li key={item.key} aria-label={`${item.label}: ${formatNumber(item.value)} ${unit}`}>
            {item.href ? (
              <Link href={asRoute(item.href)} className={cn(cls, 'hover:bg-surface-2')}>
                {body}
              </Link>
            ) : (
              <div className={cls}>{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
