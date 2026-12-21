import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Collection } from "@/lib/collections";
import { readPageParam } from "@/lib/productsUrl";

/** The list a cached page shows (spec 072 §4.2). Searches and filters are read in the browser only */
export interface ListAddress {
  page: number;
  collection: Collection | null;
  /** Ids: the category the page is about */
  categories: string[];
  /** Slugs: the brand the page is about */
  brands: string[];
}

export const listAddress = (
  address: Partial<ListAddress> & Pick<ListAddress, "page">,
): ListAddress => ({ collection: null, categories: [], brands: [], ...address });

/** The page number in an internal address. `LIST_REWRITES` only sends whole numbers from 1 up */
export function readPageSegment(value: string): number {
  const page = readPageParam(value);
  if (String(page) !== value) notFound();
  return page;
}

/** The query string of a page of a category or brand: none on page 1 */
export const pagedQuery = (page: number): string => (page > 1 ? `page=${page}` : "");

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
