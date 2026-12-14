import type { Metadata } from "next";
import { readUrlCategories } from "@/lib/catalogue";
import { categoryChain, isCollection, type Collection } from "@/lib/collections";
import { readBrandParam, readPageParam } from "@/lib/productsUrl";
import type { Category } from "@/types/api";

/** A parameter that appears more than once arrives as a list */
export type Param = string | string[] | undefined;

const firstOf = (value: Param) => (Array.isArray(value) ? value[0] : value);

/** What an address of the shop asks for, read on the server exactly as the browser reads it */
export interface ListAddress {
  page: number;
  search: string;
  categories: string[];
  brands: string[];
  collection: Collection | null;
  /** The one category ticked, when it is the only filter */
  category: Category | null;
  /** A search, brand filter, several categories or an unknown one: not a page for search engines (spec 065 D7) */
  filtered: boolean;
}

const flatten = (tree: Category[]): Category[] =>
  tree.filter((entry) => entry.isActive).flatMap((entry) => [entry, ...flattenAll(entry)]);
const flattenAll = (entry: Category): Category[] =>
  (entry.children ?? []).flatMap((child) => [child, ...flattenAll(child)]);

export function readListAddress(
  params: Record<string, Param>,
  tree: Category[],
  /** The category or brand the page itself is about */
  place: { category?: string; brand?: string } = {},
): ListAddress {
  const named = place.category ? [place.category] : [params.category ?? []].flat();
  const { ids, unknownCategory } = readUrlCategories(named, flatten(tree));
  const brandFilter = !place.brand && !!firstOf(params.brand);
  const search = firstOf(params.search) ?? "";
  const collectionParam = firstOf(params.collection);
  const collection = isCollection(collectionParam) ? collectionParam : null;
  const filtered =
    brandFilter ||
    !!search ||
    !!unknownCategory ||
    // Named but not readable (the category list could not be loaded)
    (named.some((name) => name?.trim()) && !ids.length) ||
    ids.length > 1 ||
    (!!collection && ids.length > 0);
  return {
    page: readPageParam(firstOf(params.page)),
    search,
    categories: ids,
    brands: readBrandParam(place.brand ?? firstOf(params.brand) ?? null).slugs,
    collection,
    category:
      ids.length === 1 && !filtered
        ? (categoryChain(tree, (entry) => entry.id === ids[0]).at(-1) ?? null)
        : null,
    filtered,
  };
}

/** Page 2 and on have their own address and title (spec 065 D2); page 1 is the plain address */
export function onPage(page: number) {
  if (page <= 1) return { path: (path: string) => path, title: (title: string) => title };
  return {
    path: (path: string) => `${path}${path.includes("?") ? "&" : "?"}page=${page}`,
    title: (title: string) => `${title} – Page ${page}`,
  };
}

/** Kept out of search results; its links are still followed */
export const PAGE_HIDDEN: Pick<Metadata, "robots"> = { robots: { index: false, follow: true } };
