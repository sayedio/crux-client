'use client';

import { ToggleGroup } from 'radix-ui';
import * as React from 'react';
import { cn } from '@/lib/cn';

export interface SegmentOption<T extends string> {
  value: T;
  label: React.ReactNode;
  /** Accessible name when `label` is an icon. */
  ariaLabel?: string;
}

interface SegmentedControlProps<T extends string> {
  value: T | undefined;
  onValueChange: (value: T) => void;
  options: SegmentOption<T>[];
  'aria-label'?: string;
  size?: 'sm' | 'md';
  id?: string;
  className?: string;
  disabled?: boolean;
}

/** Single-choice toggle group. Radix reports an empty value when the active item is clicked again; we ignore that. */
export function SegmentedControl<T extends string>({
  value,
  onValueChange,
  options,
  size = 'md',
  id,
  className,
  disabled,
  ...aria
}: SegmentedControlProps<T>) {
  return (
    <ToggleGroup.Root
      id={id}
      type="single"
      value={value ?? ''}
      disabled={disabled}
      onValueChange={(v) => {
        if (v) onValueChange(v as T);
      }}
      className={cn('inline-flex rounded-[9px] bg-surface-3/70 p-[3px]', className)}
      {...aria}
    >
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          aria-label={o.ariaLabel}
          className={cn(
            'inline-flex items-center justify-center gap-1.5 rounded-[6px] px-3 text-label text-ink-muted transition-[background-color,color,box-shadow] duration-[120ms]',
            size === 'md' ? 'h-8 min-w-9' : 'h-[26px] min-w-7 px-2 text-caption',
            'hover:text-ink data-[state=on]:bg-surface data-[state=on]:text-ink data-[state=on]:shadow-[0_1px_2px_rgb(16_24_40/0.12),0_0_0_1px_var(--line)] disabled:opacity-45',
          )}
        >
          {o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
