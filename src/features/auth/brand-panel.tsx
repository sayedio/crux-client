import { cn } from '@/lib/cn';

const DOCTOR_HALF =
  'M17 4.6 Q17 2 19.6 2 L28.4 2 Q31 2 31 4.6 L31 13.68 Q31 14.88 30.15 15.73 L15.73 30.15 Q14.88 31 13.68 31 L4.6 31 Q2 31 2 28.4 L2 19.6 Q2 17 4.6 17 L15 17 Q17 17 17 15 Z';
const PATIENT_HALF =
  'M31 43.4 Q31 46 28.4 46 L19.6 46 Q17 46 17 43.4 L17 34.32 Q17 33.12 17.85 32.27 L32.27 17.85 Q33.12 17 34.32 17 L43.4 17 Q46 17 46 19.6 L46 28.4 Q46 31 43.4 31 L33 31 Q31 31 31 33 Z';

const FACTS = [
  { value: 'Doctors', note: 'in blue, on every screen' },
  { value: 'Patients', note: 'in green, on every screen' },
  { value: 'The gap', note: 'is the assignment that joins them' },
];

/**
 * The sign-in page's one bold moment: the Crux mark drawn large and cropped on the night-shift
 * canvas. The two halves are the two zone colors, and the gap between them is the assignment,
 * which is what the product manages.
 */
export function BrandPanel({ className }: { className?: string }) {
  return (
    <aside
      aria-label="About Crux Doctor Tracker"
      className={cn(
        'relative flex flex-col justify-end overflow-hidden bg-[#0E141C] p-12 text-[#E8EDF4]',
        className,
      )}
    >
      <svg
        aria-hidden
        viewBox="0 0 48 48"
        className="pointer-events-none absolute -top-[12%] -end-[22%] h-[118%] w-auto opacity-95"
      >
        <path d={DOCTOR_HALF} fill="#9AABF0" fillOpacity={0.9} />
        <path d={PATIENT_HALF} fill="#4FC2A8" fillOpacity={0.9} />
      </svg>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,#0E141C_28%,rgb(14_20_28/0.55)_62%,transparent)]"
      />

      <div className="relative max-w-[420px]">
        <p className="text-[2rem] leading-[2.375rem] font-semibold tracking-[-0.025em]">
          Know who is caring for whom.
        </p>
        <dl className="mt-10 grid gap-5 border-t border-white/12 pt-6">
          {FACTS.map((f) => (
            <div key={f.value} className="flex items-baseline gap-3">
              <dt className="w-20 shrink-0 text-label text-white">{f.value}</dt>
              <dd className="text-body text-[#98A3B3]">{f.note}</dd>
            </div>
          ))}
        </dl>
      </div>
    </aside>
  );
}
