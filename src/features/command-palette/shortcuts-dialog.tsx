'use client';

import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Kbd } from '@/components/ui/kbd';

const GROUPS: { heading: string; rows: { keys: string[]; label: string }[] }[] = [
  {
    heading: 'Move around',
    rows: [
      { keys: ['G', 'H'], label: 'Go to the dashboard' },
      { keys: ['G', 'D'], label: 'Go to doctors' },
      { keys: ['G', 'P'], label: 'Go to patients' },
      { keys: ['G', 'S'], label: 'Go to settings' },
      { keys: ['Ctrl', 'K'], label: 'Search and commands' },
    ],
  },
  {
    heading: 'Work faster',
    rows: [
      { keys: ['N'], label: 'Add a doctor or patient on the current page' },
      { keys: ['/'], label: 'Focus the search box' },
      { keys: ['Ctrl', 'Enter'], label: 'Submit the open form' },
      { keys: ['Esc'], label: 'Close the open panel' },
      { keys: ['?'], label: 'Show this list' },
    ],
  },
];

export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Keyboard shortcuts"
        description="Single keys work when you are not typing in a field."
      >
        <div className="grid gap-6 sm:grid-cols-2">
          {GROUPS.map((group) => (
            <section key={group.heading}>
              <h3 className="mb-3 text-label text-ink-muted">{group.heading}</h3>
              <dl className="flex flex-col gap-2.5">
                {group.rows.map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-3">
                    <dt className="text-body text-ink">{row.label}</dt>
                    <dd className="flex shrink-0 items-center gap-1">
                      {row.keys.map((k) => (
                        <Kbd key={k}>{k}</Kbd>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
