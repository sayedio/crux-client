'use client';

import { Switch as SwitchPrimitive } from 'radix-ui';
import * as React from 'react';
import { cn } from '@/lib/cn';

export function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'relative h-6 w-10 shrink-0 rounded-full border border-line-strong bg-surface-2 transition-colors duration-[120ms]',
        'data-[state=checked]:border-ink data-[state=checked]:bg-ink disabled:opacity-45',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-4 translate-x-1 rounded-full bg-ink-muted transition-transform duration-[120ms] data-[state=checked]:translate-x-[18px] data-[state=checked]:bg-canvas" />
    </SwitchPrimitive.Root>
  );
}
