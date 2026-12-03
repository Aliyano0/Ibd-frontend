"use client";

import { useEffect, useRef, useState } from "react";
import { Gift, Minus, Plus, Search, X } from "lucide-react";
import { getProductVariants } from "@/app/actions/variants";
import { searchStaffCatalogue } from "@/app/actions/manualOrders";
import { formatRs } from "@/lib/shipping";
import { GIFT_MESSAGE_MAX, cleanGiftMessage } from "@/lib/giftWrap";
import {
  cataloguePriceFor,
  itemLabel,
  isHandPriced,
  stockFor,
  toAmount,
  type ManualDraftItem,
} from "@/lib/manualOrder";
import type { Product } from "@/types/api";
import type { QuoteLine } from "@/types/quote";

/**
 * The item section of the manual-order form (spec 051 §1): search the staff catalogue, add a
 * product (with its size/colour where it has one), then set quantity, price, gift wrap.
 * Admins may override a line's price; moderators cannot see the control at all.
 */
export default function ItemPicker({
  items,
  onChange,
  isAdmin,
  giftWrapEnabled,
  giftWrapFee,
  errors,
  quoteLines,
  hasKits,
}: {
  items: ManualDraftItem[];
  onChange: (items: ManualDraftItem[]) => void;
  isAdmin: boolean;
  giftWrapEnabled: boolean;
  giftWrapFee: number;
  errors: Record<string, string>;
  /** The server's price for each line it priced, by the form's item key (spec 054 FE 5c) */
  quoteLines: Record<string, QuoteLine>;
  /** The form also holds kits, so "no items yet" is not an empty form */
  hasKits: boolean;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const [searchError, setSearchError] = useState("");
  const requestId = useRef(0);
  // The newest list of lines. Adding a product waits for its options to load; staff may edit another line meanwhile,
  // so the add must build on the list as it is when the load finishes, not as it was when the product was clicked.
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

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

  const updateItem = (key: string, patch: Partial<ManualDraftItem>) => {
    onChange(items.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  };

  const removeItem = (key: string) => {
    onChange(items.filter((item) => item.key !== key));
  };

  const addProduct = async (product: Product) => {
    setAdding(product.id);
    try {
      // The list summary only carries active prices; the picker needs every option, including
      // hidden ones, so a line is always built from the full staff variant read.
      const variantsResponse = await getProductVariants(product.id, { admin: true });
      const variants =
        variantsResponse.success && variantsResponse.data ? variantsResponse.data.variants : [];
      const chosen =
        variants.find((variant) => variant.isActive !== false && variant.stockQuantity > 0) ??
        variants.find((variant) => variant.stockQuantity > 0) ??
        variants[0];
      const unitPrice = toAmount(chosen?.price ?? product.price);
      const key = `${product.id}:${chosen?.id ?? "base"}`;

      const current = itemsRef.current;
      const existing = current.find((item) => item.key === key);
      if (existing) {
        const stock = stockFor(existing);
        onChange(
          current.map((item) =>
            item.key === existing.key
              ? { ...item, quantity: Math.min(existing.quantity + 1, Math.max(stock, 1)) }
              : item,
          ),
        );
      } else {
        onChange([
          ...current,
          {
            key,
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            productPrice: toAmount(product.price),
            productStock: product.stockQuantity,
            isActive: product.isActive !== false,
            giftWrapAvailable: product.giftWrapAvailable !== false,
            variants,
            variantId: chosen?.id ?? null,
            quantity: 1,
            priceOverride: false,
            unitPrice,
            giftWrap: false,
            giftMessage: "",
          },
        ]);
      }
      setQuery("");
      setResults([]);
    } catch {
      setSearchError("Could not load that product's options.");
    } finally {
      setAdding(null);
    }
  };

  const chooseVariant = (item: ManualDraftItem, variantId: string) => {
    const variant = item.variants.find((option) => option.id === variantId);
    updateItem(item.key, {
      variantId: variantId || null,
      // A price the admin typed stays; otherwise follow the chosen option's catalogue price.
      unitPrice: item.priceOverride
        ? item.unitPrice
        : toAmount(variant?.price ?? item.productPrice),
    });
  };

  return (
    <section aria-labelledby="manual-items-heading" className="space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="manual-items-heading" className="font-heading text-lg text-ibd-dark">
          Items
        </h2>
        <span className="font-body text-xs text-gray-400">
          {items.length} {items.length === 1 ? "line" : "lines"}
        </span>
      </div>

      {/* Search */}
      <div className="relative">
        <label htmlFor="manual-product-search" className="sr-only">
          Search products
        </label>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
          aria-hidden="true"
        />
        <input
          id="manual-product-search"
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
                // The list answer has no option list (only the variant read does), so a base stock of 0
                // may just mean "stock lives on the sizes". Never block adding; the line checks the
                // chosen option's stock and the form refuses an impossible quantity.
                const stockUnknown = product.stockQuantity <= 0;
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => void addProduct(product)}
                    disabled={adding === product.id}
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
                      {stockUnknown ? "Check stock" : `${product.stockQuantity} in stock`}
                    </span>
                  </button>
                );
              })}
          </div>
        )}
      </div>

      {errors.items && <p className="font-body text-xs text-red-600">{errors.items}</p>}

      {/* Lines */}
      {items.length === 0 ? (
        hasKits ? null : (
          <p className="rounded-xl border border-dashed border-gray-200 px-4 py-6 text-center font-body text-sm text-gray-500">
            Search above to add the first item.
          </p>
        )
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const stock = stockFor(item);
            const catalogue = cataloguePriceFor(item);
            const canWrap = giftWrapEnabled && item.giftWrapAvailable;
            // What the server charges: a sale or quantity price, once its answer for these exact lines is here.
            const priced = isHandPriced(item, isAdmin) ? undefined : quoteLines[item.key];
            const deal =
              priced && priced.dealType && priced.savingsPerUnit > 0 ? priced : undefined;
            return (
              <li key={item.key} className="rounded-xl border border-gray-200 bg-white p-3 sm:p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-body text-sm font-bold text-ibd-dark">{itemLabel(item)}</p>
                    <p className="font-body text-xs text-gray-500">
                      {item.sku}
                      {!item.isActive && (
                        <span className="ml-2 inline-block rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          HIDDEN
                        </span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.key)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Remove ${item.productName}`}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {item.variants.length > 0 && (
                  <div className="mt-3">
                    <label
                      htmlFor={`variant-${item.key}`}
                      className="mb-1 block font-body text-xs font-semibold text-gray-600"
                    >
                      Size / colour
                    </label>
                    <select
                      id={`variant-${item.key}`}
                      value={item.variantId ?? ""}
                      onChange={(event) => chooseVariant(item, event.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 font-body text-sm outline-none focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20"
                    >
                      <option value="">Choose an option…</option>
                      {item.variants.map((variant) => (
                        <option key={variant.id} value={variant.id}>
                          {variant.name} — {formatRs(variant.price)} ({variant.stockQuantity} in
                          stock)
                          {variant.isActive === false ? " · hidden" : ""}
                        </option>
                      ))}
                    </select>
                    {errors[`item.${item.key}.variant`] && (
                      <p className="mt-1 font-body text-xs text-red-600">
                        {errors[`item.${item.key}.variant`]}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Quantity */}
                  <div>
                    <span className="mb-1 block font-body text-xs font-semibold text-gray-600">
                      Quantity
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(item.key, {
                            quantity: Math.max(1, item.quantity - 1),
                          })
                        }
                        disabled={item.quantity <= 1}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={Math.max(stock, 1)}
                        value={item.quantity}
                        onChange={(event) =>
                          updateItem(item.key, {
                            quantity: Math.min(
                              Math.max(1, Number(event.target.value) || 1),
                              Math.max(stock, 1),
                            ),
                          })
                        }
                        aria-label={`Quantity for ${item.productName}`}
                        className="h-10 min-w-0 flex-1 rounded-lg border border-gray-200 px-3 text-center font-body text-sm outline-none focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(item.key, {
                            quantity: Math.min(item.quantity + 1, Math.max(stock, 1)),
                          })
                        }
                        disabled={item.quantity >= stock}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="mt-1 font-body text-[11px] text-gray-500">
                      {stock > 0 ? `${stock} in stock` : "Out of stock"}
                    </p>
                    {errors[`item.${item.key}.quantity`] && (
                      <p className="mt-1 font-body text-xs text-red-600">
                        {errors[`item.${item.key}.quantity`]}
                      </p>
                    )}
                  </div>

                  {/* Price */}
                  <div>
                    <span className="mb-1 block font-body text-xs font-semibold text-gray-600">
                      Unit price
                    </span>
                    {isAdmin ? (
                      <>
                        <label className="flex min-h-10 cursor-pointer items-center gap-2 font-body text-xs text-gray-700">
                          <input
                            type="checkbox"
                            checked={item.priceOverride}
                            onChange={(event) =>
                              updateItem(item.key, {
                                priceOverride: event.target.checked,
                                unitPrice: event.target.checked ? item.unitPrice : catalogue,
                              })
                            }
                            className="h-4 w-4 rounded border-gray-300 text-ibd-navy focus:ring-ibd-navy"
                          />
                          Override price for this order
                        </label>
                        {item.priceOverride && (
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              inputMode="decimal"
                              min={0}
                              step="0.01"
                              value={item.unitPrice}
                              onChange={(event) =>
                                updateItem(item.key, {
                                  unitPrice: Math.max(0, Number(event.target.value) || 0),
                                })
                              }
                              aria-label={`Unit price for ${item.productName}`}
                              className="h-10 min-w-0 flex-1 rounded-lg border border-gray-200 px-3 font-body text-sm outline-none focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateItem(item.key, {
                                  priceOverride: false,
                                  unitPrice: catalogue,
                                })
                              }
                              className="h-10 shrink-0 rounded-lg border border-gray-200 px-3 font-body text-xs font-bold text-gray-600 hover:bg-gray-50"
                            >
                              Reset
                            </button>
                          </div>
                        )}
                        <p className="mt-1 font-body text-[11px] text-gray-500">
                          Catalogue {formatRs(catalogue)}
                        </p>
                      </>
                    ) : (
                      <p className="font-body text-sm font-bold text-ibd-dark">
                        {formatRs(priced?.unitPrice ?? catalogue)}
                        {deal && (
                          <span className="ml-2 font-normal text-gray-400 line-through">
                            {formatRs(deal.regularUnitPrice)}
                          </span>
                        )}
                      </p>
                    )}
                    {deal && (
                      <p className="mt-1 font-body text-[11px] font-semibold text-green-700">
                        {deal.dealName ?? "Deal price"}: {formatRs(deal.unitPrice)} each, saves{" "}
                        {formatRs(deal.savingsPerUnit * deal.quantity)}
                      </p>
                    )}
                    {errors[`item.${item.key}.price`] && (
                      <p className="mt-1 font-body text-xs text-red-600">
                        {errors[`item.${item.key}.price`]}
                      </p>
                    )}
                  </div>
                </div>

                {/* Gift wrap */}
                {canWrap && (
                  <div className="mt-3 rounded-lg bg-ibd-cream/40 p-3">
                    <label className="flex min-h-9 cursor-pointer items-center gap-2 font-body text-xs font-semibold text-ibd-dark">
                      <input
                        type="checkbox"
                        checked={item.giftWrap}
                        onChange={(event) =>
                          updateItem(item.key, {
                            giftWrap: event.target.checked,
                            giftMessage: event.target.checked ? item.giftMessage : "",
                          })
                        }
                        className="h-4 w-4 rounded border-gray-300 text-ibd-navy focus:ring-ibd-navy"
                      />
                      <Gift className="h-4 w-4 text-amber-700" aria-hidden="true" />
                      Gift wrap this line (+{formatRs(giftWrapFee)})
                    </label>
                    {item.giftWrap && (
                      <div className="mt-2">
                        <label
                          htmlFor={`gift-message-${item.key}`}
                          className="mb-1 block font-body text-[11px] font-semibold text-gray-600"
                        >
                          Gift message (optional)
                        </label>
                        <input
                          id={`gift-message-${item.key}`}
                          type="text"
                          maxLength={GIFT_MESSAGE_MAX}
                          value={item.giftMessage}
                          onChange={(event) =>
                            updateItem(item.key, {
                              giftMessage: cleanGiftMessage(event.target.value),
                            })
                          }
                          className="w-full rounded-lg border border-gray-200 px-3 py-2 font-body text-sm outline-none focus:border-ibd-navy focus:ring-2 focus:ring-ibd-navy/20"
                        />
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
