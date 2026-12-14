import { getBrandOptions } from "@/app/actions/brands";
import { getCategoryTreeView } from "@/app/actions/products";
import { categoryChain } from "@/lib/collections";
import type { BrandOption, Category } from "@/types/api";

/**
 * The category a `/category/<slug>` address names, with its parents; empty when there is none. A failed read throws:
 * an outage must answer as an error, never as "no such category" (spec 065 §4.1). Both reads are cached.
 */
export async function loadCategoryPlace(
  slug: string,
): Promise<{ tree: Category[]; chain: Category[] }> {
  const answer = await getCategoryTreeView();
  if (!answer.success || !answer.data) {
    throw new Error(`Categories could not be loaded (${answer.error?.code ?? "unknown error"})`);
  }
  const tree = answer.data.categories;
  const chain = categoryChain(tree, (entry) => entry.slug === slug);
  return { tree, chain: chain.every((entry) => entry.isActive) ? chain : [] };
}

/** The brand or publisher a `/brand/<slug>` address names. Only those with products are known */
export async function loadBrandPlace(slug: string): Promise<BrandOption | null> {
  const answer = await getBrandOptions();
  if (!answer.success || !answer.data) {
    throw new Error(`Brands could not be loaded (${answer.error?.code ?? "unknown error"})`);
  }
  return answer.data.brands.find((brand) => brand.slug === slug && brand.count > 0) ?? null;
}
