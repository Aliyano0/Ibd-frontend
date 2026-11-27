"use server";

import { getProducts } from "@/app/actions/products";
import { getBrandOptions, type BrandOptionFilters } from "@/app/actions/brands";
import type { ProductFilters } from "@/types/api";

/**
 * The shop page's two reads in one Server Action: the products and the brand filter choices that go with them.
 * One action is one Vercel function call per filter change (spec 047); both reads are cached with the catalogue.
 */
export async function getCatalogue(filters: ProductFilters, brandFilters: BrandOptionFilters) {
  const [products, brands] = await Promise.all([
    getProducts(filters),
    getBrandOptions(brandFilters),
  ]);
  return { products, brands };
}
