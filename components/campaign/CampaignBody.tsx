"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import ProductGridCard from "@/components/ProductGridCard";
import { useNow } from "@/hooks/useNow";
import { getCampaignProducts } from "@/app/actions/campaigns";
import { campaignHasEnded } from "@/lib/campaigns";
import type { PaginationMeta, Product } from "@/types/api";
import type { PublicCampaign } from "@/types/deals";

function EndedNotice() {
  return (
    <div
      role="status"
      className="mx-4 my-12 rounded-2xl border border-ibd-border bg-white p-6 text-center sm:mx-auto sm:max-w-xl sm:p-8"
    >
      <h2 className="font-heading mb-2 text-2xl text-ibd-dark">This offer has ended</h2>
      <p className="font-body mb-6 text-ibd-dark/75">
        Thank you for stopping by. Prices on the shop are back to normal, and we will announce the
        next offer here and on the homepage.
      </p>
      <Link
        href="/products"
        className="font-body inline-flex min-h-11 items-center justify-center rounded-full bg-ibd-navy px-6 text-sm font-semibold text-white hover:bg-ibd-navy-deep"
      >
        Shop all products
      </Link>
    </div>
  );
}

/**
 * The campaign's product grid, or the "ended" notice. The page can be served from a cache, so the browser clock
 * decides when a campaign that has just ended switches to the notice (the cards hide expired sale prices on their
 * own, FE 2).
 */
export default function CampaignBody({
  campaign,
  initialProducts,
  initialPagination,
  loadFailed,
  hasKits = false,
}: {
  campaign: PublicCampaign;
  initialProducts: Product[];
  initialPagination: PaginationMeta;
  loadFailed: boolean;
  /** The campaign has kits above this section, so "no products yet" must not read as an empty page */
  hasKits?: boolean;
}) {
  const now = useNow();
  const [products, setProducts] = useState(initialProducts);
  const [page, setPage] = useState(initialPagination.page);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  if (campaignHasEnded(campaign, now)) return <EndedNotice />;

  const total = initialPagination.total;
  const hasMore = products.length < total;

  const showMore = () => {
    startTransition(async () => {
      // Left to reject, a transition takes the whole page to the error screen
      const next = await getCampaignProducts(campaign.slug, { page: page + 1, limit: 24 }).catch(
        () => null,
      );
      if (next?.success && next.data) {
        const seen = new Set(products.map((p) => p.id));
        setProducts([...products, ...next.data.products.filter((p) => !seen.has(p.id))]);
        setPage(page + 1);
        setError(false);
      } else {
        setError(true);
      }
    });
  };

  if (products.length === 0) {
    // A campaign made only of kits has nothing more to say here.
    if (hasKits && !loadFailed) return null;
    return (
      <div className="mx-auto my-12 max-w-xl px-6 text-center">
        <p className="font-body mb-6 text-ibd-dark/75">
          {loadFailed
            ? "We could not load the offers just now. Please refresh in a moment."
            : "The offers are being set up. Check back shortly, or browse the whole shop."}
        </p>
        <Link
          href="/products"
          className="font-body inline-flex min-h-11 items-center justify-center rounded-full bg-ibd-navy px-6 text-sm font-semibold text-white hover:bg-ibd-navy-deep"
        >
          Shop all products
        </Link>
      </div>
    );
  }

  return (
    <section aria-label="Offer products" className="mx-auto max-w-300 px-4 py-10 sm:px-6">
      <p className="font-body mb-5 text-sm text-ibd-dark/70">
        {total} {total === 1 ? "product" : "products"} on offer
      </p>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {products.map((product, i) => (
          <ProductGridCard key={product.id} product={product} index={i} />
        ))}
      </div>
      {hasMore && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={showMore}
            disabled={pending}
            className="font-body min-h-11 rounded-full border border-ibd-navy px-6 text-sm font-semibold text-ibd-navy hover:bg-ibd-navy hover:text-white disabled:opacity-60"
          >
            {pending ? "Loading…" : "Show more"}
          </button>
          {error && (
            <p role="alert" className="font-body mt-3 text-sm text-red-700">
              Could not load more. Please try again.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
