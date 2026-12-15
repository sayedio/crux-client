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
      className={cn('inline-flex rounded-control border border-line-strong bg-surface p-0.5', className)}
      {...aria}
    >
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          aria-label={o.ariaLabel}
          className={cn(
            'inline-flex items-center justify-center gap-1.5 rounded-[6px] px-3 text-label text-ink-muted transition-colors duration-[120ms]',
            size === 'md' ? 'h-9 min-w-10' : 'h-7 min-w-8 px-2.5',
            'hover:text-ink data-[state=on]:bg-ink data-[state=on]:text-canvas disabled:opacity-45',
          )}
        >
          {o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
