/**
 * The shop's address: `/products?category=pens&brand=dollar,piano` (spec 049 §5). One category keeps that form;
 * several repeat the parameter. Used by the filter panel and by `proxy.ts`.
 */

/** The API filters by at most this many brands in one request (backend spec 052) */
export const MAX_BRAND_FILTERS = 20;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** `brand=` as the API reads it (lower case, no repeats, sorted), and the parts that cannot be a brand */
export function readBrandParam(value: string | null): { slugs: string[]; unreadable: string[] } {
  const parts = (value ?? "")
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
  const slugs = [...new Set(parts.filter((part) => SLUG.test(part)))].sort();
  return {
    slugs: slugs.slice(0, MAX_BRAND_FILTERS),
    unreadable: parts.filter((part) => !SLUG.test(part)),
  };
}

/** Spaces as `%20`, like the canonical category links, and commas left readable in the brand list */
const encodePair = ([key, value]: [string, string]): string => {
  const encoded = encodeURIComponent(value);
  return `${encodeURIComponent(key)}=${key === "brand" ? encoded.replace(/%2C/g, ",") : encoded}`;
};

const toQuery = (pairs: Array<[string, string]>): string =>
  pairs.length ? `?${pairs.map(encodePair).join("&")}` : "";

/**
 * `current` with the category and brand selections replaced. Every other parameter (collection, search, campaign
 * tags) is kept, except the ones named in `drop`.
 */
export function productsQuery(
  current: string,
  selection: { categories: string[]; brands: string[] },
  drop: string[] = [],
): string {
  const others = [...new URLSearchParams(current)].filter(
    ([key]) => key !== "category" && key !== "brand" && !drop.includes(key),
  );
  const categories = selection.categories.map((name): [string, string] => [
    "category",
    name.toLowerCase(),
  ]);
  const brand: Array<[string, string]> = selection.brands.length
    ? [["brand", selection.brands.join(",")]]
    : [];
  return toQuery([...categories, ...brand, ...others]);
}

/** For the canonical redirect: every parameter kept, categories in lower case. `null` when nothing changes */
export function lowerCaseCategoryQuery(params: URLSearchParams): string | null {
  let changed = false;
  const pairs = [...params].map(([key, value]): [string, string] => {
    if (key !== "category" || value === value.toLowerCase()) return [key, value];
    changed = true;
    return [key, value.toLowerCase()];
  });
  return changed ? toQuery(pairs) : null;
}
