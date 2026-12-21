/**
 * Opens a product list the way the site does (spec 072 §4.2): `LIST_REWRITES` are applied to the address, and the
 * page it leads to is called with the parts of the internal address.
 */
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import {
  matchHas,
  prepareDestination,
} from "next/dist/shared/lib/router/utils/prepare-destination";
import * as brand from "@/app/lists/brand/[slug]/[page]/page";
import * as category from "@/app/lists/category/[slug]/[page]/page";
import * as filtered from "@/app/lists/filtered/page";
import * as shop from "@/app/lists/shop/[collection]/[page]/page";
import { LIST_REWRITES } from "@/lib/listRewrites";

/** The internal address behind a public one; `null` when none is. The matching is the Next.js server's */
export function internalAddress(address: string): string | null {
  const { pathname, searchParams } = new URL(address, "https://iqbalbookdepot.com");
  const query: Record<string, string | string[]> = {};
  for (const key of searchParams.keys()) {
    const values = searchParams.getAll(key);
    query[key] = values.length > 1 ? values : values[0]!;
  }
  for (const { source, has, destination } of LIST_REWRITES) {
    const path = getPathMatch(source, { strict: true, removeUnnamedParams: true })(pathname);
    const found = path && matchHas({ headers: {} } as never, query, has as never);
    if (!found) continue;
    const params = { ...path, ...found };
    return prepareDestination({ appendParamsToQuery: false, destination, params, query }).newUrl;
  }
  return null;
}

export async function listRoute(
  address: string,
): Promise<{ page: () => Promise<ReactElement>; metadata: () => Promise<Metadata> }> {
  const target = internalAddress(address);
  const [, , kind, name = "", page = ""] = target?.split("/") ?? [];
  switch (kind) {
    case "shop": {
      const props = { params: Promise.resolve({ collection: name, page }) };
      return { page: () => shop.default(props), metadata: () => shop.generateMetadata(props) };
    }
    case "category": {
      const props = { params: Promise.resolve({ slug: name, page }) };
      return {
        page: () => category.default(props),
        metadata: () => category.generateMetadata(props),
      };
    }
    case "brand": {
      const props = { params: Promise.resolve({ slug: name, page }) };
      return { page: () => brand.default(props), metadata: () => brand.generateMetadata(props) };
    }
    case "filtered":
      return { page: () => filtered.default(), metadata: async () => filtered.metadata };
    default:
      throw new Error(`${address} leads to no list (${target})`);
  }
}

export const listPage = async (address: string) => (await listRoute(address)).page();
export const listMetadata = async (address: string) => (await listRoute(address)).metadata();
