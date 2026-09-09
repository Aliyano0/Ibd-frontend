"use client";

// Loading skeletons for Phase 2 components

// Bulk Variant Wizard Skeleton
export function BulkVariantWizardSkeleton() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[85vh] overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-48 mb-2" />
          <div className="h-4 bg-gray-200 rounded w-24" />
        </div>
        <div className="px-6 py-6 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-12 bg-gray-100 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}

// Category Tree Skeleton
export function CategoryTreeSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="border border-gray-200 rounded-xl p-4 bg-white space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-2 py-2 px-3 animate-pulse">
          <div className="w-4 h-4 bg-gray-200 rounded" />
          <div className="w-5 h-5 bg-gray-200 rounded" />
          <div className="w-5 h-5 bg-gray-200 rounded" />
          <div className="flex-1 h-5 bg-gray-200 rounded" />
          <div className="w-16 h-5 bg-gray-200 rounded" />
        </div>
      ))}
    </div>
  );
}

// Visual Image Grid Skeleton
export function VisualImageGridSkeleton({ columns = 4 }: { columns?: number }) {
  return (
    <div className="space-y-4">
      <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 animate-pulse">
        <div className="flex flex-col items-center justify-center">
          <div className="w-10 h-10 bg-gray-200 rounded-full mb-3" />
          <div className="h-4 bg-gray-200 rounded w-32 mb-2" />
          <div className="h-3 bg-gray-200 rounded w-48 mb-4" />
          <div className="h-10 w-32 bg-gray-200 rounded-lg" />
        </div>
      </div>
      <div
        className="grid gap-4"
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: columns }).map((_, i) => (
          <div
            key={i}
            className="relative aspect-square bg-gray-100 rounded-lg animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}

// Variant Image Preview Skeleton
export function VariantImagePreviewSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="w-12 h-12 bg-gray-100 rounded-md border border-gray-200 animate-pulse"
        />
      ))}
    </div>
  );
}

// Quick View Modal Skeleton
export function QuickViewModalSkeleton() {
  return (
    <div className="fixed inset-0 z-[101] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        <div className="grid md:grid-cols-2 gap-8 p-6 md:p-8">
          {/* Image skeleton */}
          <div className="relative aspect-square bg-gray-100 rounded-xl animate-pulse" />

          {/* Details skeleton */}
          <div className="flex flex-col gap-6">
            <div className="space-y-2 animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-3/4" />
              <div className="h-4 bg-gray-200 rounded w-1/2" />
            </div>
            <div className="h-10 bg-gray-200 rounded w-32 animate-pulse" />
            <div className="h-6 bg-gray-200 rounded w-40 animate-pulse" />
            <div className="space-y-3 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-20" />
              <div className="flex gap-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="w-10 h-10 bg-gray-100 rounded-full" />
                ))}
              </div>
            </div>
            <div className="space-y-3 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-20" />
              <div className="flex gap-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="w-16 h-10 bg-gray-100 rounded" />
                ))}
              </div>
            </div>
            <div className="mt-auto pt-4 border-t">
              <div className="h-12 bg-gray-200 rounded-lg animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Color Swatch Selector Skeleton
export function ColorSwatchSelectorSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="flex flex-wrap gap-2">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="w-10 h-10 rounded-full bg-gray-100 border-2 border-gray-200 animate-pulse"
        />
      ))}
    </div>
  );
}

// Size Tile Selector Skeleton
export function SizeTileSelectorSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="flex flex-wrap gap-2">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="min-w-[3rem] h-10 bg-gray-100 rounded border border-gray-200 animate-pulse"
          style={{ width: "4rem" }}
        />
      ))}
    </div>
  );
}

// Generic Card Skeleton
export function CardSkeleton({
  rows = 3,
  hasImage = false,
}: {
  rows?: number;
  hasImage?: boolean;
}) {
  return (
    <div className="border border-gray-200 rounded-xl p-4 bg-white space-y-3 animate-pulse">
      {hasImage && <div className="aspect-video bg-gray-100 rounded-lg" />}
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-4 bg-gray-200 rounded"
          style={{ width: i === rows - 1 ? "60%" : "100%" }}
        />
      ))}
    </div>
  );
}

// Table Row Skeleton
export function TableRowSkeleton({ columns = 4 }: { columns?: number }) {
  return (
    <div className="flex items-center gap-4 py-3 px-4 border-b border-gray-100 animate-pulse">
      {Array.from({ length: columns }).map((_, i) => (
        <div key={i} className="flex-1 h-4 bg-gray-200 rounded" />
      ))}
    </div>
  );
}

// Full Page Loading
export function FullPageLoading({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-ibd-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm font-medium text-gray-600">{message}</p>
      </div>
    </div>
  );
}
