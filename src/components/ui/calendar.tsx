'use client';

import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { DayPicker, type DayPickerProps } from 'react-day-picker';
import { cn } from '@/lib/cn';

/** Calendar skinned with our tokens. Week starts on Monday; the dropdown caption makes year jumps cheap. */
export function Calendar({ className, classNames, ...props }: DayPickerProps) {
  return (
    <DayPicker
      weekStartsOn={1}
      showOutsideDays
      className={cn('p-3', className)}
      classNames={{
        months: 'relative flex flex-col gap-4',
        month: 'flex flex-col gap-3',
        month_caption: 'flex h-9 items-center justify-center px-10',
        caption_label: 'text-label text-ink',
        dropdowns: 'flex items-center gap-1.5',
        dropdown_root: 'relative inline-flex items-center rounded-control hover:bg-surface-2',
        dropdown: 'absolute inset-0 w-full cursor-pointer opacity-0',
        nav: 'absolute inset-x-0 top-0 flex h-9 items-center justify-between',
        button_previous:
          'grid size-9 place-items-center rounded-control text-ink-muted hover:bg-surface-2 hover:text-ink disabled:opacity-40',
        button_next:
          'grid size-9 place-items-center rounded-control text-ink-muted hover:bg-surface-2 hover:text-ink disabled:opacity-40',
        month_grid: 'w-full border-collapse',
        weekdays: 'flex',
        weekday: 'size-10 text-caption font-semibold text-ink-muted grid place-items-center',
        week: 'mt-1 flex',
        day: 'relative size-10 p-0 text-center text-body',
        day_button:
          'size-10 rounded-control tnum transition-colors hover:bg-surface-2 aria-selected:hover:bg-ink focus-visible:outline-2 focus-visible:outline-focus',
        selected: '[&>button]:bg-ink [&>button]:text-canvas [&>button]:hover:bg-ink',
        today: '[&>button]:font-bold [&>button]:text-ceil',
        outside: 'opacity-40',
        disabled: 'opacity-30 pointer-events-none',
        hidden: 'invisible',
        range_start: 'rounded-s-control',
        range_end: 'rounded-e-control',
        range_middle: '[&>button]:rounded-none [&>button]:bg-ceil-tint [&>button]:text-ink',
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: c }) => {
          const Icon =
            orientation === 'left' ? ChevronLeft : orientation === 'right' ? ChevronRight : ChevronDown;
          return <Icon className={cn('size-4', c)} aria-hidden />;
        },
      }}
      {...props}
    />
  );
}
