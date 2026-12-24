/**
 * The addresses offered to search engines (spec 065 §4.4). Served at `/sitemap.xml` by `app/api/sitemap/route.ts`.
 */
import { getProducts, getCategoryTreeView } from "@/app/actions/products";
import { getCampaignSlugs } from "@/app/actions/campaigns";
import { getKits } from "@/app/actions/kits";
import { getBrandOptions } from "@/app/actions/brands";
import { kitPath } from "@/lib/kitDisplay";
import { SITE_URL, campaignPath } from "@/lib/campaigns";
import { features } from "@/lib/features";
import { brandPath, categoryPath } from "@/lib/collections";
import type { Category, Product } from "@/types/api";

export interface SitemapEntry {
  path: string;
  /** Only a real change date: Google ignores dates it finds unreliable, so "now" is never written */
  lastModified?: string;
  image?: string;
}

/** A category or brand with fewer products is thin for a search engine (D6). Its products are listed all the same */
export const MIN_LISTED_PRODUCTS = 3;

/** A smaller category is offered too, once its description in the admin has this many words (spec 069 P1) */
export const MIN_DESCRIPTION_WORDS = 40;

/** Whether search engines may list a category. The category's page and the sitemap both ask here, so they agree */
export function isCategoryListed(productCount: number, description?: string | null): boolean {
  if (productCount >= MIN_LISTED_PRODUCTS) return true;
  const words = description?.split(/\s+/).filter(Boolean).length ?? 0;
  return productCount > 0 && words >= MIN_DESCRIPTION_WORDS;
}

/** The newest change among some products */
const newestChange = (products: Product[]): string | undefined =>
  products
    .map((product) => product.updatedAt)
    .filter(Boolean)
    .sort()
    .at(-1);

const activeSlugs = (category: Category): string[] => [
  category.slug,
  ...(category.children ?? []).filter((child) => child.isActive).flatMap(activeSlugs),
];

/**
 * Categories worth listing (`isCategoryListed`). A category's page also shows its subcategories' products, so they count too, each
 * product once. The tree's own numbers cannot say which products are in both.
 */
export function categoryEntries(tree: Category[], products: Product[]): SitemapEntry[] {
  return tree
    .filter((category) => category.isActive)
    .flatMap((category) => {
      const slugs = new Set(activeSlugs(category));
      const shown = products.filter((product) =>
        product.categories?.some((entry) => slugs.has(entry.category.slug)),
      );
      return [
        ...(isCategoryListed(shown.length, category.description)
          ? [{ path: categoryPath(category), lastModified: newestChange(shown) }]
          : []),
        ...categoryEntries(category.children ?? [], products),
      ];
    });
}

/**
 * Every address, or an error when the products or categories cannot be read. The route then keeps serving the last
 * good list: one without products would tell search engines they are gone.
 */
export async function sitemapEntries(): Promise<SitemapEntry[]> {
  const [productList, categoryTree, campaignList, kitList, brandList] = await Promise.all([
    getProducts({ limit: 5000 }),
    getCategoryTreeView(),
    getCampaignSlugs(),
    getKits(),
    getBrandOptions(),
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
    ...categoryEntries(categoryTree.data.categories, products),
    ...(brandList.data?.brands ?? [])
      .filter((brand) => brand.count >= MIN_LISTED_PRODUCTS)
      .map((brand) => ({
        path: brandPath(brand.slug),
        lastModified: newestChange(
          products.filter((product) => product.brand?.slug === brand.slug),
        ),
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
    "/contact",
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
