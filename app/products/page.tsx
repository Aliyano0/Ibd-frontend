import { Suspense } from "react";
import type { Metadata } from "next";
import ProductsPageClient from "./ProductsPageClient";
import { getCategoryTreeView } from "@/app/actions/products";
import { COLLECTION_INFO, categoryPath, displayCategoryName, isCollection } from "@/lib/collections";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

type Props = {
  searchParams: Promise<{ category?: string; search?: string; collection?: string }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;

  // Collection views (Featured / New arrivals / Locally made) get their own title and description.
  if (isCollection(params.collection)) {
    const info = COLLECTION_INFO[params.collection];
    const path = `/products?collection=${params.collection}`;
    return {
      title: info.label,
      description: info.description,
      alternates: { canonical: path },
      openGraph: { title: `${info.label} — Iqbal Book Depot`, description: info.description, url: `https://iqbalbookdepot.com${path}` },
    };
  }

  // proxy.ts lower-cases `?category=` for canonical URLs ("Office Supplies" → "office supplies"),
  // so the display name is looked up from the real category list (cached until an admin edits it).
  let categoryName = '';
  if (params.category) {
    const tree = await getCategoryTreeView().catch(() => null);
    categoryName = displayCategoryName(params.category, tree?.data?.categories ?? []);
  }

  // Build canonical URL - normalize category names to lowercase to prevent duplicates
  let canonicalPath = '/products';
  if (params.category) {
    canonicalPath = categoryPath(params.category);
  }

  // Category-specific metadata
  const categoryTitle = params.category
    ? `${categoryName} — Stationery Products`
    : 'Shop All Products — Premium Stationery & Office Supplies';

  const categoryDescription = params.category
    ? `Browse our ${categoryName} collection. Quality stationery and office supplies in Pakistan.`
    : 'Browse our full collection of handmade notebooks, premium pens, office supplies, art materials, and school essentials. Quality stationery products for students, professionals, and businesses in Pakistan. Delivering across Karachi, nationwide delivery coming soon.';

  return {
    title: categoryTitle,
    description: categoryDescription,
    keywords: [
      "stationery products",
      "office supplies Pakistan",
      "notebooks",
      "pens",
      "art supplies",
      "school supplies",
      "student essentials",
      "business stationery",
      "Stationery Karachi",
      "Stationary Karachi",
      "Stationery Landhi",
      "Stationary Landhi",
      "Books Karachi",
      "A4 Paper Karachi",
      "BLC A4 Paper Karachi",
      "Pencil",
    
      ...(params.category ? [categoryName, `${categoryName} Pakistan`] : [])
    ],
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: params.category
        ? `${categoryName} — Iqbal Book Depot`
        : "Shop All Products — Iqbal Book Depot",
      description: categoryDescription,
      url: `https://iqbalbookdepot.com${canonicalPath}`
    }
  };
}

export default async function ProductsPage() {
  // Spec 047: the category tree comes from Vercel's cache (cleared by admin edits) and is handed to the
  // client, which used to fetch it from the browser on every visit — one more function call each time.
  const tree = await getCategoryTreeView().catch(() => null);
  const initialCategories = tree?.success && tree.data ? tree.data.categories : undefined;

  return (
    <>
      {/*
        useSearchParams() inside ProductsPageClient requires a Suspense boundary.
        Without it Next.js throws during SSR / static generation.
      */}
      <Suspense fallback={<ProductsLoadingSkeleton />}>
        <ProductsPageClient initialCategories={initialCategories} />
      </Suspense>
    </>
  );
}

function ProductsLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-ibd-cream">
      {/* Header banner skeleton
      <div className="bg-ibd-navy py-10">
        <div className="max-w-300 mx-auto px-6">
          <div className="h-3 w-32 bg-white/20 rounded mb-3 animate-pulse" />
          <div className="h-9 w-48 bg-white/20 rounded mb-2 animate-pulse" />
          <div className="h-3 w-20 bg-white/20 rounded animate-pulse" />
        </div>
      </div> */}

      <div className="max-w-300 mx-auto px-6 py-8">
        {/* Search bar skeleton */}
        <div className="flex gap-3 mb-6">
          <div className="flex-1 h-11 bg-white rounded-xl animate-pulse" />
          <div className="w-44 h-11 bg-white rounded-xl animate-pulse" />
        </div>

        <div className="flex gap-7">
          {/* Sidebar skeleton */}
          <div className="hidden lg:block w-64 shrink-0 space-y-4">
            {[120, 180, 100, 80].map((h, i) => (
              <div key={i} className="bg-white rounded-xl animate-pulse" style={{ height: h }} />
            ))}
          </div>

          {/* Grid skeleton */}
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden animate-pulse">
                <div className="aspect-4/3 bg-gray-100" />
                <div className="p-4 space-y-2">
                  <div className="h-3 w-16 bg-gray-100 rounded" />
                  <div className="h-4 w-3/4 bg-gray-100 rounded" />
                  <div className="h-3 w-24 bg-gray-100 rounded" />
                  <div className="h-8 w-full bg-gray-100 rounded mt-2" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}