'use client';

import { useTheme } from 'next-themes';
import { Toaster as Sonner } from 'sonner';

/** Sonner themed with our tokens: surface background and a 4px stripe by kind. */
export function Toaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
      position="bottom-right"
      offset={{ bottom: 20, right: 20 }}
      mobileOffset={{ bottom: 88, left: 12, right: 12 }}
      gap={10}
      visibleToasts={3}
      toastOptions={{
        unstyled: true,
        duration: 5000,
        classNames: {
          toast:
            'float relative flex w-full items-start gap-3 overflow-hidden rounded-overlay bg-surface py-3.5 pe-4 ps-5 text-body text-ink before:absolute before:inset-y-0 before:start-0 before:w-1 before:bg-line-strong',
          title: 'font-semibold',
          description: 'text-caption text-ink-muted',
          success: 'before:!bg-scrub',
          error: 'before:!bg-danger',
          warning: 'before:!bg-sev-moderate',
          info: 'before:!bg-ceil',
          actionButton:
            'ms-auto shrink-0 rounded-control bg-ink px-3 py-1.5 text-label font-semibold text-canvas hover:bg-ink/85',
          cancelButton: 'ms-auto shrink-0 rounded-control px-3 py-1.5 text-label text-ink-muted',
        },
      }}
    />
  );
}
