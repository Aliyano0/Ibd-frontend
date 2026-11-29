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

/**
 * Canonical category URL. Google is given lower-case URLs (sitemap, canonical, `proxy.ts` redirect),
 * so every internal link is built here and never needs the 301 hop. Always use this, never hand-build
 * `/products?category=` links.
 */
export function categoryPath(name: string): string {
  return `/products?category=${encodeURIComponent(name.trim().toLowerCase())}`;
}

export function isCollection(value: string | null | undefined): value is Collection {
  return !!value && Object.prototype.hasOwnProperty.call(COLLECTION_INFO, value);
}

/**
 * Display name for a `?category=` value. `proxy.ts` lower-cases the parameter for canonical URLs,
 * so "Office Supplies" arrives as "office supplies"; the real name is looked up from the category
 * list, and falls back to Title Case when the category is unknown.
 */
export function displayCategoryName(
  raw: string,
  categories: ReadonlyArray<{
    name: string;
    slug: string;
    children?: ReadonlyArray<{ name: string; slug: string }>;
  }>,
): string {
  const needle = raw.trim().toLowerCase();
  for (const c of categories) {
    if (c.name.toLowerCase() === needle || c.slug.toLowerCase() === needle) return c.name;
    for (const k of c.children ?? []) {
      if (k.name.toLowerCase() === needle || k.slug.toLowerCase() === needle) return k.name;
    }
  }
  return raw
    .trim()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}
