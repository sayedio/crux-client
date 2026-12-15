import { Skeleton } from '@/components/ui/skeleton';

export default function PatientDetailLoading() {
  return (
    <div className="flex flex-col gap-5" role="status" aria-label="Loading patient">
      <Skeleton className="h-[110px] w-full rounded-panel" />
      <div className="grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-panel" />
        <Skeleton className="h-64 rounded-panel" />
        <Skeleton className="h-48 rounded-panel" />
        <Skeleton className="h-48 rounded-panel" />
      </div>
    </div>
  );
}
