import { CataloguePageSkeleton } from "@/components/ui/skeleton";
import { Suspense } from "react";
import type { Metadata } from "next";
import ProductsPageClient from "./ProductsPageClient";
import ItemListSchema from "@/components/structured-data/ItemListSchema";
import { getCategoryTreeView } from "@/app/actions/products";
import { PAGE_HIDDEN, onPage, readListAddress, type Param } from "@/lib/listAddress";
import { loadCatalogue, pastTheEnd } from "@/lib/loadCatalogue";
import { COLLECTION_INFO, categoryPath } from "@/lib/collections";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

type Props = {
  searchParams: Promise<Record<string, Param>>;
};

const ALL_PRODUCTS = {
  title: "Shop All Products — Premium Stationery & Office Supplies",
  description:
    "Browse our full collection of handmade notebooks, premium pens, office supplies, art materials, and school essentials. Quality stationery products for students, professionals, and businesses in Pakistan. Delivering all over Pakistan.",
};

const loadTree = async () => (await getCategoryTreeView().catch(() => null))?.data?.categories;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const address = readListAddress(await searchParams, (await loadTree()) ?? []);
  const paged = onPage(address.page);

  // Collection views (Featured / New arrivals / Locally made) get their own title and description.
  const info = address.collection ? COLLECTION_INFO[address.collection] : null;
  const title = paged.title(info?.label ?? ALL_PRODUCTS.title);
  const description = info?.description ?? ALL_PRODUCTS.description;

  // Searches, brand filters, several categories and unknown ones are endless near-copies (spec 065 D7)
  if (address.filtered || (await pastTheEnd(address)))
    return { title, description, ...PAGE_HIDDEN };

  // One category on this address is a category's own page (an old link, or a tick that was shared)
  const path = paged.path(
    address.category
      ? categoryPath(address.category)
      : address.collection
        ? `/products?collection=${address.collection}`
        : "/products",
  );
  return {
    title: address.category ? paged.title(address.category.name) : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${info?.label ?? "Shop All Products"} — Iqbal Book Depot`,
      description,
      url: `https://iqbalbookdepot.com${path}`,
    },
  };
}

export default async function ProductsPage({ searchParams }: Props) {
  const params = await searchParams;
  // Spec 047: the category tree comes from Vercel's cache (cleared by admin edits) and is handed to the
  // client, which used to fetch it from the browser on every visit — one more function call each time.
  const tree = await loadTree();
  // Without the tree a category in the address cannot be read, so the browser loads the list itself
  const catalogue = tree && (await loadCatalogue(readListAddress(params, tree)));

  return (
    <>
      {catalogue?.products.data && <ItemListSchema products={catalogue.products.data.products} />}
      {/*
        useSearchParams() inside ProductsPageClient requires a Suspense boundary.
        Without it Next.js throws during SSR / static generation.
      */}
      <Suspense fallback={<CataloguePageSkeleton />}>
        <ProductsPageClient initialCategories={tree} initialCatalogue={catalogue} />
      </Suspense>
    </>
  );
}
