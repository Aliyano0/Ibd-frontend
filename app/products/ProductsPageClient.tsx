"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence, type Variants } from "motion/react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import type { FilterState, SortOption, Product } from "@/types";
import { PRODUCTS, CATEGORIES, PRICE_MAX, PRODUCTS_PER_PAGE } from "@/lib/products";

// ─── Animation variants ────────────────────────────────────────
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, delay: i * 0.05, ease: "easeOut" as const },
  }),
  exit: { opacity: 0, y: -12, transition: { duration: 0.2 } },
};

const sidebarVariant: Variants = {
  hidden: { x: "-100%", opacity: 0 },
  visible: { x: 0, opacity: 1, transition: { duration: 0.3, ease: "easeOut" as const } },
  exit: { x: "-100%", opacity: 0, transition: { duration: 0.25 } },
};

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

  // ── Filter + sort logic ──────────────────────────────────────
  const filtered = useMemo(() => {
    let result = [...PRODUCTS];

    if (filters.search.trim()) {
      const q = filters.search.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.tags.some((t) => t.includes(q)) ||
          p.category.toLowerCase().includes(q)
      );
    }

    if (filters.categories.length > 0) {
      result = result.filter((p) => filters.categories.includes(p.category));
    }

    result = result.filter(
      (p) =>
        p.priceValue >= filters.priceRange[0] &&
        p.priceValue <= filters.priceRange[1]
    );

    if (filters.inStockOnly) {
      result = result.filter((p) => p.inStock);
    }

    if (filters.ratings.length > 0) {
      result = result.filter((p) =>
        filters.ratings.some((r) => p.rating >= r)
      );
    }

    switch (filters.sortBy) {
      case "price-asc":  result.sort((a, b) => a.priceValue - b.priceValue); break;
      case "price-desc": result.sort((a, b) => b.priceValue - a.priceValue); break;
      case "rating":     result.sort((a, b) => b.rating - a.rating);         break;
      case "newest":     result.sort((a, b) => b.id - a.id);                 break;
    }

    return result;
  }, [filters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PRODUCTS_PER_PAGE));
  const paginated = filtered.slice((page - 1) * PRODUCTS_PER_PAGE, page * PRODUCTS_PER_PAGE);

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
            {filtered.length} item{filtered.length !== 1 ? "s" : ""} found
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
            />
          </aside>

          {/* ── Product Grid ── */}
          <main className="flex-1 min-w-0">
            <AnimatePresence mode="wait">
              {paginated.length === 0 ? (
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
                  {paginated.map((product, i) =>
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
                />
              </div>
              <div className="sticky bottom-0 bg-white border-t border-gray-100 p-4">
                <button
                  onClick={() => setMobileSidebarOpen(false)}
                  className="w-full btn-primary text-center"
                >
                  Show {filtered.length} Results
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Filter Sidebar ───────────────────────────────────────────
interface FilterSidebarProps {
  filters: FilterState;
  onToggleCategory: (cat: string) => void;
  onUpdateFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  onReset: () => void;
  activeCount: number;
}

function FilterSidebar({ filters, onToggleCategory, onUpdateFilter, onReset, activeCount }: FilterSidebarProps) {
  const nonAllCategories = CATEGORIES.filter((c) => c !== "All");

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
        <div className="space-y-2">
          {nonAllCategories.map((cat) => (
            <label key={cat} className="flex items-center gap-2.5 cursor-pointer group">
              <div
                onClick={() => onToggleCategory(cat)}
                className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                  filters.categories.includes(cat)
                    ? "bg-ibd-navy border-ibd-navy"
                    : "border-gray-300 group-hover:border-ibd-navy"
                }`}
              >
                {filters.categories.includes(cat) && (
                  <CheckIcon className="w-2.5 h-2.5 text-white" />
                )}
              </div>
              <span
                onClick={() => onToggleCategory(cat)}
                className="font-jaldi text-sm text-gray-600 group-hover:text-ibd-dark transition-colors"
              >
                {cat}
              </span>
              <span className="ml-auto font-jaldi text-xs text-gray-400">
                {PRODUCTS.filter((p) => p.category === cat).length}
              </span>
            </label>
          ))}
        </div>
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

// ─── Product Grid Card ────────────────────────────────────────
function ProductGridCard({ product, index }: { product: Product; index: number }) {
  return (
    <motion.article
      variants={fadeUp}
      custom={index}
      layout
      className="group bg-white rounded-2xl overflow-hidden flex flex-col shadow-[0_2px_12px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_28px_rgba(0,0,0,0.14)] transition-shadow duration-300"
    >
      <div className="relative aspect-4/3 overflow-hidden bg-gray-50">
        {product.badge && (
          <span className="absolute top-3 left-3 z-10 bg-ibd-navy text-white font-jaldi font-bold text-[0.65rem] px-2.5 py-0.5 rounded-full uppercase tracking-wide">
            {product.badge}
          </span>
        )}
        {!product.inStock && (
          <div className="absolute inset-0 bg-white/60 z-10 flex items-center justify-center">
            <span className="bg-gray-800 text-white font-jaldi text-xs px-3 py-1 rounded-full uppercase tracking-wide">
              Out of Stock
            </span>
          </div>
        )}
        <Image
          src={product.image}
          alt={product.name}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
        />
        <div className="absolute bottom-0 inset-x-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300 bg-ibd-navy/90 flex">
          <button className="flex-1 py-2.5 text-white font-jaldi text-xs tracking-wide border-r border-white/20 hover:bg-white/10 transition-colors">
            Quick Add
          </button>
          <button className="px-4 py-2.5 text-white hover:bg-white/10 transition-colors">
            <HeartIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-4 flex flex-col gap-1.5 flex-1">
        <span className="font-jaldi text-[0.7rem] text-ibd-navy uppercase tracking-widest">{product.category}</span>
        <h3 className="font-jaldi font-bold text-[0.95rem] text-ibd-dark leading-snug">{product.name}</h3>
        <div className="flex items-center gap-1.5 mt-0.5">
          <StarRow rating={product.rating} size="sm" />
          <span className="font-jaldi text-xs text-gray-400">({product.reviewCount})</span>
        </div>
        <div className="flex items-center justify-between mt-auto pt-2">
          <span className="font-jaldi font-bold text-ibd-navy text-base">{product.price}</span>
          <button
            disabled={!product.inStock}
            className="text-xs font-jaldi font-bold bg-ibd-light text-ibd-dark px-3 py-1.5 rounded-full hover:bg-ibd-navy hover:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </motion.article>
  );
}

// ─── Product List Card ────────────────────────────────────────
function ProductListCard({ product, index }: { product: Product; index: number }) {
  return (
    <motion.article
      variants={fadeUp}
      custom={index}
      layout
      className="group bg-white rounded-2xl overflow-hidden flex shadow-[0_2px_12px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_28px_rgba(0,0,0,0.14)] transition-shadow duration-300"
    >
      <div className="relative w-44 sm:w-56 shrink-0 overflow-hidden bg-gray-50">
        {product.badge && (
          <span className="absolute top-3 left-3 z-10 bg-ibd-navy text-white font-jaldi font-bold text-[0.65rem] px-2.5 py-0.5 rounded-full uppercase tracking-wide">
            {product.badge}
          </span>
        )}
        {!product.inStock && (
          <div className="absolute inset-0 bg-white/60 z-10 flex items-center justify-center">
            <span className="bg-gray-800 text-white font-jaldi text-xs px-3 py-1 rounded-full">Out of Stock</span>
          </div>
        )}
        <Image
          src={product.image}
          alt={product.name}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="224px"
        />
      </div>
      <div className="flex flex-col flex-1 p-5 gap-2">
        <span className="font-jaldi text-[0.7rem] text-ibd-navy uppercase tracking-widest">{product.category}</span>
        <h3 className="font-jaldi font-bold text-lg text-ibd-dark">{product.name}</h3>
        <div className="flex items-center gap-1.5">
          <StarRow rating={product.rating} />
          <span className="font-jaldi text-xs text-gray-400">({product.reviewCount} reviews)</span>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-1">
          {product.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="font-jaldi text-[0.65rem] text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
              #{tag}
            </span>
          ))}
        </div>
        <div className="flex items-center justify-between mt-auto pt-2">
          <span className="font-jaldi font-bold text-ibd-navy text-xl">{product.price}</span>
          <div className="flex gap-2">
            <button className="p-2 rounded-full border border-gray-200 hover:border-ibd-navy hover:text-ibd-navy transition-all">
              <HeartIcon className="w-4 h-4" />
            </button>
            <button
              disabled={!product.inStock}
              className="font-jaldi font-bold text-sm bg-ibd-navy text-white px-5 py-2 rounded-full hover:bg-ibd-dark transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    </motion.article>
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

// ─── Star Row ─────────────────────────────────────────────────
function StarRow({ rating, size = "md" }: { rating: number; size?: "sm" | "md" }) {
  const sz = size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5";
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg key={s} className={`${sz} ${s <= Math.round(rating) ? "text-amber-400" : "text-gray-200"}`} fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

// ─── Inline SVG Icons ─────────────────────────────────────────
const ic = (d: string) =>
  function Icon({ className }: { className?: string }) {
    return (
      <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
        <path d={d} />
      </svg>
    );
  };

const SearchIcon   = ic("M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z");
const XIcon        = ic("M6 18L18 6M6 6l12 12");
const FilterIcon   = ic("M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z");
const ChevronIcon  = ic("M19 9l-7 7-7-7");
const CheckIcon    = ic("M5 13l4 4L19 7");
const HeartIcon    = ic("M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z");
const ChevronLeftIcon  = ic("M15 18l-6-6 6-6");
const ChevronRightIcon = ic("M9 18l6-6-6-6");

function GridIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
    </svg>
  );
}

function ListIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  );
}