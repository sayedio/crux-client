import { Skeleton } from '@/components/ui/skeleton';
import { TableSkeleton } from '@/components/feedback/skeletons';

export default function DoctorDetailLoading() {
  return (
    <div className="flex flex-col gap-5" role="status" aria-label="Loading doctor">
      <Skeleton className="h-[110px] w-full rounded-panel" />
      <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Skeleton className="h-72 rounded-panel" />
        <div className="panel overflow-hidden">
          <TableSkeleton rows={6} />
        </div>
      </div>
    </div>
  );
}
