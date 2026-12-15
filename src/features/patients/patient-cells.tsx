import { Tooltip } from '@/components/ui/tooltip';
import { AvatarStack } from '@/components/ui/avatar';
import { withDoctorPrefix } from '@/lib/format/person';
import type { DoctorSummary } from '@/shared';

/** Doctors on a patient row: stacked initials with names in a tooltip, or a quiet "Unassigned". */
export function DoctorsCell({ doctors, total }: { doctors: DoctorSummary[]; total: number }) {
  if (total === 0 || doctors.length === 0) {
    return <span className="italic text-ink-muted">Unassigned</span>;
  }
  const names = doctors.map((d) => withDoctorPrefix(d.name));
  const extra = total - doctors.length;
  return (
    <Tooltip content={[...names, ...(extra > 0 ? [`and ${extra} more`] : [])].join(', ')}>
      <span tabIndex={0} className="inline-flex rounded-full">
        <AvatarStack names={doctors.map((d) => d.name)} zone="ceil" max={3} total={total} />
        <span className="sr-only">{names.join(', ')}</span>
      </span>
    </Tooltip>
  );
}
