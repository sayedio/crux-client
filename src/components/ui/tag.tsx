import * as React from 'react';
import { cn } from '@/lib/cn';

export type Zone = 'ceil' | 'scrub' | 'neutral';

const zoneClass: Record<Zone, string> = {
  ceil: 'bg-ceil-tint text-ceil',
  scrub: 'bg-scrub-tint text-scrub',
  neutral: 'bg-surface-2 text-ink',
};

interface TagProps extends React.HTMLAttributes<HTMLSpanElement> {
  zone?: Zone;
}

/**
 * Wristband tag: a pill with a small punched hole at the left end.
 * Doctor concepts (specialization) use `ceil`, patient concepts (condition) use `scrub`.
 */
export function Tag({ zone = 'neutral', className, children, ...props }: TagProps) {
  return (
    <span className={cn('wristband', zoneClass[zone], className)} {...props}>
      {children}
    </span>
  );
}
