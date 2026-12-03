"use client";

import Link from "next/link";
import KitCard from "@/components/kits/KitCard";
import { useNow } from "@/hooks/useNow";
import { liveKits } from "@/lib/kitDisplay";
import type { PublicKit } from "@/types/kits";

/** The `/kits` page body. The browser clock drops a kit whose end passed since the page was cached. */
export default function KitsListClient({ kits }: { kits: PublicKit[] }) {
  const now = useNow();
  const shown = liveKits(kits, now);

  return (
    <div className="min-h-screen bg-ibd-cream">
      <div className="bg-ibd-navy py-10">
        <div className="mx-auto max-w-300 px-6">
          <nav
            aria-label="Breadcrumb"
            className="font-body mb-3 flex items-center gap-2 text-xs text-white/60 [&_a]:tap-link"
          >
            <Link href="/" className="transition-colors hover:text-white">
              Home
            </Link>
            <span>/</span>
            <span className="text-white">Kits</span>
          </nav>
          <h1 className="font-heading text-3xl text-white md:text-4xl">Ready-made kits</h1>
          <p className="font-body mt-2 max-w-xl text-sm text-white/75">
            Everything you need in one pack, at one set price.
          </p>
        </div>
      </div>

      <section aria-label="Kits" className="mx-auto max-w-300 px-4 py-10 sm:px-6">
        {shown.length === 0 ? (
          <div className="mx-auto max-w-xl py-10 text-center">
            <p className="font-body mb-6 text-ibd-dark/75">
              There are no kits on offer right now. Browse the whole shop in the meantime.
            </p>
            <Link
              href="/products"
              className="font-body inline-flex min-h-11 items-center justify-center rounded-full bg-ibd-navy px-6 text-sm font-semibold text-white hover:bg-ibd-navy-deep"
            >
              Shop all products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((kit, i) => (
              <KitCard key={kit.id} kit={kit} priority={i < 3} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
