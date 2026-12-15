'use client';

import { CalendarDays, X } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/lib/cn';
import { formatDate, parseLocalDate, toLocalDateString } from '@/lib/format/date';
import { Calendar } from './calendar';
import { controlClass } from './field';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

interface DatePickerProps {
  id?: string;
  /** `yyyy-MM-dd` or undefined. */
  value: string | undefined;
  onValueChange: (value: string | undefined) => void;
  placeholder?: string;
  /** Inclusive limits as `yyyy-MM-dd`. */
  min?: string;
  max?: string;
  /** Opens on this month when no value is set (e.g. a birth date picker opens in the past). */
  defaultMonth?: string;
  clearable?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  'aria-describedby'?: string;
  className?: string;
  /** Year range shown in the caption dropdown. */
  yearsBack?: number;
}

/** Single-date picker in a popover. Works with plain `yyyy-MM-dd` strings, never UTC-shifted. */
export function DatePicker({
  id,
  value,
  onValueChange,
  placeholder = 'Pick a date',
  min,
  max,
  defaultMonth,
  clearable,
  invalid,
  disabled,
  className,
  yearsBack = 120,
  ...aria
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const selected = value ? parseLocalDate(value) : undefined;
  const minDate = min ? parseLocalDate(min) : undefined;
  const maxDate = max ? parseLocalDate(max) : undefined;
  const thisYear = new Date().getFullYear();

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className="relative">
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            disabled={disabled}
            data-invalid={invalid || undefined}
            aria-haspopup="dialog"
            className={cn(
              controlClass,
              'flex h-11 items-center gap-2.5 px-3 text-start',
              clearable && value && 'pe-10',
              className,
            )}
            {...aria}
          >
            <CalendarDays className="size-4 shrink-0 text-ink-muted" aria-hidden />
            <span className={cn('truncate', !selected && 'text-ink-muted/80')}>
              {selected ? formatDate(selected) : placeholder}
            </span>
          </button>
        </PopoverTrigger>
        {clearable && value && !disabled && (
          <button
            type="button"
            aria-label="Clear date"
            onClick={() => onValueChange(undefined)}
            className="absolute end-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-control text-ink-muted hover:bg-surface-2 hover:text-ink"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>
      <PopoverContent className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={
            selected ?? (defaultMonth ? parseLocalDate(defaultMonth) : undefined) ?? maxDate ?? new Date()
          }
          onSelect={(date) => {
            onValueChange(date ? toLocalDateString(date) : undefined);
            setOpen(false);
          }}
          captionLayout="dropdown"
          startMonth={minDate ?? new Date(thisYear - yearsBack, 0)}
          endMonth={maxDate ?? new Date(thisYear + 1, 11)}
          disabled={[...(minDate ? [{ before: minDate }] : []), ...(maxDate ? [{ after: maxDate }] : [])]}
        />
      </PopoverContent>
    </Popover>
  );
}
