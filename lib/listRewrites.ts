/**
 * Where a product list's address is answered from (spec 072 §4.2). A page that reads the query string is rendered on
 * every visit, so `/products`, `/category/<slug>` and `/brand/<slug>` do not read it: the few query strings that make a
 * page of their own (a page number, a collection) become part of an internal address under `/lists`, which is rendered
 * once and then served from the cache. Shoppers and search engines only ever see the address they asked for.
 *
 * Used by `next.config.ts`, so it imports nothing.
 */
interface Rewrite {
  source: string;
  has?: Array<{ type: "query"; key: string; value?: string }>;
  destination: string;
}

// The same reading as `readPageParam`; anything else is page 1
const PAGE = { type: "query", key: "page", value: "(?<page>[1-9]\\d{0,4})" } as const;
const COLLECTION = {
  type: "query",
  key: "collection",
  value: "(?<collection>featured|new-arrivals|locally-made)",
} as const;

/** A selection only this shopper made: one shared empty page, and the browser loads the list */
const filtered = (source: string, keys: string[]): Rewrite[] =>
  keys.map((key) => ({
    source,
    has: [{ type: "query", key }],
    destination: "/lists/filtered",
  }));

/** In order: the first that matches is used */
export const LIST_REWRITES: Rewrite[] = [
  ...filtered("/products", ["search", "brand", "category"]),
  {
    source: "/products",
    has: [COLLECTION, PAGE],
    destination: "/lists/shop/:collection/:page",
  },
  { source: "/products", has: [COLLECTION], destination: "/lists/shop/:collection/1" },
  { source: "/products", has: [PAGE], destination: "/lists/shop/all/:page" },
  { source: "/products", destination: "/lists/shop/all/1" },

  ...filtered("/category/:slug", ["search", "brand", "collection"]),
  { source: "/category/:slug", has: [PAGE], destination: "/lists/category/:slug/:page" },
  { source: "/category/:slug", destination: "/lists/category/:slug/1" },

  ...filtered("/brand/:slug", ["search", "category", "collection"]),
  { source: "/brand/:slug", has: [PAGE], destination: "/lists/brand/:slug/:page" },
  { source: "/brand/:slug", destination: "/lists/brand/:slug/1" },
];
