import { isCollection, readPlace } from "@/lib/collections";
import {
  COLLECTIONS,
  DEFAULT_FILTERS,
  PRICE_MAX,
  catalogueParams,
  readUrlCategories,
} from "@/lib/catalogue";
import { pageQuery, productsQuery, readBrandParam, readPageParam } from "@/lib/productsUrl";
import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import type { FilterState } from "@/types";
import type { Category } from "@/types/api";

/** The filters kept in memory. Category and brand selections live in the address (spec 049 §5) */
type LocalFilters = Omit<FilterState, "categories" | "brands">;

/** One address, however it was written ("?a=b c" and "?a=b%20c") */
const addressKey = (pathname: string, query: string): string =>
  `${pathname}?${new URLSearchParams(query).toString()}`;

/** The address a list is showing, without its "?" */
export interface ShownAddress {
  pathname: string;
  query: string;
}

export function useProductFilters(categories: Category[], shown: ShownAddress) {
  const { pathname, query } = shown;
  const searchParams = useMemo(() => new URLSearchParams(query), [query]);
  const collectionParam = searchParams.get("collection");
  const collection = isCollection(collectionParam) ? collectionParam : null;
  // On `/category/pens` or `/brand/dollar` the page itself is a filter (spec 065 §4.1)
  const place = useMemo(() => readPlace(pathname), [pathname]);

  // Read from the address on every render, so the first product request of a shared link is already filtered
  // (spec 047) and ticking one filter cannot undo another.
  const categoryNames = JSON.stringify(
    place.category ? [place.category] : searchParams.getAll("category"),
  );
  const { ids: selectedCategories, unknownCategory } = useMemo(
    () => readUrlCategories(JSON.parse(categoryNames) as string[], categories),
    [categoryNames, categories],
  );
  const brandValue = place.brand ?? searchParams.get("brand");
  const brandParam = useMemo(() => readBrandParam(brandValue), [brandValue]);

  const [localFilters, setLocalFilters] = useState<LocalFilters>(() => ({
    ...DEFAULT_FILTERS,
    search: searchParams.get("search") || "",
  }));
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get("search") || "");
  const [debouncedPriceRange, setDebouncedPriceRange] = useState<[number, number]>([0, PRICE_MAX]);
  /** Brands that were in the address but are unknown or hidden, for the notice */
  const [unknownBrands, setUnknownBrands] = useState<string[]>([]);

  const filters: FilterState = useMemo(
    () => ({ ...localFilters, categories: selectedCategories, brands: brandParam.slugs }),
    [localFilters, selectedCategories, brandParam],
  );

  // The page number belongs to one selection: another category or brand starts at the page its address names, which
  // is 1 unless the shopper came Back or opened a link (spec 065 D5). Adjusted while rendering, so no request is ever
  // made for the old page of the new selection.
  const addressPage = readPageParam(searchParams.get("page"));
  const selectionKey = `${collection ?? ""}|${selectedCategories.join(",")}|${brandParam.slugs.join(",")}`;
  const [pageState, setPageState] = useState({ key: selectionKey, page: addressPage });
  if (pageState.key !== selectionKey) setPageState({ key: selectionKey, page: addressPage });
  const page = pageState.key === selectionKey ? pageState.page : addressPage;

  /** Addresses this page wrote itself, so they are not mistaken for a visit to a new one */
  const ownWrites = useRef(new Set<string>());

  /**
   * Puts the selection in the address without asking the server for the page again: Next.js follows
   * `history.replaceState`, so `useSearchParams` in `ProductsPageClient` updates, and `shown` with it.
   */
  const writeAddress = useCallback(
    (categoryIds: string[], brands: string[], drop: string[] = []) => {
      const ticked = categoryIds.flatMap((id) => categories.find((c) => c.id === id) ?? []);
      const here = readPlace(window.location.pathname);
      // A category's or brand's page keeps its address while it alone is what is ticked; any other choice is a
      // filtered list of the whole shop.
      const onCategory = ticked.length === 1 && ticked[0]!.slug === here.category;
      const onBrand = !ticked.length && brands.length === 1 && brands[0] === here.brand;
      const left = (here.category && !onCategory) || (here.brand && !onBrand);
      const query = productsQuery(
        window.location.search,
        {
          categories: onCategory ? [] : ticked.map((category) => category.name),
          brands: onBrand ? [] : brands,
        },
        [...drop, "page"],
      );
      const path = left ? "/products" : window.location.pathname;
      const written = addressKey(path, query);
      if (written === addressKey(window.location.pathname, window.location.search)) return;
      ownWrites.current.add(written);
      window.history.replaceState(null, "", `${path}${query}`);
    },
    [categories],
  );

  /** Back to page 1 after a filter that is not in the address changes; the old page number leaves the address */
  const firstPage = useCallback(() => {
    setPageState((current) => (current.page === 1 ? current : { ...current, page: 1 }));
    const params = new URLSearchParams(window.location.search);
    if (!params.has("page")) return;
    params.delete("page");
    const query = params.toString();
    ownWrites.current.add(addressKey(window.location.pathname, query));
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  }, []);

  /** The address of another page of this list, for the page links */
  const pageHref = useCallback(
    (next: number) =>
      `${place.category || place.brand ? pathname : "/products"}${pageQuery(searchParams.toString(), next, localFilters.search)}`,
    [pathname, place, searchParams, localFilters.search],
  );

  /**
   * Opens another page as a new step in the browser's history, so Back returns to this one. `replace` swaps the step
   * instead (for a page number past the end). The list itself loads in the browser; the page is not asked for again.
   */
  const goToPage = useCallback(
    (next: number, { replace = false }: { replace?: boolean } = {}) => {
      setPageState((current) => ({ ...current, page: next }));
      const { pathname, search } = window.location;
      const address = (target: number) =>
        `${pathname}${pageQuery(search, target, localFilters.search)}`;
      if (replace) {
        window.history.replaceState(null, "", address(next));
        return;
      }
      // The step being left keeps its search text too, or Back would return to a different list
      window.history.replaceState(null, "", address(page));
      window.history.pushState(null, "", address(next));
    },
    [localFilters.search, page],
  );

  /** What the address holds right now (two quick ticks can arrive before a render) */
  const currentSelection = useCallback(() => {
    const params = new URLSearchParams(window.location.search);
    const here = readPlace(window.location.pathname);
    return {
      ids: readUrlCategories(
        here.category ? [here.category] : params.getAll("category"),
        categories,
      ).ids,
      brands: readBrandParam(here.brand ?? params.get("brand")).slugs,
    };
  }, [categories]);

  // A visit to a new address (a header link, the header's search box, a page link, back or forward) takes its search
  // text and page number
  useEffect(() => {
    if (ownWrites.current.delete(addressKey(window.location.pathname, searchParams.toString())))
      return;
    const search = searchParams.get("search") || "";
    setLocalFilters((prev) => (prev.search === search ? prev : { ...prev, search }));
    setDebouncedSearch(search);
    const next = readPageParam(searchParams.get("page"));
    setPageState((current) => (current.page === next ? current : { ...current, page: next }));
    setUnknownBrands([]);
  }, [pathname, searchParams]);

  /** Takes brands the shop does not have out of the address, and says so */
  const dropUnknownBrands = useCallback(
    (missing: string[]) => {
      const { ids, brands } = currentSelection();
      writeAddress(
        ids,
        brands.filter((slug) => !missing.includes(slug)),
      );
      setUnknownBrands(missing);
    },
    [currentSelection, writeAddress],
  );

  // Text that cannot be a brand at all is dropped at once
  useEffect(() => {
    if (brandParam.unreadable.length && categories.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- rewrites the address bar once the categories show a brand is unknown
      dropUnknownBrands(brandParam.unreadable);
    }
  }, [brandParam, categories, dropUnknownBrands]);

  // Debounce search input (500ms delay)
  // Only a real change goes back to page 1, so opening `?page=3` stays there
  useEffect(() => {
    if (filters.search === debouncedSearch) return;
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
      firstPage();
    }, 500);

    return () => clearTimeout(timer);
  }, [filters.search, debouncedSearch, firstPage]);

  // Debounce price range changes (300ms delay)
  useEffect(() => {
    const [min, max] = filters.priceRange;
    if (min === debouncedPriceRange[0] && max === debouncedPriceRange[1]) return;
    const timer = setTimeout(() => {
      setDebouncedPriceRange([min, max]);
      firstPage();
    }, 300);

    return () => clearTimeout(timer);
  }, [filters.priceRange, debouncedPriceRange, firstPage]);

  // Build API query params (memoized). Search and price follow their delayed values.
  const apiParams = useMemo(
    () =>
      catalogueParams(
        { ...filters, search: debouncedSearch, priceRange: debouncedPriceRange },
        page,
        collection,
      ),
    [filters, debouncedSearch, debouncedPriceRange, page, collection],
  );

  // Update single filter value
  const updateFilter = useCallback(
    <K extends keyof LocalFilters>(key: K, value: LocalFilters[K]) => {
      setLocalFilters((prev) => ({ ...prev, [key]: value }));
      // Search and price go back to page 1 when their delay ends
      if (key !== "search" && key !== "priceRange") firstPage();
    },
    [firstPage],
  );

  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  const toggleCategory = useCallback(
    (categoryId: string) => {
      const { ids, brands } = currentSelection();
      writeAddress(toggle(ids, categoryId), brands);
      setUnknownBrands([]);
    },
    [currentSelection, writeAddress],
  );

  const toggleBrand = useCallback(
    (slug: string) => {
      const { ids, brands } = currentSelection();
      writeAddress(ids, toggle(brands, slug).sort());
      setUnknownBrands([]);
    },
    [currentSelection, writeAddress],
  );

  // Reset all filters, in the address too (a collection is where the shopper is, not a filter)
  const resetFilters = useCallback(() => {
    writeAddress([], [], ["search"]);
    setLocalFilters(DEFAULT_FILTERS);
    setDebouncedSearch("");
    setDebouncedPriceRange([0, PRICE_MAX]);
    firstPage();
    setUnknownBrands([]);
  }, [writeAddress, firstPage]);

  // Calculate active filter count
  const activeFilterCount = useMemo(() => {
    let count = 0;

    if (filters.categories.length > 0) count += filters.categories.length;
    count += filters.brands.length;
    if (filters.inStockOnly) count++;
    if (filters.ratings.length > 0) count++;

    const isPriceFiltered = filters.priceRange[0] > 0 || filters.priceRange[1] < PRICE_MAX;
    if (isPriceFiltered) count++;

    return count;
  }, [filters]);

  return {
    filters,
    page,
    apiParams,
    activeFilterCount,
    unknownCategory,
    unknownBrands,
    dropUnknownBrands,
    /** The brand this page is about, on `/brand/<slug>` */
    brandPage: place.brand ?? null,
    collectionLabel: collection ? COLLECTIONS[collection].label : null,
    isSearching: filters.search !== debouncedSearch,
    updateFilter,
    toggleCategory,
    toggleBrand,
    resetFilters,
    goToPage,
    pageHref,
  };
}

export { PRICE_MAX };
