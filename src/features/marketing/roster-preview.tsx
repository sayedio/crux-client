import { Plus, TriangleAlert } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { SeverityMeter } from '@/components/ui/severity-meter';
import { Tag } from '@/components/ui/tag';
import { cn } from '@/lib/cn';
import type { Severity } from '@/shared';

const PATIENTS: { name: string; code: string; condition: string; severity: Severity }[] = [
  { name: 'Amina Rahman', code: 'PT-005001', condition: 'Asthma', severity: 'MODERATE' },
  { name: 'Tariq Hossain', code: 'PT-005002', condition: 'Hypertension', severity: 'LOW' },
  { name: 'Farzana Akter', code: 'PT-005003', condition: 'COPD', severity: 'HIGH' },
];

/**
 * A still life of the product, built from the real components (avatar, wristband tag, triage meter)
 * so it matches the app in both themes. It is an illustration: assistive tech hears one sentence.
 */
export function RosterPreview({ className }: { className?: string }) {
  return (
    <div
      role="img"
      aria-label="Preview of a doctor's page in Crux: caseload against the average, and a list of patients with condition and severity"
      className={cn('relative', className)}
    >
      <div aria-hidden className="rounded-[18px] border border-line bg-surface shadow-[var(--shadow-float)]">
        <div className="flex items-center gap-3 p-5">
          <Avatar name="Nadia Karim" zone="ceil" size="lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-title-3">Dr. Nadia Karim</p>
            <p className="truncate text-caption text-ink-muted">Cardiology, Square Hospital</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-scrub-tint px-2 py-1 text-caption font-semibold text-scrub">
            <span className="size-1.5 rounded-full bg-scrub" />
            Active
          </span>
        </div>

        <div className="border-y border-line px-5 py-4">
          <div className="flex items-baseline justify-between">
            <p className="text-caption text-ink-muted">Caseload</p>
            <p className="tnum text-label">
              212 <span className="font-normal text-ink-muted">patients</span>
            </p>
          </div>
          <div className="relative mt-2.5 h-2 rounded-full bg-surface-3">
            <span className="absolute inset-y-0 start-0 w-[74%] rounded-full bg-ceil" />
            <span className="absolute -inset-y-1 start-[66%] border-s border-dashed border-ink/50" />
          </div>
          <p className="mt-2 text-caption text-ink-muted">1.1 times the average of 191 patients</p>
        </div>

        <div className="px-5 pt-4 pb-5">
          <div className="flex items-center justify-between">
            <p className="text-label">Patients</p>
            <span className="inline-flex h-7 items-center gap-1 rounded-[7px] bg-ceil px-2.5 text-caption font-semibold text-on-zone">
              <Plus className="size-3.5" />
              Add patient
            </span>
          </div>
          <ul className="mt-2 divide-y divide-line">
            {PATIENTS.map((p) => (
              <li key={p.code} className="flex items-center gap-3 py-3">
                <Avatar name={p.name} zone="scrub" size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-label">{p.name}</p>
                  <p className="tnum text-caption text-ink-muted">{p.code}</p>
                </div>
                <Tag zone="scrub" className="hidden sm:inline-flex">
                  {p.condition}
                </Tag>
                <SeverityMeter level={p.severity} hideLabel />
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div
        aria-hidden
        className="absolute -bottom-9 -start-4 flex items-center gap-3 rounded-[14px] border border-line bg-surface py-3 ps-3 pe-4 shadow-[var(--shadow-float)] sm:-start-10"
      >
        <span className="grid size-9 place-items-center rounded-[10px] bg-warn-tint text-warn">
          <TriangleAlert className="size-4" />
        </span>
        <span>
          <span className="tnum block text-title-3">219 patients</span>
          <span className="block text-caption text-ink-muted">are waiting for a doctor</span>
        </span>
      </div>
    </div>
  );
}
