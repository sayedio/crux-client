import Link from 'next/link';
import { formatNumber } from '@/lib/format/number';
import { asRoute } from '@/lib/routes';

export interface Segment {
  key: string;
  label: string;
  value: number;
  share: number;
  color: string;
  href?: string | undefined;
}

/**
 * One bar split into parts with a 2px gap between them, the share printed inside each part that is
 * wide enough, and a legend that always carries label, count and share, so color is never the only
 * signal.
 */
export function SegmentedBar({ segments, unit }: { segments: Segment[]; unit: string }) {
  const visible = segments.filter((s) => s.value > 0);
  return (
    <div className="flex h-full flex-col gap-5">
      <div
        role="img"
        aria-label={segments.map((s) => `${s.label}: ${formatNumber(s.value)} ${unit}`).join(', ')}
        className="flex h-8 shrink-0 gap-[2px] overflow-hidden rounded-[7px]"
      >
        {visible.map((s) => (
          <div
            key={s.key}
            className="tnum grid min-w-1.5 place-items-center text-caption font-bold text-[#0F141B]"
            style={{ flex: `${s.value} 1 0`, backgroundColor: s.color }}
          >
            {s.share >= 0.1 ? `${Math.round(s.share * 100)}%` : null}
          </div>
        ))}
      </div>
      <ul className="flex flex-col">
        {segments.map((s) => {
          const row = (
            <>
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              <span className="flex-1 text-body">{s.label}</span>
              <span className="tnum text-label">{formatNumber(s.value)}</span>
              <span className="tnum w-12 text-end text-label font-normal text-ink-muted">
                {(s.share * 100).toFixed(1)}%
              </span>
            </>
          );
          return (
            <li key={s.key} className="border-t border-line first:border-t-0">
              {s.href ? (
                <Link
                  href={asRoute(s.href)}
                  className="-mx-2 flex items-center gap-3 rounded-[7px] px-2 py-2 transition-colors hover:bg-surface-2"
                >
                  {row}
                </Link>
              ) : (
                <div className="flex items-center gap-3 py-2">{row}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
