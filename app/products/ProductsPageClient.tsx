"use client";
import { thrownFields } from "@/lib/errors";
import {
  CataloguePageSkeleton,
  ProductGridSkeleton,
  Skeleton,
  SkeletonRegion,
} from "@/components/ui/skeleton";
import Link from "next/link";
import ProductGridCard from "@/components/ProductGridCard";

import { formatRs } from "@/lib/shipping";
import ProductListCard from "@/components/ProductListCard";
import { Suspense, useEffect, useLayoutEffect, useState, useCallback, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { sidebarVariant } from "@/lib/animationVariants";
import type { SortOption, FilterSidebarProps } from "@/types";
import {
  StarRow,
  SearchIcon,
  XIcon,
  FilterIcon,
  ChevronIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  GridIcon,
  ListIcon,
} from "@/components/SVGs";
import { getCategoryTreeView } from "@/app/actions/products";
import { getCatalogue } from "@/app/actions/catalogue";
import { BrandFilterList } from "@/components/product/BrandFilterList";
import { CategoryDescription } from "@/components/product/CategoryDescription";
import { BRAND_TYPE_LABELS, brandOptionFilters } from "@/lib/brands";
import type { Product, Category, BrandOption } from "@/types/api";
import { useProductFilters, type ShownAddress } from "@/hooks/useProductFilters";
import { PRICE_MAX, catalogueKey, type InitialCatalogue } from "@/lib/catalogue";

interface CategoryWithChildren extends Category {
  children?: CategoryWithChildren[];
}

/** Active top-level categories (the tree-view answer as the sidebar shows it). */
const activeTree = (tree: CategoryWithChildren[]): CategoryWithChildren[] =>
  tree.filter((c) => c.isActive);

/** Tree → flat list, for the filter logic. */
const flattenTree = (tree: CategoryWithChildren[]): Category[] => {
  const result: Category[] = [];
  const walk = (items: CategoryWithChildren[]) => {
    items.forEach((item) => {
      result.push(item);
      if (item.children && item.children.length > 0) walk(item.children);
    });
  };
  walk(tree);
  return result;
};

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "rating", label: "Top Rated" },
  { value: "price-asc", label: "Price: Low → High" },
  { value: "price-desc", label: "Price: High → Low" },
];

interface ProductsPageClientProps {
  /** The address the server made this page for. Without it nothing shows until the browser has read its own */
  served?: ShownAddress;
  /**
   * The category tree, loaded with the page on the server (spec 047). When present the browser does
   * not fetch it again; `undefined` means the server could not load it, so the browser tries.
   */
  initialCategories?: CategoryWithChildren[];
  /** The first list, loaded with the page on the server (spec 065 D3). Without it the browser loads it */
  initialCatalogue?: InitialCatalogue;
  /** What a category's page says about it, written on the server so it is in the HTML (spec 049 §7, 065 §4.1) */
  categoryIntro?: CategoryIntro | null;
  /** The brand a `/brand/<slug>` page is about */
  brandIntro?: { slug: string; name: string; text: string } | null;
}

export interface CategoryIntro {
  categoryId: string;
  /** The sentence naming its brands */
  text?: string | null;
  description?: string | null;
  parent?: { name: string; href: string } | null;
  /** Its subcategories that have products */
  children?: Array<{ name: string; href: string }>;
}

// Flatten tree structure to flat list
const flattenCategories = (tree: CategoryWithChildren[]): Category[] => {
  const result: Category[] = [];
  const flatten = (items: CategoryWithChildren[]) => {
    items.forEach((item) => {
      result.push(item);
      if (item.children && item.children.length > 0) {
        flatten(item.children);
      }
    });
  };
  flatten(tree);
  return result;
};

/** Tells the list which address the browser is on, now and after every change */
function AddressReader({ onChange }: { onChange: (address: ShownAddress) => void }) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  // Before the browser paints, so a list never shows for an address that is not its own
  useLayoutEffect(() => onChange({ pathname, query }), [onChange, pathname, query]);
  return null;
}

