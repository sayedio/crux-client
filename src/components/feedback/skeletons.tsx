import { cn } from '@/lib/cn';
import { Skeleton } from '@/components/ui/skeleton';

/** Table-shaped placeholder: N rows with the same rhythm as the real rows. */
export function TableSkeleton({ rows = 8, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('divide-y divide-line', className)} role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-[var(--row-h)] items-center gap-4 px-5">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-40 max-w-[60%]" />
            <Skeleton className="h-3 w-24 max-w-[40%]" />
          </div>
          <Skeleton className="hidden h-6 w-28 rounded-full md:block" />
          <Skeleton className="hidden h-3.5 w-24 lg:block" />
          <Skeleton className="h-3.5 w-12" />
        </div>
      ))}
    </div>
  );
}

export function SignBandSkeleton() {
  return (
    <div className="flex items-center gap-3.5 py-1">
      <Skeleton className="size-10 rounded-[10px]" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-3.5 w-64 max-w-[60vw]" />
      </div>
    </div>
  );
}

/** Chart-shaped placeholder with a fixed height so panels never shift the layout. */
export function PanelSkeleton({ height = 260, className }: { height?: number; className?: string }) {
  return (
    <div className={cn('panel p-5', className)} role="status" aria-label="Loading">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="mt-2 h-3.5 w-64 max-w-full" />
      <Skeleton className="mt-6 w-full" style={{ height }} />
    </div>
  );
}

export function ListPageSkeleton({ zone }: { zone: 'ceil' | 'scrub' }) {
  return (
    <div className="flex flex-col gap-5" aria-busy="true">
      <SignBandSkeleton />
      <div className="flex gap-2">
        <Skeleton className="h-9 w-full max-w-sm" />
        <Skeleton className="hidden h-9 w-28 sm:block" />
        <Skeleton className="hidden h-9 w-28 sm:block" />
      </div>
      <div className="panel overflow-hidden" data-zone={zone}>
        <TableSkeleton rows={9} />
      </div>
    </div>
  );
}
