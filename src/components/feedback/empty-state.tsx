import type { LucideIcon } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/lib/cn';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  zone?: 'ceil' | 'scrub' | 'ink';
  className?: string;
}

const tone = {
  ceil: 'bg-ceil-tint text-ceil',
  scrub: 'bg-scrub-tint text-scrub',
  ink: 'bg-surface-2 text-ink',
} as const;

/** An empty region invites the next action. It never apologizes. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  zone = 'ink',
  className,
}: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-14 text-center', className)}>
      {Icon && (
        <span className={cn('mb-4 grid size-14 place-items-center rounded-2xl', tone[zone])}>
          <Icon className="size-6" strokeWidth={1.75} aria-hidden />
        </span>
      )}
      <h2 className="text-title-3">{title}</h2>
      {description && <p className="mt-1.5 max-w-md text-body-lg text-ink-muted">{description}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
