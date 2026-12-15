import { cn } from '@/lib/cn';
import { SEVERITY_LABELS, SEVERITY_RANK } from '@/lib/format/labels';
import type { Severity } from '@/shared';

const fill: Record<Severity, string> = {
  LOW: 'bg-sev-low',
  MODERATE: 'bg-sev-moderate',
  HIGH: 'bg-sev-high',
  CRITICAL: 'bg-sev-critical',
};

interface SeverityMeterProps {
  level: Severity;
  /** Hide the text label (the meter keeps its accessible name). */
  hideLabel?: boolean;
  className?: string;
}

/**
 * Triage meter: four segments like a triage tag. Filled segments equal the rank,
 * in the status color for that level, and the label always sits beside it.
 */
export function SeverityMeter({ level, hideLabel, className }: SeverityMeterProps) {
  const rank = SEVERITY_RANK[level];
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <span
        role="img"
        aria-label={`Severity: ${SEVERITY_LABELS[level]} (${rank} of 4)`}
        className="inline-flex items-center gap-0.5"
      >
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            aria-hidden
            className={cn('h-1.5 w-2.5 rounded-[2px]', i <= rank ? fill[level] : 'bg-surface-3')}
          />
        ))}
      </span>
      {!hideLabel && <span className="text-body text-ink">{SEVERITY_LABELS[level]}</span>}
    </span>
  );
}
