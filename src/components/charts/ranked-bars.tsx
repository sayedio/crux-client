import Link from 'next/link';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format/number';
import { asRoute } from '@/lib/routes';

export interface RankedItem {
  key: string;
  label: string;
  /** Small muted text beside the label. */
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
  /** Draws a dashed marker at this value on every track, e.g. the average. */
  reference?: { value: number; label: string } | undefined;
  className?: string;
}

/**
 * Horizontal ranked bars on one row each: label, a thin track with the bar, then the value.
 * One hue, sorted by the caller. Rows with an `href` are links. Plain elements, so the theme
 * switches with CSS alone and nothing re-renders.
 */
export function RankedBars({ items, color, unit, reference, className }: RankedBarsProps) {
  const max = Math.max(1, reference?.value ?? 0, ...items.map((i) => i.value));
  const refAt = reference ? (reference.value / max) * 100 : null;

  return (
    <div className={cn('flex h-full flex-col', className)}>
      <ol className="flex flex-1 flex-col justify-between">
        {items.map((item) => {
          const body = (
            <>
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="min-w-0 truncate text-body leading-5">{item.label}</span>
                {item.sublabel && (
                  <span className="hidden shrink-0 truncate text-caption text-ink-muted sm:inline">
                    {item.sublabel}
                  </span>
                )}
              </span>
              <span aria-hidden className="relative h-2 rounded-full bg-[var(--chart-ghost)]/60">
                <span
                  className="absolute inset-y-0 start-0 block rounded-full"
                  style={{
                    width: `${Math.max(2, (item.value / max) * 100)}%`,
                    backgroundColor: `var(${color})`,
                  }}
                />
                {refAt !== null && (
                  <span
                    className="absolute -inset-y-1 w-px border-s border-dashed border-ink/45"
                    style={{ insetInlineStart: `${refAt}%` }}
                  />
                )}
              </span>
              <span className="tnum text-end text-label leading-5">{formatNumber(item.value)}</span>
            </>
          );
          const cls =
            '-mx-2 grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_3.25rem] items-center gap-3 rounded-[7px] px-2 py-1.5';
          return (
            <li key={item.key} aria-label={`${item.label}: ${formatNumber(item.value)} ${unit}`}>
              {item.href ? (
                <Link href={asRoute(item.href)} className={cn(cls, 'transition-colors hover:bg-surface-2')}>
                  {body}
                </Link>
              ) : (
                <div className={cls}>{body}</div>
              )}
            </li>
          );
        })}
      </ol>
      {reference && (
        <p className="mt-2 flex items-center gap-2 text-caption text-ink-muted">
          <span aria-hidden className="h-3 w-px border-s border-dashed border-ink/45" />
          {reference.label}
        </p>
      )}
    </div>
  );
}
