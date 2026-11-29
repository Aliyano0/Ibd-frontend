import { PageSkeleton, SkeletonCard } from "@/components/ui/skeleton";
import { Suspense } from "react";
import CheckoutClient from "./CheckoutClient";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

// Metadata moved to layout.tsx to include robots directives

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutSkeleton />}>
      <CheckoutClient />
    </Suspense>
  );
}

function CheckoutSkeleton() {
  return (
    <PageSkeleton label="Loading checkout">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          {[180, 280, 200].map((height, i) => (
            <SkeletonCard key={i} className="shadow-none" style={{ height }} />
          ))}
        </div>
        <div className="space-y-4">
          {[220, 160, 80].map((height, i) => (
            <SkeletonCard key={i} className="shadow-none" style={{ height }} />
          ))}
        </div>
      </div>
    </PageSkeleton>
  );
}
