import type { Metadata } from "next";
import ProductsPageClient from "@/app/products/ProductsPageClient";
import ItemListSchema from "@/components/structured-data/ItemListSchema";
import { getCategoryTreeView } from "@/app/actions/products";
import { ALL_PRODUCTS } from "@/lib/catalogue";
import { COLLECTION_INFO, isCollection } from "@/lib/collections";
import { PAGE_HIDDEN, listAddress, onPage, readPageSegment } from "@/lib/listAddress";
import { loadCatalogue, pastTheEnd } from "@/lib/loadCatalogue";

/**
 * The shop, `/products`, and its "View all" collections. Reached through `LIST_REWRITES` only. Rendered on its first
 * visit, then served from the cache for up to a day; every catalogue write clears it (spec 072 §4.2).
 */
export const revalidate = 86400;

/** No pages at build time, so a sleeping API cannot fail a deploy */
export async function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ collection: string; page: string }>;
}

const readParams = async ({ params }: Props) => {
  const { collection, page } = await params;
  return listAddress({
    page: readPageSegment(page),
    collection: isCollection(collection) ? collection : null,
  });
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const address = await readParams(props);
  const paged = onPage(address.page);

  // Collection views (Featured / New arrivals / Locally made) get their own title and description.
  const info = address.collection ? COLLECTION_INFO[address.collection] : null;
  const title = paged.title(info?.label ?? ALL_PRODUCTS.title);
  const description = info?.description ?? ALL_PRODUCTS.description;
  if (await pastTheEnd(address)) return { title, description, ...PAGE_HIDDEN };

  const path = paged.path(
    address.collection ? `/products?collection=${address.collection}` : "/products",
  );
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${info?.label ?? "Shop All Products"} — Iqbal Book Depot`,
      description,
      url: `https://iqbalbookdepot.com${path}`,
    },
  };
}

export default async function ShopPage(props: Props) {
  const address = await readParams(props);
  const [tree, catalogue] = await Promise.all([getCategoryTreeView(), loadCatalogue(address)]);
  // Never an empty shop: this page is kept for a day, while after an error the last good one stays
  if (!tree.data || !catalogue) throw new Error("The products could not be loaded");

  const query = new URLSearchParams();
  if (address.collection) query.set("collection", address.collection);
  if (address.page > 1) query.set("page", String(address.page));

  return (
    <>
      <ItemListSchema products={catalogue.products.data?.products ?? []} />
      <ProductsPageClient
        served={{ pathname: "/products", query: query.toString() }}
        initialCategories={tree.data.categories}
        initialCatalogue={catalogue}
      />
    </>
  );
}
