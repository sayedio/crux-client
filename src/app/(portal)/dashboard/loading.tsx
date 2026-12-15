import { Skeleton } from '@/components/ui/skeleton';
import { PanelSkeleton, SignBandSkeleton } from '@/components/feedback/skeletons';

export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-6">
      <SignBandSkeleton />
      <Skeleton className="h-[130px] w-full rounded-panel" />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-12">
        <PanelSkeleton height={320} className="md:col-span-2 xl:col-span-8" />
        <PanelSkeleton height={320} className="md:col-span-2 xl:col-span-4" />
        <PanelSkeleton height={420} className="md:col-span-2 xl:col-span-7" />
        <PanelSkeleton height={420} className="md:col-span-2 xl:col-span-5" />
      </div>
    </div>
  );
}
