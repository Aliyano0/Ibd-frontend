import { COLLECTION_INFO, type Collection } from '@/lib/collections';
import { useState, useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import type { FilterState, SortOption } from '@/types';
import type { Category } from '@/types/api';

const PRICE_MAX = 10000;

/**
 * Homepage "View all" collections (spec 043): `/products?collection=featured` etc. Each maps to the
 * backend's own list filters, so the tabs on the homepage lead to the full, filterable list.
 */
const COLLECTIONS: Record<Collection, { label: string; params: Record<string, string | boolean> }> = {
  'featured': { label: COLLECTION_INFO['featured'].label, params: { isFeatured: true } },
  'new-arrivals': { label: COLLECTION_INFO['new-arrivals'].label, params: { isNewArrival: true, sortBy: 'newest' } },
  'locally-made': { label: COLLECTION_INFO['locally-made'].label, params: { locallyManufactured: true } },
};

const DEFAULT_FILTERS: FilterState = {
  search: '',
  categories: [],
  priceRange: [0, PRICE_MAX],
  sortBy: 'featured',
  inStockOnly: false,
  ratings: [],
};

export function useProductFilters(categories: Category[]) {
  const searchParams = useSearchParams();
  const collectionParam = searchParams.get('collection');
  const collection: Collection | null =
    collectionParam && collectionParam in COLLECTIONS ? (collectionParam as Collection) : null;
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  // Set when the URL names a category that doesn't exist, so the page can say so (spec 043 H-15)
  const [unknownCategory, setUnknownCategory] = useState<string | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [debouncedPriceRange, setDebouncedPriceRange] = useState<[number, number]>([0, PRICE_MAX]);

  // Sync URL params to filters (only on mount or when categories change)
  useEffect(() => {
    const catName = searchParams.get('category');
    const search = searchParams.get('search');

    if (!categories.length) return;

    let categoryId: string[] = [];
    if (catName) {
      // Case-insensitive match by name or slug — the URL param is normalized
      // to lowercase by proxy.ts (SEO), so 'PVC Tapes' arrives as 'pvc tapes'
      const needle = catName.trim().toLowerCase();
      const foundCat = categories.find(
        (c) => c.name.toLowerCase() === needle || c.slug.toLowerCase() === needle
      );
      if (foundCat) categoryId = [foundCat.id];
      setUnknownCategory(foundCat ? null : catName.trim());
    } else {
      setUnknownCategory(null);
    }

    setFilters((prev) => ({
      ...prev,
      categories: categoryId,
      search: search || '',
    }));
    setDebouncedSearch(search || '');
    setDebouncedPriceRange([0, PRICE_MAX]);
    setPage(1);
  }, [searchParams, categories]);

  // Debounce search input (500ms delay)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
      setPage(1);
    }, 500);

    return () => clearTimeout(timer);
  }, [filters.search]);

  // Debounce price range changes (300ms delay)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedPriceRange(filters.priceRange);
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [filters.priceRange]);

  // Build API query params (memoized)
  const apiParams = useMemo(() => {
    const params: Record<string, any> = {
      page,
      limit: 9,
    };

    // Only include non-default filters
    if (debouncedSearch) params.search = debouncedSearch;

    if (filters.categories.length === 1) {
      params.categoryId = filters.categories[0];
    } else if (filters.categories.length > 1) {
      // Backend accepts comma-separated IDs with OR semantics; each ID
      // expands to include its subcategories server-side
      params.categoryIds = filters.categories.join(',');
    }

    // Price range: only send if different from default (use debounced value)
    const isPriceFiltered =
      debouncedPriceRange[0] > 0 ||
      debouncedPriceRange[1] < PRICE_MAX;

    if (isPriceFiltered) {
      if (debouncedPriceRange[0] > 0) {
        params.minPrice = debouncedPriceRange[0];
      }
      if (debouncedPriceRange[1] < PRICE_MAX) {
        params.maxPrice = debouncedPriceRange[1];
      }
    }

    if (filters.inStockOnly) params.inStock = true;

    // A collection applies first, so an explicit sort chosen below still wins over its default
    if (collection) Object.assign(params, COLLECTIONS[collection].params);

    // Map sort option to API format
    const sortMapping: Record<SortOption, string> = {
      featured: 'popular',
      'price-asc': 'price_asc',
      'price-desc': 'price_desc',
      rating: 'rating',
      newest: 'newest',
    };

    if (filters.sortBy !== 'featured') {
      params.sortBy = sortMapping[filters.sortBy];
    }

    return params;
  }, [filters, debouncedSearch, debouncedPriceRange, page, collection]);

  // Update single filter value
  const updateFilter = useCallback(
    <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
      if (key !== 'search') setPage(1); // Reset page except for search (debounced)
    },
    []
  );

  // Toggle category selection
  const toggleCategory = useCallback((catId: string) => {
    setFilters((prev) => {
      const isSelected = prev.categories.includes(catId);
      return {
        ...prev,
        categories: isSelected
          ? prev.categories.filter((c) => c !== catId)
          : [...prev.categories, catId],
      };
    });
    setPage(1);
  }, []);

  // Reset all filters
  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setDebouncedSearch('');
    setDebouncedPriceRange([0, PRICE_MAX]);
    setPage(1);
  }, []);

  // Calculate active filter count
  const activeFilterCount = useMemo(() => {
    let count = 0;

    if (filters.categories.length > 0) count += filters.categories.length;
    if (filters.inStockOnly) count++;
    if (filters.ratings.length > 0) count++;

    const isPriceFiltered =
      filters.priceRange[0] > 0 ||
      filters.priceRange[1] < PRICE_MAX;
    if (isPriceFiltered) count++;

    return count;
  }, [filters]);

  return {
    filters,
    page,
    apiParams,
    activeFilterCount,
    unknownCategory,
    collectionLabel: collection ? COLLECTIONS[collection].label : null,
    isSearching: filters.search !== debouncedSearch,
    updateFilter,
    toggleCategory,
    resetFilters,
    setPage,
  };
}

export { PRICE_MAX };
