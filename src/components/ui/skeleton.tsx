import { cn } from '@/lib/cn';

/** Shape-matched placeholder. Never used for a centered "loading" spinner. */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn('skeleton rounded-control', className)} {...props} />;
}
