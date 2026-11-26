/**
 * Shared loading skeletons — the one place a "content is on its way" placeholder is built.
 *
 * Rules every skeleton here follows (they are the reasons the older hand-built ones misbehaved):
 *  - Only the blocks animate, never the page container, so the background and layout stay still.
 *  - `motion-reduce:animate-none`: people who asked their system for less motion get a still placeholder.
 *  - Blocks are `aria-hidden`; a group is ONE `role="status"` region with a single screen-reader label,
 *    so assistive tech announces "Loading orders" once instead of reading dozens of empty boxes.
 *  - The shapes mirror the real screen (same banner, card radius, grid columns), so nothing jumps when the
 *    data arrives.
 *  - No "use client": these render on the server, so `loading.tsx` route files and Suspense fallbacks can use
 *    them with zero client JavaScript.
 *
 * Use <SkeletonRegion> around a composition, <Skeleton> for a custom shape, and the ready-made pieces
 * (PageBannerSkeleton, ProductGridSkeleton, AdminTableSkeleton, AdminCardListSkeleton, DetailPageSkeleton,
 * SkeletonCard, SkeletonText) for the common screens.
 */
import type { CSSProperties, ReactNode } from "react";

type Tone = "light" | "dark";

/** `light` for white/cream surfaces; `dark` for blocks drawn on the navy banner. */
const TONE: Record<Tone, string> = {
  light: "bg-gray-200",
  dark: "bg-white/20",
};

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

interface SkeletonProps {
  /** Size and shape: `h-4 w-32`, `size-10 rounded-full`, `aspect-4/3 w-full`. Defaults to a small rounded box. */
  className?: string;
  tone?: Tone;
  style?: CSSProperties;
}

/** One placeholder block. Always decorative: put it inside a <SkeletonRegion>. */
export function Skeleton({ className, tone = "light", style }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cx("animate-pulse rounded motion-reduce:animate-none", TONE[tone], className)}
      style={style}
    />
  );
}

interface SkeletonRegionProps {
  /** Spoken once to screen readers, e.g. "Loading orders". No trailing dots. */
  label?: string;
  className?: string;
  children: ReactNode;
}

/** Wraps a group of skeleton blocks as a single live "loading" region. */
export function SkeletonRegion({ label = "Loading", className, children }: SkeletonRegionProps) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">{label}…</span>
      {children}
    </div>
  );
}

/** A paragraph: `lines` bars, the last one shorter. */
export function SkeletonText({
  lines = 3,
  className,
  tone = "light",
}: {
  lines?: number;
  className?: string;
  tone?: Tone;
}) {
  return (
    <div aria-hidden="true" className={cx("space-y-2", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          tone={tone}
          className={cx("h-3", i === lines - 1 && lines > 1 ? "w-2/3" : "w-full")}
        />
      ))}
    </div>
  );
}

/** The white rounded card the storefront and admin use everywhere. */
export function SkeletonCard({
  className,
  style,
  children,
}: {
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      className={cx("rounded-2xl border border-gray-100 bg-white shadow-sm", className)}
      style={style}
    >
      {children}
    </div>
  );
}

/** The navy page banner of cart, checkout and the catalogue. */
export function PageBannerSkeleton({ withCount = false }: { withCount?: boolean }) {
  return (
    <div aria-hidden="true" className="bg-ibd-navy py-10">
      <div className="max-w-300 mx-auto px-6">
        <Skeleton tone="dark" className="mb-3 h-3 w-28" />
        <Skeleton tone="dark" className={cx("h-9 w-40", withCount && "mb-2")} />
        {withCount && <Skeleton tone="dark" className="h-3 w-16" />}
      </div>
    </div>
  );
}

/** One catalogue card, same shape as ProductGridCard. */
export function ProductCardSkeleton() {
  return (
    <SkeletonCard className="overflow-hidden shadow-none">
      <Skeleton className="aspect-4/3 w-full rounded-none" />
      <div className="space-y-2 p-4">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-2 h-8 w-full" />
      </div>
    </SkeletonCard>
  );
}

