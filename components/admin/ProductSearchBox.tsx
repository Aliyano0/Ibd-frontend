"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { searchStaffCatalogue } from "@/app/actions/manualOrders";
import { formatRs } from "@/lib/shipping";
import type { Product } from "@/types/api";

/**
 * Search the staff catalogue by name or SKU and pick a product. Used by the manual order form (spec 051 §1) and quick
 * review links (spec 074 §5). The box empties after a pick; when `onPick` fails it stays, with `pickError`.
 */
export default function ProductSearchBox({
  id,
  onPick,
  pickError = "Could not add that product.",
  note,
  isDisabled,
}: {
  id: string;
  onPick: (product: Product) => Promise<void> | void;
  pickError?: string;
  /** The text at the end of a result, such as its stock */
  note: (product: Product) => string;
  isDisabled?: (product: Product) => boolean;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const [searchError, setSearchError] = useState("");
  const requestId = useRef(0);

  // Search as the staff member types, but never on every keystroke.
  useEffect(() => {
    const trimmed = query.trim();
    const id = ++requestId.current;

    const timer = setTimeout(
      () => {
        if (id !== requestId.current) return;

        if (trimmed.length < 2) {
          setResults([]);
          setSearching(false);
          setSearchError("");
          return;
        }

        setSearching(true);
        void (async () => {
          try {
            const response = await searchStaffCatalogue(trimmed);
            if (id !== requestId.current) return;
            if (response.success && response.data) {
              setResults(response.data.products);
              setSearchError("");
            } else {
              setResults([]);
              setSearchError(response.message || "Could not search the catalogue.");
            }
          } catch {
            if (id === requestId.current) {
              setResults([]);
              setSearchError("Could not search the catalogue.");
            }
          } finally {
            if (id === requestId.current) setSearching(false);
          }
        })();
      },
      trimmed.length < 2 ? 0 : 300,
    );

    return () => clearTimeout(timer);
  }, [query]);

  const pick = async (product: Product) => {
    setAdding(product.id);
    try {
      await onPick(product);
      setQuery("");
      setResults([]);
    } catch {
      setSearchError(pickError);
    } finally {
      setAdding(null);
    }
  };

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        Search products
      </label>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
        aria-hidden="true"
      />
      <input
        id={id}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search by name or SKU…"
        autoComplete="off"
        className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-10 font-body text-sm outline-none transition focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20"
      />
      {query && (
        <button
          type="button"
          onClick={() => setQuery("")}
          aria-label="Clear product search"
          className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}

      {(searching || results.length > 0 || searchError || query.trim().length >= 2) && (
        <div className="absolute z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-lg">
          {searching && <p className="px-4 py-3 font-body text-sm text-gray-500">Searching…</p>}
          {!searching && searchError && (
            <p className="px-4 py-3 font-body text-sm text-red-600">{searchError}</p>
          )}
          {!searching && !searchError && results.length === 0 && query.trim().length >= 2 && (
            <p className="px-4 py-3 font-body text-sm text-gray-500">No products found.</p>
          )}
          {!searching &&
            results.map((product) => {
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => void pick(product)}
                  disabled={adding === product.id || isDisabled?.(product)}
                  className="flex w-full items-center gap-3 border-b border-gray-50 px-4 py-3 text-left transition last:border-b-0 hover:bg-ibd-cream/50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-body text-sm font-bold text-ibd-dark">
                      {product.name}
                    </span>
                    <span className="font-body text-xs text-gray-500">
                      {product.sku} · {formatRs(product.price)}
                      {product.hasVariants ? " · options" : ""}
                    </span>
                    {product.isActive === false && (
                      <span className="ml-2 inline-block rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-body text-[10px] font-bold text-amber-800">
                        HIDDEN
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 font-body text-xs font-bold text-gray-500">
                    {note(product)}
                  </span>
                </button>
              );
            })}
        </div>
      )}
    </div>
  );
}
