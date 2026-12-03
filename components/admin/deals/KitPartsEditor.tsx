"use client";

import { useEffect, useRef, useState } from "react";
import { searchProducts } from "@/app/actions/products";
import { formatPrice } from "@/lib/currency";
import { MAX_KIT_PARTS, MAX_PART_QUANTITY, type PartDraft, type PartMode } from "@/lib/kits";
import type { Product, ProductVariant } from "@/types/api";
import { Field, inputClass, labelClass } from "./ui";

/** What is known about a product's options: not asked yet or loading (undefined), loaded, or failed. */
export type ProductOptions = ProductVariant[] | "error" | undefined;

const activeOptions = (options: ProductOptions): ProductVariant[] =>
  Array.isArray(options) ? options.filter((o) => o.isActive !== false) : [];

/** True/false once the product's options are loaded, null while they are not (a failed load counts as loading). */
export function hasActiveOptions(options: ProductOptions): boolean | null {
  return Array.isArray(options) ? activeOptions(options).length > 0 : null;
}

/**
 * The products a kit holds (frontend spec 054 FE 5): search to add, a quantity per product, and for a product with
 * options either one fixed option or "the shopper chooses". The kit price is the same whichever option is chosen.
 */
export function KitPartsEditor({
  rows,
  options,
  onChange,
  onAdd,
}: {
  rows: PartDraft[];
  options: Record<string, ProductOptions>;
  onChange: (rows: PartDraft[]) => void;
  /** A product was picked from the search; the form adds the row and starts loading its options */
  onAdd: (product: Pick<Product, "id" | "name">) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const searchActive = query.trim().length >= 2;
  const shown = searchActive ? results : [];
  const inKit = new Set(rows.map((r) => r.productId));
  const lastSearch = useRef(0);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) return;
    const ticket = ++lastSearch.current;
    const timer = setTimeout(() => {
      setSearching(true);
      searchProducts(text, 1, 8)
        .then((answer) => {
          if (ticket !== lastSearch.current) return;
          if (answer.success && answer.data) {
            setResults(answer.data.products);
            setSearchError("");
          } else {
            setResults([]);
            setSearchError(answer.message || "Search failed.");
          }
        })
        .catch(() => ticket === lastSearch.current && setSearchError("Search failed."))
        .finally(() => ticket === lastSearch.current && setSearching(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const patch = (key: string, change: Partial<PartDraft>) =>
    onChange(rows.map((r) => (r.key === key ? { ...r, ...change } : r)));

  return (
    <div className="space-y-4">
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 p-4 text-center font-body text-sm text-gray-500">
          No products yet. Search below and add the products this kit contains.
        </p>
      ) : (
        <ul className="space-y-3">
          {rows.map((row, i) => {
            const loaded = options[row.productId];
            const active = activeOptions(loaded);
            const withOptions = hasActiveOptions(loaded);
            return (
              <li key={row.key} className="space-y-3 rounded-xl border border-gray-100 p-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 break-words font-body text-sm font-bold text-ibd-dark">
                    {row.productName}
                  </p>
                  <button
                    type="button"
                    onClick={() => onChange(rows.filter((r) => r.key !== row.key))}
                    aria-label={`Remove ${row.productName} from the kit`}
                    className="min-h-11 shrink-0 rounded-lg px-3 font-body text-sm font-bold text-red-600 hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
                  <Field label="Quantity" htmlFor={`kit-qty-${i}`}>
                    <input
                      id={`kit-qty-${i}`}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={MAX_PART_QUANTITY}
                      step={1}
                      value={row.quantity}
                      onChange={(e) => patch(row.key, { quantity: e.target.value })}
                      className={inputClass}
                    />
                  </Field>

                  <div>
                    {loaded === undefined && (
                      <p className="font-body text-xs text-gray-500">Loading options…</p>
                    )}
                    {loaded === "error" && (
                      <p role="alert" className="font-body text-xs text-red-600">
                        Could not load this product&apos;s options. Remove it and add it again.
                      </p>
                    )}
                    {withOptions === false && (
                      <p className="font-body text-xs text-gray-500">
                        This product has no options, so the kit holds the product itself.
                      </p>
                    )}
                    {withOptions === true && (
                      <fieldset>
                        <legend className={labelClass}>Option</legend>
                        <div className="space-y-2">
                          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-body text-sm text-gray-800">
                            <input
                              type="radio"
                              name={`kit-mode-${row.key}`}
                              checked={row.mode === "chosen"}
                              onChange={() => patch(row.key, { mode: "chosen" as PartMode })}
                              className="h-4 w-4"
                            />
                            The shopper chooses ({active.length}{" "}
                            {active.length === 1 ? "option" : "options"})
                          </label>
                          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-body text-sm text-gray-800">
                            <input
                              type="radio"
                              name={`kit-mode-${row.key}`}
                              checked={row.mode === "fixed"}
                              onChange={() =>
                                patch(row.key, {
                                  mode: "fixed" as PartMode,
                                  variantId: row.variantId || active[0]?.id || "",
                                })
                              }
                              className="h-4 w-4"
                            />
                            One fixed option
                          </label>
                          {row.mode === "fixed" && (
                            <select
                              aria-label={`Fixed option for ${row.productName}`}
                              value={row.variantId}
                              onChange={(e) => patch(row.key, { variantId: e.target.value })}
                              className={inputClass}
                            >
                              {active.map((o) => (
                                <option key={o.id} value={o.id}>
                                  {o.name} · {formatPrice(o.price)}
                                </option>
                              ))}
                              {row.variantId && !active.some((o) => o.id === row.variantId) && (
                                <option value={row.variantId}>(option no longer active)</option>
                              )}
                            </select>
                          )}
                        </div>
                      </fieldset>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div>
        <label htmlFor="kit-part-search" className={labelClass}>
          Add a product
        </label>
        <input
          id="kit-part-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={rows.length >= MAX_KIT_PARTS}
          placeholder={
            rows.length >= MAX_KIT_PARTS
              ? `A kit holds at most ${MAX_KIT_PARTS} products`
              : "Search products by name"
          }
          className={inputClass}
        />
        {searchActive && searching && (
          <p className="mt-2 font-body text-xs text-gray-500">Searching…</p>
        )}
        {searchActive && searchError && (
          <p role="alert" className="mt-2 font-body text-xs text-red-600">
            {searchError}
          </p>
        )}
        {searchActive && !searching && !searchError && shown.length === 0 && (
          <p className="mt-2 font-body text-xs text-gray-500">No products found.</p>
        )}
        {shown.length > 0 && (
          <ul className="mt-2 divide-y divide-gray-100 rounded-xl border border-gray-200">
            {shown.map((product) => {
              const added = inKit.has(product.id);
              return (
                <li key={product.id} className="flex items-center gap-3 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-body text-sm text-gray-800">{product.name}</p>
                    <p className="font-body text-xs text-gray-500">{formatPrice(product.price)}</p>
                  </div>
                  <button
                    type="button"
                    disabled={added}
                    onClick={() => {
                      onAdd(product);
                      setQuery("");
                    }}
                    className="min-h-11 shrink-0 rounded-lg px-3 font-body text-sm font-bold text-ibd-navy hover:bg-ibd-cream disabled:text-gray-400 disabled:hover:bg-transparent"
                  >
                    {added ? "Added" : "Add"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
