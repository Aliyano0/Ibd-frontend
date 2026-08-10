import type { Metadata } from "next";
import { Suspense } from "react";
import CheckoutClient from "./CheckoutClient";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

export const metadata: Metadata = {
  title: "Checkout — IBD Stationery",
  description: "Complete your order securely.",
};

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutSkeleton />}>
      <CheckoutClient />
    </Suspense>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="min-h-screen bg-ibd-cream animate-pulse">
      <div className="bg-ibd-navy py-10">
        <div className="max-w-300 mx-auto px-6">
          <div className="h-3 w-28 bg-white/20 rounded mb-3" />
          <div className="h-9 w-40 bg-white/20 rounded" />
        </div>
      </div>
      <div className="max-w-300 mx-auto px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8">
          <div className="space-y-5">
            {[180, 280, 200].map((h, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100" style={{ height: h }} />
            ))}
          </div>
          <div className="space-y-4">
            {[220, 160, 80].map((h, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100" style={{ height: h }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}