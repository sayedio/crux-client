import { ArrowLeft, ArrowRight, ArrowUp, Gauge, Stethoscope, UsersRound } from 'lucide-react';
import { Logo } from '@/components/layout/logo';
import { cn } from '@/lib/cn';

const SIGNS = [
  { label: 'Dashboard', icon: Gauge, arrow: ArrowUp, edge: 'bg-[#E7ECF3]', note: 'Straight ahead' },
  { label: 'Doctors', icon: Stethoscope, arrow: ArrowLeft, edge: 'bg-[#9AABF0]', note: 'To the left' },
  { label: 'Patients', icon: UsersRound, arrow: ArrowRight, edge: 'bg-[#4FC2A8]', note: 'To the right' },
] as const;

/**
 * The login page's one bold moment: hospital signage. It introduces the zone system the rest of the
 * app uses (Doctors are blue, Patients are green, the Dashboard is ink) before anyone has signed in.
 */
export function WayfindingPanel({ className }: { className?: string }) {
  return (
    <aside
      className={cn(
        'relative flex flex-col justify-between overflow-hidden border-e border-white/10 bg-[#121820] p-12 text-[#E7ECF3]',
        className,
      )}
    >
      <div className="flex items-center gap-3.5">
        <Logo variant="lockup" height={36} tone="on-dark" />
        <span aria-hidden className="h-9 w-px bg-white/15" />
        <span className="text-label text-[#97A3B5]" style={{ fontSize: '0.9rem' }}>
          Doctor Tracker
        </span>
      </div>

      <div>
        <p className="mb-7 max-w-sm text-body-lg text-[#97A3B5]">
          Every section has its own color, the way a hospital marks its wings. Follow the signs.
        </p>
        <ul className="flex max-w-md flex-col gap-3">
          {SIGNS.map(({ label, icon: Icon, arrow: Arrow, edge, note }) => (
            <li
              key={label}
              className="relative flex h-[76px] items-center gap-4 overflow-hidden rounded-xl bg-[#1B2430] pe-5 ps-7"
            >
              <span aria-hidden className={cn('absolute inset-y-0 start-0 w-2.5', edge)} />
              <span className="grid size-11 place-items-center rounded-lg bg-white/[0.06]">
                <Icon className="size-6" strokeWidth={1.75} aria-hidden />
              </span>
              <span className="flex flex-col">
                <span className="text-title-3">{label}</span>
                <span className="text-caption text-[#97A3B5]">{note}</span>
              </span>
              <Arrow className="ms-auto size-8 opacity-90" strokeWidth={1.75} aria-hidden />
            </li>
          ))}
        </ul>
      </div>

      <p className="text-caption text-[#97A3B5]">
        Crux Doctor Tracker keeps doctors, patients and the care between them in one place.
      </p>
    </aside>
  );
}
