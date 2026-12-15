import { cn } from '@/lib/cn';
import { DOCTOR_STATUS_LABELS } from '@/lib/format/labels';
import type { DoctorStatus } from '@/shared';

const dot: Record<DoctorStatus, string> = {
  ACTIVE: 'bg-scrub',
  ON_LEAVE: 'bg-sev-moderate',
  INACTIVE: 'bg-line-strong',
};

/** Status is a dot plus text, never color alone. */
export function StatusDot({ status, className }: { status: DoctorStatus; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-body', className)}>
      <span aria-hidden className={cn('size-2 rounded-full', dot[status])} />
      {DOCTOR_STATUS_LABELS[status]}
    </span>
  );
}
