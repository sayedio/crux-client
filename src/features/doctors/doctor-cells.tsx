import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format/number';

/** Patient count with a thin bar showing the load against the busiest doctor in view. */
export function LoadBar({ count, max, className }: { count: number; max: number; className?: string }) {
  const share = max > 0 ? Math.max(count > 0 ? 0.06 : 0, count / max) : 0;
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <span className="tnum w-8 text-end text-body font-semibold">{formatNumber(count)}</span>
      <span aria-hidden className="h-1 w-14 overflow-hidden rounded-full bg-surface-3">
        <span className="block h-full rounded-full bg-ceil" style={{ width: `${share * 100}%` }} />
      </span>
    </span>
  );
}

/**
 * Name and code as a two-line cell, with an initials avatar in the zone color when `name` is given.
 * `children` is the name element (usually a RowLink).
 */
export function NameCell({
  code,
  name,
  zone = 'ceil',
  children,
}: {
  code: string;
  name?: string;
  zone?: 'ceil' | 'scrub';
  children: React.ReactNode;
}) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      {name && (
        <span aria-hidden className="hidden md:contents">
          <Avatar name={name} zone={zone} size="md" />
        </span>
      )}
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{children}</span>
        <span className="tnum text-caption text-ink-muted">{code}</span>
      </span>
    </span>
  );
}
