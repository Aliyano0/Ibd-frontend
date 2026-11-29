import { PageSkeleton, SkeletonCard } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <PageSkeleton label="Loading your order">
      <div className="mx-auto max-w-2xl space-y-5">
        <SkeletonCard className="h-40 shadow-none" />
        <SkeletonCard className="h-56 shadow-none" />
      </div>
    </PageSkeleton>
  );
}
