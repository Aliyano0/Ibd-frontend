import { revalidateTag, updateTag } from "next/cache";

/**
 * Storefront caching (frontend spec 047).
 *
 * **Why.** On the Hobby plan Vercel includes 4 hours of function CPU a month, and every uncached
 * page view also reached the backend and woke the Neon database. Public catalogue reads are now
 * cached in Vercel's Data Cache and tagged; a write clears the matching tag.
 *
 * **Freshness comes from the tags, not the timers.** Every write the admin screens make goes
 * through `apiClient` (or one of the two image uploads), and `invalidateAfterWrite` below clears
 * the matching tag there — so the long lifetimes are only a safety net for changes made outside
 * the site (a script, a manual database edit).
 *
 * The lifetimes matter for one more reason: a cached page refreshes as often as its
 * shortest-lived fetch. The category tree, store settings and shipping methods are read in the
 * root layout, so they sit on every page and must never be shorter than the product page's day.
 */

export const CACHE_TAGS = {
  /** Products, lists, variants, images, reviews, stock badges. */
  catalog: "catalog",
  /** The category tree and category pages. */
  categories: "categories",
  /** Active shipping methods (free-delivery amount in the banner, product page, cart). */
  shipping: "shipping",
  /** Feature switches and the gift-wrap fee. */
  storeSettings: "store-settings",
  /**
   * Stock figures, which orders move. Every `catalog` read carries it as well (`cachedFetch`), so an
   * order can refresh those pages without touching `catalog` (spec 055 §18).
   */
  stock: "stock",
} as const;

type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

/** Catalogue data and product pages: one day. Writes clear it long before that. */
export const CATALOG_SECONDS = 86_400;

/** Pages that mix in content without a tag (homepage, FAQ, shipping page): one hour. */
export const PAGE_SECONDS = 3_600;

/** `fetch` options for a cached public read. `revalidate: false` = until a write clears the tag. */
export function cachedFetch(tags: CacheTag[], revalidate: number | false = CATALOG_SECONDS) {
  const all = tags.includes(CACHE_TAGS.catalog) ? [...tags, CACHE_TAGS.stock] : tags;
  return { next: { revalidate, tags: all } };
}

// ── Invalidation ──────────────────────────────────────────────────────────

interface Rule {
  /** Matched against the backend path without its query string, e.g. `/admin/products/p1`. */
  test: RegExp;
  tags: CacheTag[];
  /**
   * `true`: the next request waits for fresh data (`updateTag`) — admin edits, so the admin sees
   * the change at once. `false`: stale-while-revalidate (`revalidateTag(…, 'max')`) — shopper
   * actions such as placing an order, where only the stock figure moves.
   */
  immediate: boolean;
}

const RULES: Rule[] = [
  {
    test: /^\/(admin\/)?categories(\/|$)/,
    tags: [CACHE_TAGS.categories, CACHE_TAGS.catalog],
    immediate: true,
  },
  // Brand names and visibility show in the filters, on product pages and in search (spec 049).
  { test: /^\/admin\/brands(\/|$)/, tags: [CACHE_TAGS.catalog], immediate: true },
  { test: /^\/shipping-methods(\/|$)/, tags: [CACHE_TAGS.shipping], immediate: true },
  { test: /^\/admin\/features(\/|$)/, tags: [CACHE_TAGS.storeSettings], immediate: true },
  {
    test: /^\/(admin\/)?(products|variants|variant-images)(\/|$)/,
    tags: [CACHE_TAGS.catalog],
    immediate: true,
  },
  { test: /^\/admin\/reviews(\/|$)/, tags: [CACHE_TAGS.catalog], immediate: true },
  // The order of a product's pictures: the first one is on every card.
  { test: /^\/images(\/|$)/, tags: [CACHE_TAGS.catalog], immediate: true },
  // Sales, campaigns and deals change the price shoppers see on cards and product pages; a kit changes the
  // cached kit list and kit pages (spec 054).
  {
    test: /^\/admin\/(sales|campaigns|quantity-deals|spend-deals|kits)(\/|$)/,
    tags: [CACHE_TAGS.catalog],
    immediate: true,
  },
  // Switching a deal type on or off changes the prices on cached pages too, not just the settings read.
  {
    test: /^\/admin\/features\/(timedSales|kits|quantityDeals|spendAndSave)(\/|$)/,
    tags: [CACHE_TAGS.catalog],
    immediate: true,
  },
  // Prices by region: the switch is part of the delivery methods' answer, which every page's banner reads (spec 060).
  {
    test: /^\/admin\/features\/regionalDelivery(\/|$)/,
    tags: [CACHE_TAGS.shipping],
    immediate: true,
  },
  // Orders move stock: placing one takes it, cancelling one (customer or admin) puts it back. They refresh
  // `stock`, never `catalog`: Next keeps one expiry time per tag, so a background refresh of `catalog` would
  // cancel an admin's immediate one, and the page cached before a price change would be served once more.
  { test: /^\/orders$/, tags: [CACHE_TAGS.stock], immediate: false },
  { test: /^\/orders\/[^/]+\/cancel$/, tags: [CACHE_TAGS.stock], immediate: false },
  {
    test: /^\/admin\/orders\/[^/]+\/(status|payment-status)$/,
    tags: [CACHE_TAGS.stock],
    immediate: false,
  },
  // A manual order (spec 054) takes stock the moment it is saved, so shoppers see the new figure.
  { test: /^\/admin\/orders$/, tags: [CACHE_TAGS.stock], immediate: false },
];

const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** The tags a successful write to `endpoint` must clear, and how. Exported for tests. */
export function tagsForWrite(
  endpoint: string,
  method: string,
): { immediate: CacheTag[]; background: CacheTag[] } {
  const result = { immediate: [] as CacheTag[], background: [] as CacheTag[] };
  if (READ_METHODS.has(method.toUpperCase())) return result;

  const path = endpoint.split("?")[0] ?? "";
  for (const rule of RULES) {
    if (!rule.test.test(path)) continue;
    const bucket = rule.immediate ? result.immediate : result.background;
    for (const tag of rule.tags) if (!bucket.includes(tag)) bucket.push(tag);
  }
  // A tag cleared immediately needs no background pass as well.
  result.background = result.background.filter((tag) => !result.immediate.includes(tag));
  return result;
}

/**
 * Clears the cache tags a successful write affects. Call it only after the backend said yes.
 *
 * `updateTag` works only inside a Server Action; anywhere else it throws, so it falls back to an
 * expire-now `revalidateTag`. Invalidation must never turn a successful write into a failure, so
 * any other error is logged and swallowed.
 */
export function invalidateAfterWrite(endpoint: string, method: string): void {
  const { immediate, background } = tagsForWrite(endpoint, method);

  for (const tag of immediate) {
    try {
      updateTag(tag);
    } catch {
      try {
        revalidateTag(tag, { expire: 0 });
      } catch (error) {
        console.error(`[cache] could not clear "${tag}" after ${method} ${endpoint}`, error);
      }
    }
  }

  for (const tag of background) {
    try {
      revalidateTag(tag, "max");
    } catch (error) {
      console.error(`[cache] could not refresh "${tag}" after ${method} ${endpoint}`, error);
    }
  }
}
