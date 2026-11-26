"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ProductCarouselCard from "@/components/ProductCarouselCard";
import {
  getFeaturedProducts,
  getLocallyManufactured,
  getNewArrivals,
} from "@/app/actions/products";
import type { Product } from "@/types/api";

type TabId = "featured" | "new-arrivals" | "locally-made";

/** One list as loaded on the server. `ok: false` means the backend failed, so the browser retries. */
export interface ProductList {
  items: Product[];
  ok: boolean;
}

export interface PopularProductsData {
  featured: ProductList;
  newArrivals: ProductList;
  locallyMade: ProductList;
}

const LIMIT = 8;

const TABS: ReadonlyArray<{ id: TabId; label: string; href: string }> = [
  { id: "featured", label: "Featured", href: "/products?collection=featured" },
  { id: "new-arrivals", label: "New arrivals", href: "/products?collection=new-arrivals" },
  { id: "locally-made", label: "Locally made", href: "/products?collection=locally-made" },
];

/**
 * "Popular right now" (spec 043 D14): one section with tabs instead of three carousels.
 * Lists are server-rendered (fast, crawlable); any list the backend failed to deliver during
 * page generation is fetched in the browser so the homepage is never left empty.
 */
export default function PopularProducts({ initial }: { initial: PopularProductsData }) {
  const [lists, setLists] = useState<Record<TabId, Product[]>>({
    featured: initial.featured.items,
    "new-arrivals": initial.newArrivals.items,
    "locally-made": initial.locallyMade.items,
  });
  const [pending, setPending] = useState<Record<TabId, boolean>>({
    featured: !initial.featured.ok,
    "new-arrivals": !initial.newArrivals.ok,
    "locally-made": !initial.locallyMade.ok,
  });
  const [active, setActive] = useState<TabId>(() => {
    const firstWithItems = TABS.find((t) => {
      const list =
        t.id === "featured"
          ? initial.featured
          : t.id === "new-arrivals"
            ? initial.newArrivals
            : initial.locallyMade;
      return list.items.length > 0;
    });
    return firstWithItems?.id ?? "featured";
  });
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Browser-side retry for lists the server could not load.
  useEffect(() => {
    const loaders: Array<[TabId, (limit: number) => ReturnType<typeof getFeaturedProducts>]> = [
      ["featured", getFeaturedProducts],
      ["new-arrivals", getNewArrivals],
      ["locally-made", getLocallyManufactured],
    ];
    loaders.forEach(async ([id, load]) => {
      if (!pending[id]) return;
      try {
        const res = await load(LIMIT);
        if (res.success && res.data) setLists((prev) => ({ ...prev, [id]: res.data as Product[] }));
      } catch (error) {
        console.error(`Failed to load ${id} products:`, error);
      } finally {
        setPending((prev) => ({ ...prev, [id]: false }));
      }
    });
    // Run once on mount: `pending` is only read to decide what to retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loading = Object.values(pending).some(Boolean);
  const visibleTabs = TABS.filter((t) => lists[t.id].length > 0 || pending[t.id]);
  const current = visibleTabs.find((t) => t.id === active) ?? visibleTabs[0];
  const products = current ? lists[current.id] : [];

  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next =
      visibleTabs[
        (index + (e.key === "ArrowRight" ? 1 : -1) + visibleTabs.length) % visibleTabs.length
      ];
    setActive(next.id);
    tabRefs.current[next.id]?.focus();
  };

  return (
    <section
      id="featured"
      aria-labelledby="popular-heading"
      className="scroll-mt-24 bg-white py-12 md:py-16"
    >
      <div className="mx-auto max-w-300 px-6">
        <div className="mb-6">
          <div className="mb-4 flex items-end justify-between gap-4">
            <h2
              id="popular-heading"
              className="font-heading text-[1.7rem] leading-tight text-ibd-dark md:text-4xl"
            >
              Popular right now
            </h2>
            <Link
              href={current?.href ?? "/products"}
              className="font-body inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-ibd-navy hover:text-ibd-dark"
            >
              View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          {visibleTabs.length > 1 && (
            <div>
              <div
                role="tablist"
                aria-label="Product collections"
                className="flex flex-wrap gap-1.5 sm:gap-2"
              >
                {visibleTabs.map((tab, i) => {
                  const selected = current?.id === tab.id;
                  return (
                    <button
                      key={tab.id}
                      ref={(el) => {
                        tabRefs.current[tab.id] = el;
                      }}
                      role="tab"
                      id={`tab-${tab.id}`}
                      type="button"
                      aria-selected={selected}
                      aria-controls="popular-panel"
                      tabIndex={selected ? 0 : -1}
                      onClick={() => setActive(tab.id)}
                      onKeyDown={(e) => onKeyDown(e, i)}
                      className={`font-body min-h-11 rounded-full px-3.5 text-[13px] font-semibold transition-colors sm:px-5 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ibd-navy ${
                        selected
                          ? "bg-ibd-navy text-white"
                          : "bg-ibd-light text-ibd-dark hover:bg-ibd-navy/10"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div
          id="popular-panel"
          role={visibleTabs.length > 1 ? "tabpanel" : undefined}
          aria-labelledby={current ? `tab-${current.id}` : undefined}
        >
          {products.length > 0 ? (
            <ul className="grid grid-cols-2 items-stretch gap-3 sm:gap-4 md:grid-cols-4">
              {products.map((product, index) => (
                <li key={product.id} className="min-w-0">
                  <ProductCarouselCard product={product} index={index} fluid />
                </li>
              ))}
            </ul>
          ) : loading ? (
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4" aria-hidden="true">
              {Array.from({ length: LIMIT }).map((_, i) => (
                <li key={i} className="overflow-hidden rounded-2xl bg-ibd-cream">
                  <Skeleton className="aspect-square w-full rounded-none" />
                  <div className="space-y-2 p-3">
                    <Skeleton className="h-2 w-12" />
                    <Skeleton className="h-3 w-3/4" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="font-body py-10 text-center text-gray-600">
              New products are on their way.{" "}
              <Link href="/products" className="font-semibold text-ibd-navy underline">
                Browse everything we have
              </Link>
              .
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
