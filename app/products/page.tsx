import { CataloguePageSkeleton } from "@/components/ui/skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import ProductsPageClient from "./ProductsPageClient";
import { getCategoryTreeView } from "@/app/actions/products";
import { getBrandOptions } from "@/app/actions/brands";
import { categoryBrandSentence } from "@/lib/brands";
import { readPageParam } from "@/lib/productsUrl";
import {
  COLLECTION_INFO,
  categoryPath,
  displayCategoryName,
  findCategory,
  isCollection,
} from "@/lib/collections";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

/** A parameter that appears more than once arrives as a list */
type Param = string | string[] | undefined;
type Props = {
  searchParams: Promise<{ category?: Param; search?: Param; collection?: Param; page?: Param }>;
};

const firstOf = (value: Param) => (Array.isArray(value) ? value[0] : value);

/** A category page is the one with exactly one category */
const onlyCategory = (value: Param) => {
  const categories = [value ?? []].flat().filter(Boolean);
  return categories.length === 1 ? categories[0] : undefined;
};

/** The sentence naming the category's brands (spec 049 §7), or `null`. Both reads are cached with the catalogue */
async function categoryIntro(name: string | undefined) {
  if (!name) return null;
  const tree = await getCategoryTreeView().catch(() => null);
  const category = findCategory(name, tree?.data?.categories ?? []);
  if (!category) return null;
  const options = await getBrandOptions({ categoryId: category.id }).catch(() => null);
  const text = categoryBrandSentence(category.name, options?.data?.brands ?? []);
  return text ? { categoryId: category.id, text } : null;
}

/** Page 2 and on have their own address and title (spec 065 D2); page 1 is the plain address */
function onPage(page: number) {
  if (page <= 1) return { path: (path: string) => path, title: (title: string) => title };
  return {
    path: (path: string) => `${path}${path.includes("?") ? "&" : "?"}page=${page}`,
    title: (title: string) => `${title} – Page ${page}`,
  };
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const raw = await searchParams;
  // A category page is one category. With several ticked the page is All Products (spec 049 §5).
  // `brand` never changes the canonical address (§7).
  const params = {
    category: onlyCategory(raw.category),
    collection: firstOf(raw.collection),
  };
  const paged = onPage(readPageParam(firstOf(raw.page)));

  // Collection views (Featured / New arrivals / Locally made) get their own title and description.
  if (isCollection(params.collection)) {
    const info = COLLECTION_INFO[params.collection];
    const path = paged.path(`/products?collection=${params.collection}`);
    return {
      title: paged.title(info.label),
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
  canonicalPath = paged.path(canonicalPath);

  // Category-specific metadata
  const categoryTitle = params.category
    ? `${categoryName} — Stationery Products`
    : "Shop All Products — Premium Stationery & Office Supplies";

  const intro = await categoryIntro(params.category);
  const categoryDescription = params.category
    ? `Browse our ${categoryName} collection. ${intro ? `${intro.text} ` : ""}Quality stationery and office supplies in Pakistan.`
    : "Browse our full collection of handmade notebooks, premium pens, office supplies, art materials, and school essentials. Quality stationery products for students, professionals, and businesses in Pakistan. Delivering all over Pakistan.";

  return {
    title: paged.title(categoryTitle),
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

export default async function ProductsPage({ searchParams }: Props) {
  const intro = await categoryIntro(onlyCategory((await searchParams).category));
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
        <ProductsPageClient initialCategories={initialCategories} categoryIntro={intro} />
      </Suspense>
    </>
  );
}