/**
 * The shop's list, for `/products`, a category and a brand.
 *
 * A cached page cannot know its visitor's query string: `useSearchParams` in the list itself would leave the list out of
 * the HTML. So the list is given its address: the one the page was made for (`served`) in the HTML and at first, then
 * the browser's own, read by `AddressReader` in a boundary of its own (spec 072 §4.3).
 */
export default function ProductsPageClient({ served, ...props }: ProductsPageClientProps) {
  const [address, setAddress] = useState(served);
  return (
    <>
      <Suspense fallback={null}>
        <AddressReader onChange={setAddress} />
      </Suspense>
      {address ? <ProductsList {...props} address={address} /> : <CataloguePageSkeleton />}
    </>
  );
}

function ProductsList({
  address,
  initialCategories,
  initialCatalogue,
  categoryIntro = null,
  brandIntro = null,
}: Omit<ProductsPageClientProps, "served"> & { address: ShownAddress }) {
  // Categories state
  const [categories, setCategories] = useState<CategoryWithChildren[]>(() =>
    initialCategories ? activeTree(initialCategories) : [],
  );
  const [allCategories, setAllCategories] = useState<Category[]>(() =>
    initialCategories ? flattenTree(activeTree(initialCategories)) : [],
  ); // Flat list for filter logic
  const [categoriesLoading, setCategoriesLoading] = useState(initialCategories === undefined);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  // Product filters hook (centralized state management)
  const {
    filters,
    page,
    apiParams,
    activeFilterCount,
    unknownCategory,
    unknownBrands,
    dropUnknownBrands,
    collectionLabel,
    brandPage,
    isSearching,
    updateFilter,
    toggleCategory,
    toggleBrand,
    resetFilters,
    goToPage,
    pageHref,
  } = useProductFilters(allCategories, address);

  const apiParamsKey = catalogueKey(apiParams);

  // Products state. The server's list is shown from the first render, so it is in the HTML.
  const [served] = useState(() =>
    initialCatalogue?.key === apiParamsKey ? initialCatalogue : undefined,
  );
  const [products, setProducts] = useState<Product[]>(served?.products.data?.products ?? []);
  const [totalPages, setTotalPages] = useState(served?.products.data?.pagination.totalPages ?? 1);
  const [totalCount, setTotalCount] = useState(served?.products.data?.pagination.total ?? 0);
  const [loading, setLoading] = useState(!served);
  // `null`: the choices could not be loaded, so the filter is not shown. The rest of the page works.
  const [brandOptions, setBrandOptions] = useState<BrandOption[] | null>(
    served?.brands.data?.brands ?? null,
  );
  // Names seen so far, for the chips of ticked brands
  const [brandNames, setBrandNames] = useState<Record<string, string>>(() =>
    Object.fromEntries((served?.brands.data?.brands ?? []).map(({ slug, name }) => [slug, name])),
  );

  // UI state
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Fetch categories once on mount — only when the server did not send them (spec 047)
  useEffect(() => {
    if (initialCategories) return;
    let retryCount = 0;
    const maxRetries = 3;

    async function fetchCategories() {
      try {
        setCategoriesError(null);

        const response = await getCategoryTreeView();

        if (response.success && response.data) {
          const treeData = response.data.categories.filter((c) => c.isActive);
          setCategories(treeData);

          // Flatten for filter logic
          const flatList = flattenCategories(treeData);
          setAllCategories(flatList);
        } else {
          throw new Error(response.message || "Failed to load categories");
        }
      } catch (error) {
        console.error("Failed to fetch categories:", error);

        // Retry logic
        if (retryCount < maxRetries) {
          retryCount++;
          setTimeout(fetchCategories, 1000 * retryCount); // Exponential backoff
        } else {
          setCategoriesError(
            thrownFields(error).message || "Failed to load categories. Please refresh the page.",
          );
        }
      } finally {
        setCategoriesLoading(false);
      }
    }
    fetchCategories();
  }, [initialCategories]);

  // Fetch products when the query *content* changes (spec 047). `apiParams` gets a new identity on
  // mount (URL sync) and again when the price debounce settles, with identical content; keying on
  // the object sent the same request three times per visit — three Vercel function calls.
  useEffect(() => {
    let cancelled = false;

    async function fetchProducts() {
      // The list that came with the page needs no request (spec 065 D3); it is still checked below like any answer
      const ready = initialCatalogue?.key === apiParamsKey ? initialCatalogue : null;
      if (!ready) setLoading(true);
      const startTime = Date.now();

      try {
        const { products: response, brands } =
          ready ?? (await getCatalogue(apiParams, brandOptionFilters(apiParams)));

        if (cancelled) return; // Prevent state update if unmounted

        if (response.success && response.data) {
          // A page past the end (an old link, or products since removed) opens the last one instead of "none found"
          const lastPage = response.data.pagination.totalPages;
          if (lastPage >= 1 && Number(apiParams.page) > lastPage) {
            goToPage(lastPage, { replace: true });
            return;
          }
          setProducts(response.data.products);
          setTotalPages(response.data.pagination.totalPages);
          setTotalCount(response.data.pagination.total);
        }

        if (brands.success && brands.data) {
          const options = brands.data.brands;
          setBrandOptions(options);
          setBrandNames((known) => ({
            ...known,
            ...Object.fromEntries(options.map((option) => [option.slug, option.name])),
          }));
          // A ticked brand the answer leaves out is unknown or hidden (backend spec 052)
          const asked = typeof apiParams.brand === "string" ? apiParams.brand.split(",") : [];
          const missing = asked.filter((slug) => !options.some((option) => option.slug === slug));
          if (missing.length) dropUnknownBrands(missing);
        } else {
          setBrandOptions(null);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to fetch products:", error);
        }
      } finally {
        if (!cancelled) {
          // Ensure minimum 400ms loading time so skeleton is visible
          const elapsed = Date.now() - startTime;
          const minDelay = ready ? 0 : Math.max(0, 400 - elapsed);

          setTimeout(() => {
            if (!cancelled) {
              setLoading(false);
            }
          }, minDelay);
        }
      }
    }

    fetchProducts();

    return () => {
      cancelled = true; // Cleanup to prevent memory leaks
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on content, see above
  }, [apiParamsKey, initialCatalogue]);

  // Page change handler with scroll
  const handlePageChange = useCallback(
    (newPage: number) => {
      goToPage(newPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [goToPage],
  );

  const brandName = brandPage ? (brandNames[brandPage] ?? brandIntro?.name) : undefined;

  // Generate dynamic page title based on active filters (memoized)
  const pageTitle = useMemo(() => {
    const activeCategory = allCategories.find((c) => filters.categories.includes(c.id));

    if (filters.search) {
      if (activeCategory) {
        return `${activeCategory.name}: "${filters.search}"`;
      }
      return `Search Results: "${filters.search}"`;
    }

    if (activeCategory) {
      return activeCategory.name;
    }

    return collectionLabel ?? brandName ?? "All Products";
  }, [allCategories, filters.categories, filters.search, collectionLabel, brandName]);

  const breadcrumbText = useMemo(() => {
    const activeCategory = allCategories.find((c) => filters.categories.includes(c.id));
    if (activeCategory) return activeCategory.name;
    if (filters.search) return "Search";
    return collectionLabel ?? brandName ?? "Products";
  }, [allCategories, filters.categories, filters.search, collectionLabel, brandName]);

  // Only while that one category is what is shown: ticking changes the list without the server
  const intro =
    categoryIntro &&
    filters.categories.length === 1 &&
    filters.categories[0] === categoryIntro.categoryId
      ? categoryIntro
      : null;

  return (
    <div className="min-h-screen bg-ibd-cream">
      {/* ── Page Header ── */}
      <div className="bg-ibd-navy py-10">
        <div className="max-w-300 mx-auto px-6">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 [&_a]:tap-link text-white/60 text-xs font-body mb-3"
          >
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <span>/</span>
            {intro?.parent && (
              <>
                <Link href={intro.parent.href} className="hover:text-white transition-colors">
                  {intro.parent.name}
                </Link>
                <span>/</span>
              </>
            )}
            <span className="text-white">{breadcrumbText}</span>
          </nav>
          <h1 className="font-heading text-white text-3xl md:text-4xl">{pageTitle}</h1>
          <p className="font-body text-white/70 mt-1 text-sm">
            {loading ? "Loading..." : `${totalCount} item${totalCount !== 1 ? "s" : ""} found`}
          </p>
          {intro?.description && (
            <CategoryDescription key={intro.categoryId} text={intro.description} />
          )}
          {intro?.text && (
            <p className="font-body text-white/80 mt-3 max-w-2xl text-sm">{intro.text}</p>
          )}
          {brandIntro && brandPage === brandIntro.slug && (
            <p className="font-body text-white/80 mt-3 max-w-2xl text-sm">{brandIntro.text}</p>
          )}
          {!!intro?.children?.length && (
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Subcategories">
              {intro.children.map((child) => (
                <li key={child.href}>
                  <Link
                    href={child.href}
                    className="inline-flex min-h-11 items-center rounded-full border border-white/30 px-4 font-body text-sm text-white transition-colors hover:bg-white hover:text-ibd-navy"
                  >
                    {child.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="max-w-300 mx-auto px-6 py-8">
        {unknownCategory && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-ibd-clay/30 bg-ibd-clay-soft px-4 py-3 text-sm font-body text-ibd-clay-dark"
          >
            We couldn&apos;t find a category called &ldquo;{unknownCategory}&rdquo;, so you&apos;re
            seeing all products. Try the category bar at the top or the filters.
          </div>
        )}

        {unknownBrands.length > 0 && (
          <div
            role="status"
            className="mb-5 break-words rounded-xl border border-ibd-clay/30 bg-ibd-clay-soft px-4 py-3 text-sm font-body text-ibd-clay-dark"
          >
            We couldn&apos;t find the brand or publisher &ldquo;{unknownBrands.join(", ")}
            &rdquo;, so it was removed from your filters.
          </div>
        )}

        {/* ── Top Bar: Search + Sort + View ── */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          {/* Search */}
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            <input
              type="text"
              aria-label="Search products"
              placeholder="Search products..."
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-body text-ibd-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-ibd-navy/30 focus:border-ibd-navy transition-all"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => updateFilter("search", "")}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-gray-600"
              >
                <XIcon className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            {isSearching && (
              <div className="absolute right-10 top-1/2 -translate-y-1/2">
                <div className="w-4 h-4 border-2 border-ibd-navy/30 border-t-ibd-navy rounded-full animate-spin" />
              </div>
            )}
          </div>

          {/* Sort */}
          <select
            aria-label="Sort products"
            value={filters.sortBy}
            onChange={(e) => updateFilter("sortBy", e.target.value as SortOption)}
            className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-body text-ibd-dark focus:outline-none focus:ring-2 focus:ring-ibd-navy/30 focus:border-ibd-navy transition-all appearance-none cursor-pointer min-w-45"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                Sort by: {o.label}
              </option>
            ))}
          </select>

          {/* Filter toggle (mobile) */}
          <button
            onClick={() => setMobileSidebarOpen(true)}
            aria-haspopup="dialog"
            className="lg:hidden flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-body text-ibd-dark hover:border-ibd-navy transition-all relative"
          >
            <FilterIcon className="w-4 h-4" />
            Filters
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-ibd-navy text-white text-xs font-bold rounded-full flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* View mode */}
          <div className="hidden sm:flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1">
            <button
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              className={`p-2 rounded-lg transition-all ${viewMode === "grid" ? "bg-ibd-navy text-white" : "text-gray-400 hover:text-ibd-dark"}`}
            >
              <GridIcon className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              aria-label="List view"
              aria-pressed={viewMode === "list"}
              className={`p-2 rounded-lg transition-all ${viewMode === "list" ? "bg-ibd-navy text-white" : "text-gray-400 hover:text-ibd-dark"}`}
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Active filter chips */}
        {activeFilterCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-wrap gap-2 mb-5"
          >
            {filters.categories.map((catId) => {
              const cat = allCategories.find((c) => c.id === catId);
              return cat ? (
                <FilterChip key={catId} label={cat.name} onRemove={() => toggleCategory(catId)} />
              ) : null;
            })}
            {filters.brands.map((slug) => (
              <FilterChip
                key={slug}
                label={brandNames[slug] ?? slug}
                onRemove={() => toggleBrand(slug)}
              />
            ))}
            {filters.inStockOnly && (
              <FilterChip label="In Stock" onRemove={() => updateFilter("inStockOnly", false)} />
            )}
            {(filters.priceRange[0] > 0 || filters.priceRange[1] < PRICE_MAX) && (
              <FilterChip
                label={`${formatRs(filters.priceRange[0])} – ${formatRs(filters.priceRange[1])}`}
                onRemove={() => updateFilter("priceRange", [0, PRICE_MAX])}
              />
            )}
            {filters.ratings.length > 0 && (
              <FilterChip
                label={`${Math.max(...filters.ratings)}★ & up`}
                onRemove={() => updateFilter("ratings", [])}
              />
            )}
            <button
              onClick={resetFilters}
              className="text-xs font-body font-bold text-ibd-navy underline underline-offset-2 hover:text-ibd-dark ml-1"
            >
              Clear all
            </button>
          </motion.div>
        )}

        <div className="flex gap-7">
          {/* ── Desktop Sidebar ── */}
          <aside className="hidden lg:block w-64 shrink-0">
            <FilterSidebar
              filters={filters}
              onToggleCategory={toggleCategory}
              onToggleBrand={toggleBrand}
              brandOptions={brandOptions}
              onUpdateFilter={updateFilter}
              onReset={resetFilters}
              activeCount={activeFilterCount}
              categories={categories}
              categoriesLoading={categoriesLoading}
              categoriesError={categoriesError}
            />
          </aside>

          {/* ── Product Grid ── */}
          <div className="flex-1 min-w-0">
            <h2 className="sr-only">Products</h2>
            {/* The server's list does not fade in: it would be invisible until the scripts have loaded */}
            <AnimatePresence mode="wait" initial={false}>
              {loading ? (
                <SkeletonRegion key="loading" label="Loading products">
                  <ProductGridSkeleton
                    count={9}
                    className="grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3"
                  />
                </SkeletonRegion>
              ) : products.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center justify-center py-24 text-center"
                >
                  <span className="text-5xl mb-4">🔍</span>
                  <h3 className="font-heading text-xl text-ibd-dark mb-2">No products found</h3>
                  <p className="font-body text-gray-500 text-sm mb-6">
                    Try adjusting your filters or search query.
                  </p>
                  <button onClick={resetFilters} className="btn-primary">
                    Clear Filters
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key={`products-${page}`}
                  initial="hidden"
                  animate="visible"
                  exit="hidden"
                  className={
                    viewMode === "grid"
                      ? "grid grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-5"
                      : "flex flex-col gap-4"
                  }
                >
                  {products.map((product, i) =>
                    viewMode === "grid" ? (
                      <ProductGridCard key={product.id} product={product} index={i} />
                    ) : (
                      <ProductListCard key={product.id} product={product} index={i} />
                    ),
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Pagination ── */}
            {totalPages > 1 && (
              <Pagination
                page={page}
                totalPages={totalPages}
                pageHref={pageHref}
                onPageChange={handlePageChange}
              />
            )}
          </div>
        </div>
      </div>

      {/* ── Mobile Sidebar Overlay ── */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 bg-black/40 z-40 lg:hidden"
            />
            <motion.div
              key="mobile-sidebar"
              variants={sidebarVariant}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-0 top-0 bottom-0 w-80 max-w-[90vw] bg-white z-50 overflow-y-auto shadow-2xl lg:hidden"
            >
              <div className="flex items-center justify-between p-5 border-b border-gray-100">
                <span className="font-heading text-lg text-ibd-dark">Filters</span>
                <button
                  onClick={() => setMobileSidebarOpen(false)}
                  className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <XIcon className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <div className="p-5">
                <FilterSidebar
                  filters={filters}
                  onToggleCategory={toggleCategory}
                  onToggleBrand={toggleBrand}
                  brandOptions={brandOptions}
                  onUpdateFilter={updateFilter}
                  onReset={resetFilters}
                  activeCount={activeFilterCount}
                  categories={categories}
                  categoriesLoading={categoriesLoading}
                  categoriesError={categoriesError}
                />
              </div>
              <div className="sticky bottom-0 bg-white border-t border-gray-100 p-4">
                <button
                  onClick={() => setMobileSidebarOpen(false)}
                  className="w-full btn-primary text-center"
                >
                  Show {loading ? "..." : totalCount} Results
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterSidebar({
  filters,
  onToggleCategory,
  onUpdateFilter,
  onReset,
  activeCount,
  categories,
  categoriesLoading,
  categoriesError,
  onToggleBrand,
  brandOptions,
}: FilterSidebarProps & {
  onToggleBrand: (slug: string) => void;
  brandOptions: BrandOption[] | null;
  categories: CategoryWithChildren[];
  categoriesLoading: boolean;
  categoriesError: string | null;
}) {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  const toggleExpand = (categoryId: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  // Auto-expand any selected category that has subcategories so they become
  // visible immediately. Covers both selecting a parent category checkbox and
  // landing on the page via /products?category=<parent category>.
  // Note: expansion is never auto-reverted on deselect to avoid content jumping.
  useEffect(() => {
    if (categories.length === 0 || filters.categories.length === 0) return;

    const selected = new Set(filters.categories);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- opens the parents of ticked categories without closing what the shopper opened
    setExpandedCategories((prev) => {
      let changed = false;
      const next = new Set(prev);

      const walk = (cats: CategoryWithChildren[]) => {
        for (const cat of cats) {
          const hasChildren = cat.children && cat.children.length > 0;
          if (hasChildren && selected.has(cat.id) && !next.has(cat.id)) {
            next.add(cat.id);
            changed = true;
          }
          if (hasChildren) walk(cat.children!);
        }
      };
      walk(categories);

      return changed ? next : prev;
    });
  }, [filters.categories, categories]);

  const renderCategory = (cat: CategoryWithChildren, depth = 0) => {
    const hasChildren = cat.children && cat.children.length > 0;
    const isExpanded = expandedCategories.has(cat.id);
    const isChecked = filters.categories.includes(cat.id);

    return (
      <div key={cat.id}>
        <div className="flex items-center gap-2" style={{ paddingLeft: `${depth * 1.25}rem` }}>
          {/* Expand/Collapse button for parents */}
          {hasChildren ? (
            <button
              type="button"
              onClick={() => toggleExpand(cat.id)}
              aria-label={`${isExpanded ? "Collapse" : "Expand"} ${cat.name}`}
              aria-expanded={isExpanded}
              className="shrink-0 w-6 h-6 -m-1 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors"
            >
              <ChevronIcon
                className={`w-3 h-3 transition-transform ${isExpanded ? "rotate-180" : ""}`}
              />
            </button>
          ) : (
            <div className="w-4 shrink-0" />
          )}

          {/* Checkbox */}
          <label className="flex items-center gap-2 cursor-pointer group flex-1 min-w-0 min-h-8">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={isChecked}
              onChange={() => onToggleCategory(cat.id)}
            />
            <div
              aria-hidden="true"
              className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-ibd-navy peer-focus-visible:ring-offset-1 ${
                isChecked
                  ? "bg-ibd-navy border-ibd-navy"
                  : "border-gray-300 group-hover:border-ibd-navy"
              }`}
            >
              {isChecked && <CheckIcon className="w-3 h-3 text-white" />}
            </div>
            <span className="font-body text-sm text-gray-600 group-hover:text-ibd-dark select-none truncate">
              {cat.name}
            </span>
          </label>
        </div>

        {/* Render children if expanded */}
        {hasChildren && isExpanded && (
          <div className="mt-1 space-y-1">
            {cat.children!.map((child) => renderCategory(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="font-heading text-base text-ibd-dark">Filters</span>
        {activeCount > 0 && (
          <button onClick={onReset} className="text-xs font-body text-ibd-navy hover:underline">
            Reset all
          </button>
        )}
      </div>

      {/* Categories */}
      <FilterBlock title="Category">
        {categoriesLoading ? (
          <SkeletonRegion label="Loading categories" className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-5 w-full bg-gray-100" />
            ))}
          </SkeletonRegion>
        ) : categoriesError ? (
          <div className="space-y-3">
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="font-body text-xs text-red-600">{categoriesError}</p>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="w-full px-3 py-2 bg-ibd-navy text-white rounded-lg font-body text-sm hover:bg-ibd-dark transition-colors"
            >
              Retry
            </button>
          </div>
        ) : categories.length === 0 ? (
          <p className="font-body text-sm text-gray-400 text-center py-2">
            No categories available
          </p>
        ) : (
          <div className="space-y-1">{categories.map((cat) => renderCategory(cat))}</div>
        )}
      </FilterBlock>

      {/* Brand, then Publisher: each only when it has choices (spec 049 §4) */}
      {(["BRAND", "PUBLISHER"] as const).map((type) => {
        const options = brandOptions?.filter((option) => option.type === type) ?? [];
        return options.length ? (
          <FilterBlock key={type} title={BRAND_TYPE_LABELS[type]}>
            <BrandFilterList options={options} selected={filters.brands} onToggle={onToggleBrand} />
          </FilterBlock>
        ) : null;
      })}

      {/* Price Range */}
      <FilterBlock title="Price Range">
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-body text-gray-500">
            <span>{formatRs(filters.priceRange[0])}</span>
            <span>{formatRs(filters.priceRange[1])}</span>
          </div>
          <div className="relative h-1.5 bg-gray-200 rounded-full">
            <div
              className="absolute h-full bg-ibd-navy rounded-full"
              style={{
                left: `${(filters.priceRange[0] / PRICE_MAX) * 100}%`,
                right: `${100 - (filters.priceRange[1] / PRICE_MAX) * 100}%`,
              }}
            />
          </div>
          <div className="relative space-y-2">
            <input
              type="range"
              min={0}
              max={PRICE_MAX}
              step={100}
              value={filters.priceRange[0]}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (val <= filters.priceRange[1] - 100) {
                  onUpdateFilter("priceRange", [val, filters.priceRange[1]]);
                }
              }}
              className="w-full accent-ibd-navy cursor-pointer"
            />
            <input
              type="range"
              min={0}
              max={PRICE_MAX}
              step={100}
              value={filters.priceRange[1]}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (val >= filters.priceRange[0] + 100) {
                  onUpdateFilter("priceRange", [filters.priceRange[0], val]);
                }
              }}
              className="w-full accent-ibd-navy cursor-pointer"
            />
          </div>
        </div>
      </FilterBlock>

      {/* Rating */}
      <FilterBlock title="Minimum Rating">
        <div className="space-y-2">
          {[4, 3, 2].map((r) => (
            <label key={r} className="flex items-center gap-2.5 cursor-pointer group min-h-8">
              <input
                type="checkbox"
                className="peer sr-only"
                aria-label={`${r} stars and up`}
                checked={filters.ratings.includes(r)}
                onChange={() => {
                  const next = filters.ratings.includes(r)
                    ? filters.ratings.filter((x) => x !== r)
                    : [...filters.ratings, r];
                  onUpdateFilter("ratings", next);
                }}
              />
              <div
                aria-hidden="true"
                className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-ibd-navy peer-focus-visible:ring-offset-1 ${
                  filters.ratings.includes(r)
                    ? "bg-ibd-navy border-ibd-navy"
                    : "border-gray-300 group-hover:border-ibd-navy"
                }`}
              >
                {filters.ratings.includes(r) && <CheckIcon className="w-2.5 h-2.5 text-white" />}
              </div>
              <StarRow rating={r} />
              <span className="font-body text-xs text-gray-400">& up</span>
            </label>
          ))}
        </div>
      </FilterBlock>

      {/* Availability */}
      <FilterBlock title="Availability">
        <label className="flex items-center gap-2.5 cursor-pointer group min-h-8">
          <input
            type="checkbox"
            role="switch"
            className="peer sr-only"
            checked={filters.inStockOnly}
            onChange={() => onUpdateFilter("inStockOnly", !filters.inStockOnly)}
          />
          <div
            aria-hidden="true"
            className={`w-10 h-5 rounded-full transition-all relative shrink-0 peer-focus-visible:ring-2 peer-focus-visible:ring-ibd-navy peer-focus-visible:ring-offset-1 ${
              filters.inStockOnly ? "bg-ibd-navy" : "bg-gray-200"
            }`}
          >
            <div
              className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${
                filters.inStockOnly ? "left-5" : "left-0.5"
              }`}
            />
          </div>
          <span className="font-body text-sm text-gray-600 group-hover:text-ibd-dark transition-colors">
            In Stock Only
          </span>
        </label>
      </FilterBlock>
    </div>
  );
}

// ─── Filter Block Accordion ───────────────────────────────────
function FilterBlock({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border-b border-gray-100 pb-5">
      <button
        onClick={() => setOpen((p) => !p)}
        className="flex items-center justify-between w-full mb-3"
      >
        <span className="font-body font-bold text-sm text-ibd-dark uppercase tracking-wide">
          {title}
        </span>
        <ChevronIcon
          className={`w-4 h-4 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Pagination ───────────────────────────────────────────────
function Pagination({
  page,
  totalPages,
  pageHref,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  pageHref: (p: number) => string;
  onPageChange: (p: number) => void;
}) {
  const visible = useMemo(() => {
    const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
    return pages.filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1);
  }, [page, totalPages]);

  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-2 mt-10">
      <PageLink
        target={page - 1}
        href={pageHref(page - 1)}
        onOpen={onPageChange}
        disabled={page === 1}
        aria-label="Previous"
      >
        <ChevronLeftIcon className="w-4 h-4" />
      </PageLink>

      {visible
        .reduce<(number | "...")[]>((acc, p, i, arr) => {
          if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push("...");
          acc.push(p);
          return acc;
        }, [])
        .map((item, i) =>
          item === "..." ? (
            <span key={`dots-${i}`} className="font-body text-gray-400 px-1">
              …
            </span>
          ) : (
            <PageLink
              key={item}
              target={item}
              href={pageHref(item)}
              onOpen={onPageChange}
              active={item === page}
              aria-label={`Page ${item}`}
            >
              {item}
            </PageLink>
          ),
        )}

      <PageLink
        target={page + 1}
        href={pageHref(page + 1)}
        onOpen={onPageChange}
        disabled={page === totalPages}
        aria-label="Next"
      >
        <ChevronRightIcon className="w-4 h-4" />
      </PageLink>
    </nav>
  );
}

/**
 * A real link, so search engines can follow it and it opens in a new tab (spec 065). A plain click changes the list in
 * place and keeps the filters that are not in the address.
 */
function PageLink({
  children,
  target,
  href,
  onOpen,
  disabled,
  active,
  "aria-label": ariaLabel,
}: {
  children: React.ReactNode;
  target: number;
  href: string;
  onOpen: (p: number) => void;
  disabled?: boolean;
  active?: boolean;
  "aria-label": string;
}) {
  const shape =
    "w-9 h-9 rounded-xl font-body text-sm font-bold flex items-center justify-center transition-all border";
  if (disabled) {
    return (
      <span
        role="link"
        aria-disabled="true"
        aria-label={ariaLabel}
        className={`${shape} text-gray-300 border-gray-200 cursor-not-allowed`}
      >
        {children}
      </span>
    );
  }
  return (
    <motion.a
      whileTap={{ scale: 0.92 }}
      href={href}
      aria-label={ariaLabel}
      aria-current={active ? "page" : undefined}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (!active) onOpen(target);
      }}
      className={`${shape} cursor-pointer ${
        active
          ? "bg-ibd-navy text-white border-ibd-navy shadow-md"
          : "text-gray-600 border-gray-200 hover:border-ibd-navy hover:text-ibd-navy bg-white"
      }`}
    >
      {children}
    </motion.a>
  );
}

// ─── Filter Chip ──────────────────────────────────────────────
function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className="inline-flex items-center gap-1.5 bg-ibd-navy/10 text-ibd-navy font-body text-xs font-bold px-3 py-1.5 rounded-full"
    >
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove filter: ${label}`}
        className="-mr-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full hover:text-ibd-dark transition-colors"
      >
        <XIcon className="w-3 h-3" aria-hidden="true" />
      </button>
    </motion.span>
  );
}
