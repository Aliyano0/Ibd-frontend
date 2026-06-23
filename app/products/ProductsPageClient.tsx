"use client";
import ProductGridCard from "@/components/ProductGridCard";
import ProductListCard from "@/components/ProductListCard";
import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { sidebarVariant } from "@/lib/animationVariants";
import { useSearchParams } from "next/navigation";
import type { FilterState, SortOption, FilterSidebarProps } from "@/types";
import type { Product as FrontendProduct } from "@/types";
import { StarRow, SearchIcon, XIcon, FilterIcon, ChevronIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon, GridIcon, ListIcon } from "@/components/SVGs";
import { getProducts, getCategories } from "@/app/actions/products";
import type { Product as ApiProduct, Category } from "@/types/api";

const PRICE_MAX = 10000; // Default max price
const PRODUCTS_PER_PAGE = 9;

// Map API Product to Frontend Product
function mapApiProductToFrontend(apiProduct: ApiProduct): FrontendProduct {
  const firstImage = apiProduct.images?.[0]?.url || '/placeholder-product.jpg';
  const allImages = apiProduct.images?.map(img => img.url) || [firstImage];

  return {
    id: apiProduct.id, // Keep as string (backend uses CUID, not numeric ID)
    image: firstImage,
    images: allImages,
    name: apiProduct.name,
    price: typeof apiProduct.price === 'number' ? `Rs ${apiProduct.price.toLocaleString()}` : apiProduct.price.toString(),
    priceValue: typeof apiProduct.price === 'number' ? apiProduct.price : parseFloat(apiProduct.price.toString()),
    category: apiProduct.category.name,
    rating: apiProduct.averageRating ? (typeof apiProduct.averageRating === 'number' ? apiProduct.averageRating : parseFloat(apiProduct.averageRating)) : 0,
    reviewCount: apiProduct.totalReviews,
    stockCount: apiProduct.stockQuantity,
    sku: apiProduct.sku,
    description: apiProduct.description,
    details: apiProduct.specifications?.map(spec => ({ label: spec.key, value: spec.value })) || [],
    reviews: [],
    inStock: apiProduct.stockQuantity > 0,
    tags: [],
  };
}

// Map frontend SortOption to API sortBy format
function mapSortOptionToApi(sortOption: SortOption): "price_asc" | "price_desc" | "newest" | "popular" | "rating" | undefined {
  const mapping: Record<SortOption, "price_asc" | "price_desc" | "newest" | "popular" | "rating"> = {
    "featured": "popular",
    "price-asc": "price_asc",
    "price-desc": "price_desc",
    "rating": "rating",
    "newest": "newest",
  };
  return mapping[sortOption];
}


// ─── Defaults ─────────────────────────────────────────────────
const DEFAULT_FILTERS: FilterState = {
  search: "",
  categories: [],
  priceRange: [0, PRICE_MAX],
  sortBy: "featured",
  inStockOnly: false,
  ratings: [],
};

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "featured",   label: "Featured" },
  { value: "newest",     label: "Newest" },
  { value: "rating",     label: "Top Rated" },
  { value: "price-asc",  label: "Price: Low → High" },
  { value: "price-desc", label: "Price: High → Low" },
];