/** A grid of catalogue cards. `className` replaces the default 1/2/3 column layout, gap included. */
export function ProductGridSkeleton({
  count = 9,
  // Matches the catalogue page itself: two columns from the smallest phone, three on wide screens.
  className = "grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3",
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={cx("grid", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Rows of a data table (desktop admin lists). Draw it inside the table's own white card. */
export function AdminTableSkeleton({
  rows = 6,
  columns = 5,
  label = "Loading",
}: {
  rows?: number;
  columns?: number;
  label?: string;
}) {
  return (
    <SkeletonRegion label={label}>
      <div aria-hidden="true" className="divide-y divide-gray-100">
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="grid items-center gap-4 px-4 py-4"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }).map((__, c) => (
              <Skeleton key={c} className={cx("h-4", c === 0 ? "w-3/4" : "w-1/2")} />
            ))}
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}

/** Stacked cards (mobile admin lists, orders, promo codes, shipping methods, address book). */
export function AdminCardListSkeleton({
  rows = 4,
  label = "Loading",
  className,
}: {
  rows?: number;
  label?: string;
  className?: string;
}) {
  return (
    <SkeletonRegion label={label} className={cx("space-y-3", className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonCard key={i} className="p-5">
          <Skeleton className="mb-3 h-4 w-1/3" />
          <Skeleton className="mb-4 h-3 w-1/4" />
          <SkeletonText lines={2} />
        </SkeletonCard>
      ))}
    </SkeletonRegion>
  );
}

/** A row of KPI tiles. */
export function StatGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} className="h-24 shadow-none" />
      ))}
    </div>
  );
}

/** A form or detail screen: a title and a few stacked panels. */
export function DetailPageSkeleton({
  label = "Loading",
  panels = [140, 260, 200],
  className,
}: {
  label?: string;
  panels?: number[];
  className?: string;
}) {
  return (
    <SkeletonRegion label={label} className={cx("space-y-5", className)}>
      <Skeleton className="h-8 w-56" />
      {panels.map((height, i) => (
        <SkeletonCard key={i} className="p-5">
          <Skeleton className="mb-4 h-4 w-40" />
          <div className="space-y-3">
            {/* One field per ~52px of the panel's nominal height, so the card is as tall as the real one. */}
            {Array.from({ length: Math.max(1, Math.round((height - 56) / 52)) }).map((__, row) => (
              <Skeleton key={row} className="h-10 w-full" />
            ))}
          </div>
        </SkeletonCard>
      ))}
    </SkeletonRegion>
  );
}

/** A whole page on the cream background with the navy banner — the base of cart and checkout fallbacks. */
export function PageSkeleton({
  label = "Loading",
  withCount = false,
  children,
}: {
  label?: string;
  withCount?: boolean;
  children: ReactNode;
}) {
  return (
    <SkeletonRegion label={label} className="min-h-screen bg-ibd-cream">
      <PageBannerSkeleton withCount={withCount} />
      <div className="max-w-300 mx-auto px-6 py-10">{children}</div>
    </SkeletonRegion>
  );
}

/** The product catalogue: search bar, filter sidebar and the grid. Used by the page's Suspense fallback and loading.tsx. */
export function CataloguePageSkeleton() {
  return (
    <SkeletonRegion label="Loading products" className="min-h-screen bg-ibd-cream">
      <div className="max-w-300 mx-auto px-6 py-8">
        <div aria-hidden="true" className="mb-6 flex gap-3">
          <Skeleton className="h-11 flex-1 rounded-xl bg-white" />
          <Skeleton className="h-11 w-44 rounded-xl bg-white" />
        </div>
        <div className="flex gap-7">
          <div aria-hidden="true" className="hidden w-64 shrink-0 space-y-4 lg:block">
            {[120, 180, 100, 80].map((height, i) => (
              <SkeletonCard key={i} className="rounded-xl shadow-none" style={{ height }} />
            ))}
          </div>
          <div className="flex-1">
            <ProductGridSkeleton />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  );
}

/** A product page: gallery on the left, title, price and buy box on the right. */
export function ProductDetailSkeleton() {
  return (
    <SkeletonRegion label="Loading product" className="min-h-screen bg-ibd-cream">
      <div className="max-w-300 mx-auto grid gap-8 px-6 py-8 md:grid-cols-2">
        <div aria-hidden="true" className="space-y-3">
          <Skeleton className="aspect-square w-full rounded-2xl" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square w-full rounded-xl" />
            ))}
          </div>
        </div>
        <div aria-hidden="true" className="space-y-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-32" />
          <SkeletonText lines={4} />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      </div>
    </SkeletonRegion>
  );
}
