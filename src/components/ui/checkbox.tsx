'use client';

import { Check, Minus } from 'lucide-react';
import { Checkbox as CheckboxPrimitive } from 'radix-ui';
import * as React from 'react';
import { cn } from '@/lib/cn';

interface CheckboxProps extends Omit<React.ComponentProps<typeof CheckboxPrimitive.Root>, 'children'> {
  label?: React.ReactNode;
  hint?: React.ReactNode;
}

export function Checkbox({ className, label, hint, id, ...props }: CheckboxProps) {
  const generated = React.useId();
  const checkboxId = id ?? generated;
  const box = (
    <CheckboxPrimitive.Root
      id={checkboxId}
      className={cn(
        'grid size-5 shrink-0 place-items-center rounded-[5px] border border-line-strong bg-surface transition-colors duration-[120ms]',
        'hover:border-ink-muted data-[state=checked]:border-ink data-[state=checked]:bg-ink data-[state=indeterminate]:border-ink data-[state=indeterminate]:bg-ink',
        'disabled:opacity-45',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="text-canvas">
        {props.checked === 'indeterminate' ? (
          <Minus className="size-3.5" strokeWidth={3} aria-hidden />
        ) : (
          <Check className="size-3.5" strokeWidth={3} aria-hidden />
        )}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
  if (!label) return box;
  return (
    <div className="flex items-start gap-3">
      <span className="grid min-h-6 place-items-center">{box}</span>
      <label htmlFor={checkboxId} className="cursor-pointer text-body text-ink">
        {label}
        {hint && <span className="block text-caption text-ink-muted">{hint}</span>}
      </label>
    </div>
  );
}