export default function ProductsPageClient() {
  const searchParams = useSearchParams();

  // Pre-select category from URL query param e.g. /products?category=Notebooks
  const initialCategory = searchParams.get("category");
  const [filters, setFilters] = useState<FilterState>({
    ...DEFAULT_FILTERS,
    categories: initialCategory ? [initialCategory] : [],
  });
  const [page, setPage] = useState(1);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [products, setProducts] = useState<FrontendProduct[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  // Fetch categories from API
  useEffect(() => {
    async function fetchCategories() {
      try {
        const response = await getCategories();
        if (response.success && response.data) {
          setCategories(response.data.categories);
        }
      } catch (error) {
        console.error('Failed to fetch categories:', error);
      } finally {
        setCategoriesLoading(false);
      }
    }
    fetchCategories();
  }, []);

  // Sync category filter whenever the ?category= URL param changes
  // (e.g. clicking a different category in the navbar while already on /products)
  useEffect(() => {
    const cat    = searchParams.get("category");
    const search = searchParams.get("search");
    setFilters((prev) => ({
      ...prev,
      categories: cat ? [cat] : [],
      search: search ?? "",
    }));
    setPage(1);
  }, [searchParams]);

  // Fetch products from API whenever filters or page changes
  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      try {
        const response = await getProducts({
          search: filters.search || undefined,
          categoryId: filters.categories.length > 0 ? filters.categories[0] : undefined,
          minPrice: filters.priceRange[0] > 0 ? filters.priceRange[0] : undefined,
          maxPrice: filters.priceRange[1] < PRICE_MAX ? filters.priceRange[1] : undefined,
          inStock: filters.inStockOnly ? true : undefined,
          sortBy: mapSortOptionToApi(filters.sortBy),
          page,
          limit: PRODUCTS_PER_PAGE,
        });

        if (response.success && response.data) {
          setProducts(response.data.products.map(mapApiProductToFrontend));
          setTotalPages(response.data.pagination.totalPages);
          setTotalCount(response.data.pagination.total);
        }
      } catch (error) {
        console.error('Failed to fetch products:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, [filters, page]);

  const resetPage = useCallback(() => setPage(1), []);

  const updateFilter = useCallback(
    <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
      resetPage();
    },
    [resetPage]
  );

  const toggleCategory = useCallback(
    (cat: string) => {
      setFilters((prev) => {
        const cats = prev.categories.includes(cat)
          ? prev.categories.filter((c) => c !== cat)
          : [...prev.categories, cat];
        return { ...prev, categories: cats };
      });
      resetPage();
    },
    [resetPage]
  );

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  }, []);

  const activeFilterCount =
    filters.categories.length +
    (filters.inStockOnly ? 1 : 0) +
    (filters.ratings.length > 0 ? 1 : 0) +
    (filters.priceRange[0] > 0 || filters.priceRange[1] < PRICE_MAX ? 1 : 0);

  return (
    <div className="min-h-screen bg-ibd-cream">
      {/* ── Page Header ── */}
      <div className="bg-ibd-navy py-10">
        <div className="max-w-300 mx-auto px-6">
          <nav className="flex items-center gap-2 text-white/60 text-xs font-jaldi mb-3">
            <a href="/" className="hover:text-white transition-colors">Home</a>
            <span>/</span>
            <span className="text-white">Products</span>
          </nav>
          <h1 className="font-jacquesShadow text-white text-3xl md:text-4xl tracking-widest uppercase">
            All Products
          </h1>
          <p className="font-jaldi text-white/70 mt-1 text-sm">
            {loading ? "Loading..." : `${totalCount} item${totalCount !== 1 ? "s" : ""} found`}
          </p>
        </div>
      </div>

      <div className="max-w-300 mx-auto px-6 py-8">
        {/* ── Top Bar: Search + Sort + View ── */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          {/* Search */}
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
            <input
              type="text"
              placeholder="Search products, tags..."
              value={filters.search}
              onChange={(e) => updateFilter("search", e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-jaldi text-ibd-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-ibd-navy/30 focus:border-ibd-navy transition-all"
            />
            {filters.search && (
              <button
                onClick={() => updateFilter("search", "")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <XIcon className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Sort */}
          <select
            value={filters.sortBy}
            onChange={(e) => updateFilter("sortBy", e.target.value as SortOption)}
            className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-jaldi text-ibd-dark focus:outline-none focus:ring-2 focus:ring-ibd-navy/30 focus:border-ibd-navy transition-all appearance-none cursor-pointer min-w-45"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          {/* Filter toggle (mobile) */}
          <button
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-jaldi text-ibd-dark hover:border-ibd-navy transition-all relative"
          >
            <FilterIcon className="w-4 h-4" />
            Filters
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-ibd-navy text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* View mode */}
          <div className="hidden sm:flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-2 rounded-lg transition-all ${viewMode === "grid" ? "bg-ibd-navy text-white" : "text-gray-400 hover:text-ibd-dark"}`}
            >
              <GridIcon className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("list")}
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
            {filters.categories.map((cat) => (
              <FilterChip key={cat} label={cat} onRemove={() => toggleCategory(cat)} />
            ))}
            {filters.inStockOnly && (
              <FilterChip label="In Stock" onRemove={() => updateFilter("inStockOnly", false)} />
            )}
            {(filters.priceRange[0] > 0 || filters.priceRange[1] < PRICE_MAX) && (
              <FilterChip
                label={`Rs. ${filters.priceRange[0]} – ${filters.priceRange[1]}`}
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
              className="text-xs font-jaldi font-bold text-ibd-navy underline underline-offset-2 hover:text-ibd-dark ml-1"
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
              onUpdateFilter={updateFilter}
              onReset={resetFilters}
              activeCount={activeFilterCount}
              categories={categories}
              categoriesLoading={categoriesLoading}
            />
          </aside>

          {/* ── Product Grid ── */}
          <main className="flex-1 min-w-0">
            <AnimatePresence mode="wait">
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <div key={i} className="bg-white rounded-2xl overflow-hidden animate-pulse">
                      <div className="aspect-4/3 bg-gray-100" />
                      <div className="p-4 space-y-2">
                        <div className="h-3 w-16 bg-gray-100 rounded" />
                        <div className="h-4 w-3/4 bg-gray-100 rounded" />
                        <div className="h-3 w-24 bg-gray-100 rounded" />
                        <div className="h-8 w-full bg-gray-100 rounded mt-2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : products.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center justify-center py-24 text-center"
                >
                  <span className="text-5xl mb-4">🔍</span>
                  <h3 className="font-jacquesShadow text-xl text-ibd-dark mb-2">No products found</h3>
                  <p className="font-jaldi text-gray-500 text-sm mb-6">Try adjusting your filters or search query.</p>
                  <button onClick={resetFilters} className="btn-primary">Clear Filters</button>
                </motion.div>
              ) : (
                <motion.div
                  key={`page-${page}-${filters.sortBy}-${filters.categories.join()}`}
                  initial="hidden"
                  animate="visible"
                  exit="hidden"
                  className={
                    viewMode === "grid"
                      ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5"
                      : "flex flex-col gap-4"
                  }
                >
                  {products.map((product, i) =>
                    viewMode === "grid" ? (
                      <ProductGridCard key={product.id} product={product} index={i} />
                    ) : (
                      <ProductListCard key={product.id} product={product} index={i} />
                    )
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Pagination ── */}
            {totalPages > 1 && (
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              />
            )}
          </main>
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
                <span className="font-jacquesShadow text-lg text-ibd-dark uppercase tracking-wide">Filters</span>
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
                  onUpdateFilter={updateFilter}
                  onReset={resetFilters}
                  activeCount={activeFilterCount}
                  categories={categories}
                  categoriesLoading={categoriesLoading}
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
  categoriesLoading
}: FilterSidebarProps & { categories: Category[]; categoriesLoading: boolean }) {

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="font-jacquesShadow text-base text-ibd-dark uppercase tracking-wide">Filters</span>
        {activeCount > 0 && (
          <button onClick={onReset} className="text-xs font-jaldi text-ibd-navy hover:underline">
            Reset all
          </button>
        )}
      </div>

      {/* Categories */}
      <FilterBlock title="Category">
        {categoriesLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-5 bg-gray-100 rounded animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {categories.map((cat) => (
              <label key={cat.id} className="flex items-center gap-2.5 cursor-pointer group">
                <div
                  onClick={() => onToggleCategory(cat.name)}
                  className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                    filters.categories.includes(cat.name)
                      ? "bg-ibd-navy border-ibd-navy"
                      : "border-gray-300 group-hover:border-ibd-navy"
                  }`}
                >
                  {filters.categories.includes(cat.name) && <CheckIcon className="w-3 h-3 text-white" />}
                </div>
                <span className="font-jaldi text-sm text-gray-600 group-hover:text-ibd-dark select-none">
                  {cat.name}
                </span>
              </label>
            ))}
          </div>
        )}
      </FilterBlock>

      {/* Price Range */}
      <FilterBlock title="Price Range">
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-jaldi text-gray-500">
            <span>Rs. {filters.priceRange[0]}</span>
            <span>Rs. {filters.priceRange[1]}</span>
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
          <div className="space-y-2">
            <input
              type="range"
              min={0}
              max={PRICE_MAX}
              step={50}
              value={filters.priceRange[0]}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (val < filters.priceRange[1])
                  onUpdateFilter("priceRange", [val, filters.priceRange[1]]);
              }}
              className="w-full accent-ibd-navy cursor-pointer"
            />
            <input
              type="range"
              min={0}
              max={PRICE_MAX}
              step={50}
              value={filters.priceRange[1]}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (val > filters.priceRange[0])
                  onUpdateFilter("priceRange", [filters.priceRange[0], val]);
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
            <label key={r} className="flex items-center gap-2.5 cursor-pointer group">
              <div
                onClick={() => {
                  const next = filters.ratings.includes(r)
                    ? filters.ratings.filter((x) => x !== r)
                    : [...filters.ratings, r];
                  onUpdateFilter("ratings", next);
                }}
                className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                  filters.ratings.includes(r)
                    ? "bg-ibd-navy border-ibd-navy"
                    : "border-gray-300 group-hover:border-ibd-navy"
                }`}
              >
                {filters.ratings.includes(r) && <CheckIcon className="w-2.5 h-2.5 text-white" />}
              </div>
              <StarRow rating={r} />
              <span className="font-jaldi text-xs text-gray-400">& up</span>
            </label>
          ))}
        </div>
      </FilterBlock>

      {/* Availability */}
      <FilterBlock title="Availability">
        <label className="flex items-center gap-2.5 cursor-pointer group">
          <div
            onClick={() => onUpdateFilter("inStockOnly", !filters.inStockOnly)}
            className={`w-10 h-5 rounded-full transition-all cursor-pointer relative shrink-0 ${
              filters.inStockOnly ? "bg-ibd-navy" : "bg-gray-200"
            }`}
          >
            <div
              className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${
                filters.inStockOnly ? "left-5" : "left-0.5"
              }`}
            />
          </div>
          <span className="font-jaldi text-sm text-gray-600 group-hover:text-ibd-dark transition-colors">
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
        <span className="font-jaldi font-bold text-sm text-ibd-dark uppercase tracking-wide">{title}</span>
        <ChevronIcon className={`w-4 h-4 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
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
function Pagination({ page, totalPages, onPageChange }: { page: number; totalPages: number; onPageChange: (p: number) => void }) {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const visible = pages.filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1
  );

  return (
    <div className="flex items-center justify-center gap-2 mt-10">
      <PaginationBtn onClick={() => onPageChange(page - 1)} disabled={page === 1} aria-label="Previous">
        <ChevronLeftIcon className="w-4 h-4" />
      </PaginationBtn>

      {visible.reduce<(number | "...")[]>((acc, p, i, arr) => {
        if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push("...");
        acc.push(p);
        return acc;
      }, []).map((item, i) =>
        item === "..." ? (
          <span key={`dots-${i}`} className="font-jaldi text-gray-400 px-1">…</span>
        ) : (
          <PaginationBtn
            key={item}
            onClick={() => onPageChange(item as number)}
            active={item === page}
          >
            {item}
          </PaginationBtn>
        )
      )}

      <PaginationBtn onClick={() => onPageChange(page + 1)} disabled={page === totalPages} aria-label="Next">
        <ChevronRightIcon className="w-4 h-4" />
      </PaginationBtn>
    </div>
  );
}

function PaginationBtn({
  children, onClick, disabled, active, "aria-label": ariaLabel,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  "aria-label"?: string;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.92 }}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`w-9 h-9 rounded-xl font-jaldi text-sm font-bold flex items-center cursor-pointer justify-center transition-all border ${
        active
          ? "bg-ibd-navy text-white border-ibd-navy shadow-md"
          : disabled
          ? "text-gray-300 border-gray-200 cursor-not-allowed"
          : "text-gray-600 border-gray-200 hover:border-ibd-navy hover:text-ibd-navy bg-white"
      }`}
    >
      {children}
    </motion.button>
  );
}

// ─── Filter Chip ──────────────────────────────────────────────
function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className="inline-flex items-center gap-1.5 bg-ibd-navy/10 text-ibd-navy font-jaldi text-xs font-bold px-3 py-1.5 rounded-full"
    >
      {label}
      <button onClick={onRemove} className="hover:text-ibd-dark transition-colors">
        <XIcon className="w-3 h-3" />
      </button>
    </motion.span>
  );
}

