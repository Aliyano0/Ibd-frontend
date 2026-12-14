/**
 * Homepage "View all" collections (spec 043): `/products?collection=featured` etc.
 * Labels and descriptions live here so the page title (server) and the page heading (client hook)
 * can never disagree.
 */
export type Collection = "featured" | "new-arrivals" | "locally-made";

export const COLLECTION_INFO: Record<Collection, { label: string; description: string }> = {
  featured: {
    label: "Featured Products",
    description:
      "Our hand-picked stationery and office supplies — the products customers in Karachi ask for most.",
  },
  "new-arrivals": {
    label: "New Arrivals",
    description: "The newest stationery, notebooks, pens and office supplies at Iqbal Book Depot.",
  },
  "locally-made": {
    label: "Locally Made",
    description:
      "Stationery and registers made locally in Pakistan, available at Iqbal Book Depot.",
  },
};

/** A category's page (spec 065 D1). The slug never changes, so renaming a category keeps its address */
export const categoryPath = (category: { slug: string }): string => `/category/${category.slug}`;

/** A brand's or publisher's page (spec 065 phase 7) */
export const brandPath = (slug: string): string => `/brand/${slug}`;

/** The category or brand a page is about, from its address: both are part of the filters there */
export function readPlace(pathname: string | null): { category?: string; brand?: string } {
  const match = /^\/(category|brand)\/([^/]+)\/?$/.exec(pathname ?? "");
  return match ? { [match[1]!]: match[2]! } : {};
}

export function isCollection(value: string | null | undefined): value is Collection {
  return !!value && Object.prototype.hasOwnProperty.call(COLLECTION_INFO, value);
}

interface TreeNode {
  id: string;
  name: string;
  slug: string;
  children?: TreeNode[];
}

/** The category a `?category=` value names (by name or slug, in any case), at any depth */
export function findCategory<T extends TreeNode>(raw: string, categories: T[]): T | null {
  const needle = raw.trim().toLowerCase();
  return (
    categoryChain(
      categories,
      (entry) => entry.name.toLowerCase() === needle || entry.slug.toLowerCase() === needle,
    ).at(-1) ?? null
  );
}

/** The path to the first category that matches, top level first; empty when none does */
export function categoryChain<T extends TreeNode>(tree: T[], matches: (entry: T) => boolean): T[] {
  for (const entry of tree) {
    if (matches(entry)) return [entry];
    const below = categoryChain((entry.children ?? []) as T[], matches);
    if (below.length) return [entry, ...below];
  }
  return [];
}

/**
 * The most exact of a product's categories, with its parents ("Office Supplies" › "Staplers & Punches"). The API lists
 * them in no set order, so equals are settled by slug.
 */
export function mainCategoryChain<T extends TreeNode>(slugs: string[], tree: T[]): T[] {
  return [...slugs]
    .sort()
    .map((slug) => categoryChain(tree, (entry) => entry.slug === slug))
    .reduce<T[]>((deepest, chain) => (chain.length > deepest.length ? chain : deepest), []);
}

interface CountedCategory {
  isActive?: boolean;
  _count?: { productCategories?: number };
  children?: CountedCategory[];
}

/**
 * How many products a category's page shows, at least. A parent's page also shows its subcategories' products, and one
 * product can be in both, so a parent counts as its own products or its largest subcategory, whichever is more.
 * `undefined` when the API sent no counts.
 */
export function categorySize(category: CountedCategory): number | undefined {
  if (category.isActive === false) return 0;
  const sizes = [
    category._count?.productCategories,
    ...(category.children ?? []).map((child) => categorySize(child)),
  ].filter((size): size is number => size !== undefined);
  return sizes.length ? Math.max(...sizes) : undefined;
}

/** Whether menus offer it. Unknown counts as yes: a missing count must not empty the menu */
export const hasProducts = (category: CountedCategory): boolean => categorySize(category) !== 0;
