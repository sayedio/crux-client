import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/cn';

/**
 * Loading shapes for each Settings tab. The page header and the tab strip stay on screen while these
 * show, so each one only has to match the content below them: the same cards, the same columns.
 */

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('panel p-5 sm:p-6', className)}>{children}</div>;
}

function CardTitle({ description = true }: { description?: boolean }) {
  return (
    <>
      <Skeleton className="h-5 w-36" />
      {description && <Skeleton className="mt-2 h-3.5 w-64 max-w-full" />}
    </>
  );
}

/** Profile: account, appearance, change password and sessions. */
export function ProfileSkeleton() {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2" role="status" aria-label="Loading profile">
      <div className="flex flex-col gap-5">
        <Card>
          <CardTitle description={false} />
          <div className="mt-5 flex items-center gap-4">
            <Skeleton className="size-12 shrink-0 rounded-full" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-3.5 w-52 max-w-full" />
            </div>
          </div>
          <div className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Skeleton className="h-3 w-10" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-full" />
            </div>
            <div className="flex flex-col gap-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-36" />
            </div>
          </div>
        </Card>
        <Card>
          <CardTitle />
          <div className="mt-5 grid grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-panel border border-line p-2">
                <Skeleton className="aspect-[8/5] w-full" />
                <Skeleton className="mt-2.5 mb-1 h-3.5 w-12" />
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5">
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-44" />
            </div>
            <Skeleton className="h-9 w-44 rounded-control" />
          </div>
        </Card>
      </div>
      <div className="flex flex-col gap-5">
        <Card>
          <CardTitle />
          <div className="mt-5 flex flex-col gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-11 w-full" />
              </div>
            ))}
            <div className="flex justify-end pt-1">
              <Skeleton className="h-10 w-40" />
            </div>
          </div>
        </Card>
        <Card>
          <CardTitle />
          <Skeleton className="mt-5 h-10 w-48" />
        </Card>
      </div>
    </div>
  );
}

/** A row with a leading circle, two lines of text and a few trailing cells. */
function PersonRows({ rows, columns }: { rows: number; columns: 'users' | 'activity' }) {
  return (
    <div className="divide-y divide-line">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-[var(--row-h)] items-center gap-4 px-5">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-44 max-w-[60%]" />
            <Skeleton className="h-3 w-56 max-w-[45%]" />
          </div>
          {columns === 'users' ? (
            <>
              <Skeleton className="hidden h-6 w-24 rounded-full md:block" />
              <Skeleton className="hidden h-3.5 w-16 lg:block" />
              <Skeleton className="hidden h-3.5 w-28 lg:block" />
            </>
          ) : (
            <>
              <Skeleton className="hidden h-6 w-20 rounded-full md:block" />
              <Skeleton className="h-3.5 w-20" />
            </>
          )}
        </div>
      ))}
    </div>
  );
}

/** Users: toolbar, then people with a role and a status. */
export function UsersSkeleton() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Loading users">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-full max-w-md gap-2">
          <Skeleton className="h-9 flex-1" />
          <Skeleton className="hidden h-9 w-24 sm:block" />
          <Skeleton className="hidden h-9 w-24 sm:block" />
        </div>
        <Skeleton className="h-9 w-28" />
      </div>
      <div className="panel overflow-hidden">
        <PersonRows rows={7} columns="users" />
      </div>
    </div>
  );
}

/** Vocabularies: a sentence and an add button, then terms with a key, an order and a switch. */
export function VocabulariesSkeleton() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Loading vocabularies">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-3.5 w-80 max-w-full" />
          <Skeleton className="h-3.5 w-52 max-w-full" />
        </div>
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="panel overflow-hidden divide-y divide-line">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex h-[var(--row-h)] items-center gap-4 px-5">
            <div className="flex min-w-0 flex-[2] flex-col gap-1.5">
              <Skeleton className="h-3.5 w-40 max-w-[70%]" />
              <Skeleton className="h-3 w-56 max-w-[50%]" />
            </div>
            <Skeleton className="hidden h-6 w-28 rounded-full md:block" />
            <Skeleton className="hidden h-3.5 w-6 lg:block" />
            <div className="ms-auto flex items-center gap-2.5">
              <Skeleton className="h-5 w-9 rounded-full" />
              <Skeleton className="hidden h-3.5 w-6 sm:block" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Activity: a sentence, then a filter row over a feed of who did what. */
export function ActivitySkeleton() {
  return (
    <div className="flex flex-col gap-5" role="status" aria-label="Loading activity">
      <Skeleton className="h-3.5 w-64 max-w-full" />
      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-end gap-3 border-b border-line p-3 sm:px-4">
          <div className="flex w-full flex-col gap-2 sm:w-52">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-72">
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
        <PersonRows rows={9} columns="activity" />
      </div>
    </div>
  );
}
