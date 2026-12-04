"use client";

import { formatRs } from "@/lib/shipping";
import { cardPrice } from "@/lib/variantOptions";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { categoryPath } from "@/lib/collections";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { getProducts } from "@/app/actions/products";
import type { Product, Category } from "@/types/api";

interface SearchModalProps {
  onClose: () => void;
  categories: Category[];
}

export default function SearchModal({ onClose, categories }: SearchModalProps) {
  const [query, setQuery] = useState("");
  // What came back, and for which text: until it matches what is typed, a search is still running
  const [answer, setAnswer] = useState<{ term: string; results: Product[] }>({
    term: "",
    results: [],
  });
  const term = query.trim();
  const searching = term.length > 1 && answer.term !== term;
  const { results } = answer;
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // Autofocus on open
  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, []);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  // Too short to search: the earlier results go with the text that found them
  const changeQuery = (value: string) => {
    setQuery(value);
    if (value.trim().length <= 1) setAnswer({ term: "", results: [] });
  };

  // Debounced search
  useEffect(() => {
    if (term.length <= 1) return;
    let superseded = false; // a newer text was typed; its answer is the one that counts

    const timeoutId = setTimeout(async () => {
      let found: Product[] = [];
      try {
        const response = await getProducts({ search: term, limit: 6 });
        if (response.success && response.data) found = response.data.products;
      } catch (error) {
        console.error("Search failed:", error);
      }
      if (!superseded) setAnswer({ term, results: found });
    }, 300); // 300ms debounce

    return () => {
      superseded = true;
      clearTimeout(timeoutId);
    };
  }, [term]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!query.trim()) return;
    router.push(`/products?search=${encodeURIComponent(query.trim())}`);
    onClose();
  };

  const handleResultClick = () => onClose();

  return (
    <>
      {/* Backdrop */}
      <motion.div
        key="search-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/40 z-50"
      />

      {/* Panel */}
      <motion.div
        key="search-panel"
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -16 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        className="fixed top-0 left-0 right-0 z-50 bg-white shadow-2xl"
      >
        {/* Search input row */}
        <form
          onSubmit={handleSubmit}
          className="max-w-300 mx-auto px-6 h-16 flex items-center gap-4"
        >
          <SearchIcon className="w-5 h-5 text-gray-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => changeQuery(e.target.value)}
            placeholder="Search products, categories, tags…"
            aria-label="Search products"
            className="flex-1 font-body text-base text-ibd-dark placeholder:text-gray-400 bg-transparent border-none outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => changeQuery("")}
              aria-label="Clear search"
              className="text-gray-400 hover:text-gray-600 transition-colors shrink-0"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="font-body text-sm text-gray-500 hover:text-ibd-dark transition-colors shrink-0"
          >
            Cancel
          </button>
        </form>

        {/* Results dropdown */}
        <AnimatePresence>
          {(results.length > 0 || term.length > 1) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="border-t border-gray-100 overflow-hidden max-h-105 overflow-y-auto"
            >
              <div className="max-w-300 mx-auto px-6 py-3">
                {results.length > 0 ? (
                  <>
                    {searching ? (
                      <Searching className="mb-3" />
                    ) : (
                      <p className="font-body text-xs text-gray-400 uppercase tracking-widest mb-3">
                        {results.length} result{results.length !== 1 ? "s" : ""} for &ldquo;{query}
                        &rdquo;
                      </p>
                    )}
                    <div className="space-y-1">
                      {results.map((product) => (
                        <Link
                          key={product.id}
                          href={`/product/${product.slug}`}
                          onClick={handleResultClick}
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-ibd-cream transition-colors group"
                        >
                          <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={product.images?.[0]?.url || "/placeholder-product.svg"}
                              alt={product.images?.[0]?.altText || product.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-body font-bold text-sm text-ibd-dark group-hover:text-ibd-navy transition-colors truncate">
                              {product.name}
                            </p>
                            <p className="font-body text-xs text-gray-400">
                              {typeof product.categories[0].category.name === "string"
                                ? product.categories[0].category.name
                                : product.categories[0]?.category?.name || "Uncategorized"}
                            </p>
                          </div>
                          <p className="font-body font-bold text-sm text-ibd-navy shrink-0">
                            {cardPrice(product).from && (
                              <span className="font-normal text-xs text-gray-500 mr-1">From</span>
                            )}
                            {formatRs(cardPrice(product).amount)}
                          </p>
                        </Link>
                      ))}
                    </div>
                    {/* View all results link */}
                    <Link
                      href={`/products?search=${encodeURIComponent(query.trim())}`}
                      onClick={handleResultClick}
                      className="flex items-center justify-center gap-2 mt-3 py-2.5 font-body font-bold text-sm text-ibd-navy border border-ibd-navy/20 rounded-xl hover:bg-ibd-navy hover:text-white transition-all"
                    >
                      View all results for &ldquo;{query}&rdquo;
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                        />
                      </svg>
                    </Link>
                  </>
                ) : searching ? (
                  <Searching className="justify-center py-8" />
                ) : (
                  <div className="py-8 text-center">
                    <p className="font-body text-sm text-gray-400">
                      No results found for &ldquo;{query}&rdquo;
                    </p>
                    <p className="font-body text-xs text-gray-300 mt-1">
                      Try a different keyword or browse by category.
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty state — quick links */}
        {query.trim().length <= 1 && (
          <div className="border-t border-gray-100 max-w-300 mx-auto px-6 py-4">
            <p className="font-body text-xs text-gray-400 uppercase tracking-widest mb-3">
              Browse Categories
            </p>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={categoryPath(cat.name)}
                  onClick={handleResultClick}
                  className="font-body font-bold text-xs px-3 py-1.5 bg-gray-100 text-gray-600 rounded-full hover:bg-ibd-navy hover:text-white transition-all"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </>
  );
}

function Searching({ className }: { className: string }) {
  return (
    <p
      role="status"
      className={`flex items-center gap-2 font-body text-xs text-gray-400 uppercase tracking-widest ${className}`}
    >
      <span className="size-3 animate-spin rounded-full border-2 border-gray-300 border-t-ibd-navy" />
      Searching…
    </p>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  );
}
