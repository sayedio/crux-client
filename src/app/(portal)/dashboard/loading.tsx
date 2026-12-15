import { PanelSkeleton, SignBandSkeleton } from '@/components/feedback/skeletons';

export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-5">
      <SignBandSkeleton />
      <PanelSkeleton height={96} />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-12">
        <PanelSkeleton height={280} className="md:col-span-2 xl:col-span-8" />
        <PanelSkeleton height={280} className="md:col-span-2 xl:col-span-4" />
        <PanelSkeleton height={340} className="md:col-span-2 xl:col-span-7" />
        <PanelSkeleton height={340} className="xl:col-span-5" />
      </div>
    </div>
  );
}
