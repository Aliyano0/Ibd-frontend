import { CataloguePageSkeleton } from "@/components/ui/skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import ProductsPageClient from "./ProductsPageClient";
import { getCategoryTreeView } from "@/app/actions/products";
import {
  COLLECTION_INFO,
  categoryPath,
  displayCategoryName,
  isCollection,
} from "@/lib/collections";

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
      openGraph: {
        title: `${info.label} — Iqbal Book Depot`,
        description: info.description,
        url: `https://iqbalbookdepot.com${path}`,
      },
    };
  }

  // proxy.ts lower-cases `?category=` for canonical URLs ("Office Supplies" → "office supplies"),
  // so the display name is looked up from the real category list (cached until an admin edits it).
  let categoryName = "";
  if (params.category) {
    const tree = await getCategoryTreeView().catch(() => null);
    categoryName = displayCategoryName(params.category, tree?.data?.categories ?? []);
  }

  // Build canonical URL - normalize category names to lowercase to prevent duplicates
  let canonicalPath = "/products";
  if (params.category) {
    canonicalPath = categoryPath(params.category);
  }

  // Category-specific metadata
  const categoryTitle = params.category
    ? `${categoryName} — Stationery Products`
    : "Shop All Products — Premium Stationery & Office Supplies";

  const categoryDescription = params.category
    ? `Browse our ${categoryName} collection. Quality stationery and office supplies in Pakistan.`
    : "Browse our full collection of handmade notebooks, premium pens, office supplies, art materials, and school essentials. Quality stationery products for students, professionals, and businesses in Pakistan. Delivering across Karachi, nationwide delivery coming soon.";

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

      ...(params.category ? [categoryName, `${categoryName} Pakistan`] : []),
    ],
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: params.category
        ? `${categoryName} — Iqbal Book Depot`
        : "Shop All Products — Iqbal Book Depot",
      description: categoryDescription,
      url: `https://iqbalbookdepot.com${canonicalPath}`,
    },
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
      <Suspense fallback={<CataloguePageSkeleton />}>
        <ProductsPageClient initialCategories={initialCategories} />
      </Suspense>
    </>
  );
}
