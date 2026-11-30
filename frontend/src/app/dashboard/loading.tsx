import { Skeleton } from '@/components/ui/skeleton';

/** Shown while a dashboard page loads after the shell is already on screen (design.md §9). */
export default function DashboardLoading() {
  return (
    <div role="status" className="flex flex-col gap-lg">
      <span className="sr-only">Loading…</span>
      <div className="flex flex-col gap-sm">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      <Skeleton className="h-48 w-full rounded-md" />
    </div>
  );
}
