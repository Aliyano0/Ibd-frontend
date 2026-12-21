/**
 * What the shop page asks the API for. Shared by the server, which renders the first list into the page, and the
 * browser, which takes it over: both must build the very same request, or the browser would ask again (spec 065 D3).
 */
import { COLLECTION_INFO, type Collection } from "@/lib/collections";
import { PRODUCTS_PER_PAGE } from "@/lib/productsUrl";
import type { FilterState, SortOption } from "@/types";
import type {
  ApiResponse,
  BrandOption,
  Category,
  PaginationMeta,
  Product,
  ProductFilters,
} from "@/types/api";

export const PRICE_MAX = 10000;

/** What the whole shop is called, on its own page and on every search or filtered list */
export const ALL_PRODUCTS = {
  title: "Shop All Products — Premium Stationery & Office Supplies",
  description:
    "Browse our full collection of handmade notebooks, premium pens, office supplies, art materials, and school essentials. Quality stationery products for students, professionals, and businesses in Pakistan. Delivering all over Pakistan.",
};

/**
 * Homepage "View all" collections (spec 043): `/products?collection=featured` etc. Each maps to the
 * backend's own list filters, so the tabs on the homepage lead to the full, filterable list.
 */
export const COLLECTIONS: Record<
  Collection,
  { label: string; params: Record<string, string | boolean> }
> = {
  featured: { label: COLLECTION_INFO["featured"].label, params: { isFeatured: true } },
  "new-arrivals": {
    label: COLLECTION_INFO["new-arrivals"].label,
    params: { isNewArrival: true, sortBy: "newest" },
  },
  "locally-made": {
    label: COLLECTION_INFO["locally-made"].label,
    params: { locallyManufactured: true },
  },
};

/** The filters as they are before a shopper touches one */
export const DEFAULT_FILTERS: Omit<FilterState, "categories" | "brands"> = {
  search: "",
  priceRange: [0, PRICE_MAX],
  sortBy: "featured",
  inStockOnly: false,
  ratings: [],
};

/**
 * The categories the address names, matched case-insensitively by name or slug (proxy.ts lower-cases them, so
 * 'PVC Tapes' arrives as 'pvc tapes'). `unknownCategory` is the first name that matches nothing (spec 043 H-15).
 */
export function readUrlCategories(
  names: string[],
  categories: Category[],
): { ids: string[]; unknownCategory: string | null } {
  const ids: string[] = [];
  let unknownCategory: string | null = null;
  // Until the categories are loaded nothing can be told apart
  if (!categories.length) return { ids, unknownCategory };

  for (const name of names) {
    const needle = name.trim().toLowerCase();
    if (!needle) continue;
    const found = categories.find(
      (c) => c.name.toLowerCase() === needle || c.slug.toLowerCase() === needle,
    );
    if (!found) unknownCategory ??= name.trim();
    else if (!ids.includes(found.id)) ids.push(found.id);
  }
  return { ids, unknownCategory };
}

const SORT_PARAMS: Record<SortOption, NonNullable<ProductFilters["sortBy"]>> = {
  featured: "popular",
  "price-asc": "price_asc",
  "price-desc": "price_desc",
  rating: "rating",
  newest: "newest",
};

/** The request for one page of a list. Only filters that are set are sent */
export function catalogueParams(
  filters: FilterState,
  page: number,
  collection: Collection | null,
): ProductFilters {
  const params: ProductFilters = { page, limit: PRODUCTS_PER_PAGE };
  if (filters.search) params.search = filters.search;

  if (filters.categories.length === 1) {
    params.categoryId = filters.categories[0];
  } else if (filters.categories.length > 1) {
    // Comma-separated ids with OR semantics; each id expands to include its subcategories server-side
    params.categoryIds = filters.categories.join(",");
  }

  const [min, max] = filters.priceRange;
  if (min > 0) params.minPrice = min;
  if (max < PRICE_MAX) params.maxPrice = max;
  if (filters.brands.length) params.brand = filters.brands.join(",");
  if (filters.inStockOnly) params.inStock = true;

  // A collection applies first, so an explicit sort chosen below still wins over its default
  if (collection) Object.assign(params, COLLECTIONS[collection].params);
  if (filters.sortBy !== "featured") params.sortBy = SORT_PARAMS[filters.sortBy];
  return params;
}

/** Two requests with the same key are the same request */
export const catalogueKey = (params: ProductFilters): string => JSON.stringify(params);

/** The first list, loaded with the page on the server */
export interface InitialCatalogue {
  key: string;
  products: ApiResponse<{ products: Product[]; pagination: PaginationMeta }>;
  brands: ApiResponse<{ brands: BrandOption[] }>;
}
