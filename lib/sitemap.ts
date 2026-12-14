/**
 * The addresses offered to search engines (spec 065 §4.4). Served at `/sitemap.xml` by `app/api/sitemap/route.ts`.
 */
import { getProducts, getCategoryTreeView } from "@/app/actions/products";
import { getCampaignSlugs } from "@/app/actions/campaigns";
import { getKits } from "@/app/actions/kits";
import { kitPath } from "@/lib/kitDisplay";
import { SITE_URL, campaignPath } from "@/lib/campaigns";
import { features } from "@/lib/features";
import { categoryPath } from "@/lib/collections";
import type { Product } from "@/types/api";

export interface SitemapEntry {
  path: string;
  /** Only a real change date: Google ignores dates it finds unreliable, so "now" is never written */
  lastModified?: string;
  image?: string;
}

/** A category with fewer products is thin for a search engine (D6). Its products are listed all the same */
export const MIN_CATEGORY_PRODUCTS = 3;

interface TreeCategory {
  name: string;
  slug: string;
  isActive: boolean;
  _count?: { productCategories?: number };
  children?: TreeCategory[];
}

/**
 * Categories with enough products. A parent's page also shows its subcategories' products, and one product can be in
 * both, so a parent counts as its own products or its largest subcategory, whichever is more.
 */
export function listedCategories(tree: TreeCategory[]): TreeCategory[] {
  const listed: TreeCategory[] = [];
  const visit = (category: TreeCategory): number => {
    if (!category.isActive) return 0;
    const children = (category.children ?? []).map((child) => visit(child));
    const size = Math.max(category._count?.productCategories ?? 0, ...children);
    if (size >= MIN_CATEGORY_PRODUCTS) listed.push(category);
    return size;
  };
  tree.forEach((category) => visit(category));
  return listed;
}

/** The newest change among a category's products */
function newestChange(products: Product[], slug: string): string | undefined {
  return products
    .filter((product) => product.categories?.some((entry) => entry.category.slug === slug))
    .map((product) => product.updatedAt)
    .filter(Boolean)
    .sort()
    .at(-1);
}

/**
 * Every address, or an error when the products or categories cannot be read. The route then keeps serving the last
 * good list: one without products would tell search engines they are gone.
 */
export async function sitemapEntries(): Promise<SitemapEntry[]> {
  const [productList, categoryTree, campaignList, kitList] = await Promise.all([
    getProducts({ limit: 5000 }),
    getCategoryTreeView(),
    getCampaignSlugs(),
    getKits(),
  ]);
  if (!productList.success || !productList.data) {
    throw new Error(`Sitemap: products could not be loaded (${productList.error?.code})`);
  }
  if (!categoryTree.success || !categoryTree.data) {
    throw new Error(`Sitemap: categories could not be loaded (${categoryTree.error?.code})`);
  }

  const products = productList.data.products.filter((product) => product.isActive);
  // An ended campaign stays reachable but is not offered (spec 054)
  const campaigns = (campaignList.data?.campaigns ?? []).filter((entry) => entry.status === "live");
  // The API lists nothing while the Kits switch is off; with no live kit `/kits` is left out too
  const kits = kitList.data?.kits ?? [];

  return [
    ...staticEntries(),
    ...products.map((product) => ({
      path: `/product/${product.slug}`,
      lastModified: product.updatedAt,
      image: product.images?.[0]?.url,
    })),
    ...listedCategories(categoryTree.data.categories as TreeCategory[]).map((category) => ({
      path: categoryPath(category.name),
      lastModified: newestChange(products, category.slug),
    })),
    ...campaigns.map((entry) => ({ path: campaignPath(entry.slug) })),
    ...(kits.length ? [{ path: "/kits" }] : []),
    ...kits.map((kit) => ({ path: kitPath(kit.slug), image: kit.images[0] })),
  ];
}

/** Pages that need no data */
export function staticEntries(): SitemapEntry[] {
  return [
    "",
    "/products",
    "/about",
    "/shipping-and-returns",
    "/faq",
    // The quote form only exists once the owner enables it (spec 043); a 404 must not be listed
    ...(features.quoteForm ? ["/bulk-order"] : []),
    "/terms-and-conditions",
    "/privacy-policy",
  ].map((path) => ({ path }));
}

const escapeXml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export function sitemapXml(entries: SitemapEntry[]): string {
  const urls = entries.map(({ path, lastModified, image }) =>
    [
      "<url>",
      `<loc>${escapeXml(`${SITE_URL}${path}`)}</loc>`,
      ...(lastModified ? [`<lastmod>${new Date(lastModified).toISOString()}</lastmod>`] : []),
      ...(image ? [`<image:image><image:loc>${escapeXml(image)}</image:loc></image:image>`] : []),
      "</url>",
    ].join("\n"),
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}
