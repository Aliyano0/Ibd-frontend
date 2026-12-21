import type { Metadata } from "next";
import ProductsPageClient from "@/app/products/ProductsPageClient";
import { getCategoryTreeView } from "@/app/actions/products";
import { ALL_PRODUCTS } from "@/lib/catalogue";
import { PAGE_HIDDEN } from "@/lib/listAddress";

/**
 * Every search and filter address (`/products?search=pen`, `/category/pens?brand=dollar`): one cached page without
 * products, whose list the browser loads. There are endless such addresses and search engines are told to leave them out
 * (spec 065 D7), so none is worth rendering on the server (spec 072 §4.2). Reached through `LIST_REWRITES` only.
 */
export const revalidate = 86400;

export const metadata: Metadata = { ...ALL_PRODUCTS, ...PAGE_HIDDEN };

export default async function FilteredListPage() {
  // Without the categories the browser asks for them itself
  const tree = (await getCategoryTreeView()).data?.categories;
  return <ProductsPageClient initialCategories={tree} />;
}
