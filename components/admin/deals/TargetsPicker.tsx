"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import CategorySelector from "@/components/admin/CategorySelector";
import { getAdminBrands } from "@/app/actions/brands";
import { getCategoryTreeView, getProductById, searchProducts } from "@/app/actions/products";
import { formatPrice } from "@/lib/currency";
import type { Brand, Category, Product } from "@/types/api";
import type { SaleTargets } from "@/types/deals";
import { inputClass, labelClass } from "./ui";

/**
 * What a sale reaches: categories (with their subcategories), brands and single products (frontend spec 054 FE 1).
 * Any mix; at least one is required, which the form checks.
 */
export function TargetsPicker({
  value,
  onChange,
}: {
  value: SaleTargets;
  onChange: (next: SaleTargets) => void;
}) {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [brands, setBrands] = useState<Brand[] | null>(null);
  const [loadError, setLoadError] = useState("");

  const [productNames, setProductNames] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  const products = useMemo(() => value.products ?? [], [value.products]);
  // Short queries show nothing; the last answer is simply not displayed.
  const searchActive = query.trim().length >= 2;
  const shownResults = searchActive ? results : [];
  const selectedCategories = value.categories ?? [];
  const selectedBrands = value.brands ?? [];

  useEffect(() => {
    let stale = false;
    Promise.all([getCategoryTreeView(), getAdminBrands()])
      .then(([cats, brandList]) => {
        if (stale) return;
        if (cats.success && cats.data) setCategories(cats.data.categories);
        else setLoadError(cats.message || "Could not load categories.");
        if (brandList.success && brandList.data) setBrands(brandList.data.brands);
        else setLoadError((prev) => prev || brandList.message || "Could not load brands.");
      })
      .catch(() => !stale && setLoadError("Could not load categories and brands."));
    return () => {
      stale = true;
    };
  }, []);

  // Names for products already chosen (editing a saved sale only has their ids).
  const asked = useRef(new Set<string>());
  useEffect(() => {
    const missing = products.filter((id) => !productNames[id] && !asked.current.has(id));
    if (missing.length === 0) return;
    missing.forEach((id) => asked.current.add(id));
    Promise.all(missing.map((id) => getProductById(id)))
      .then((answers) => {
        setProductNames((prev) => {
          const next = { ...prev };
          answers.forEach((answer, i) => {
            const id = missing[i] as string;
            next[id] =
              answer.success && answer.data ? answer.data.name : "Product no longer listed";
          });
          return next;
        });
      })
      // No answer: the names are asked for again at the next change
      .catch(() => missing.forEach((id) => asked.current.delete(id)));
  }, [products, productNames]);

  // Search as the admin types, after a short pause.
  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) return;
    let stale = false;
    const timer = setTimeout(() => {
      setSearching(true);
      searchProducts(text, 1, 8)
        .then((answer) => {
          if (stale) return;
          if (answer.success && answer.data) {
            setResults(answer.data.products);
            setSearchError("");
          } else {
            setResults([]);
            setSearchError(answer.message || "Search failed.");
          }
        })
        .catch(() => !stale && setSearchError("Search failed."))
        .finally(() => !stale && setSearching(false));
    }, 300);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [query]);

  const toggle = (key: keyof SaleTargets, id: string) => {
    const current = value[key] ?? [];
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    onChange({ ...value, [key]: next });
  };

  const addProduct = (product: Product) => {
    setProductNames((prev) => ({ ...prev, [product.id]: product.name }));
    if (!products.includes(product.id)) onChange({ ...value, products: [...products, product.id] });
  };

  return (
    <div className="space-y-6">
      {loadError && (
        <p role="alert" className="font-body text-sm text-red-600">
          {loadError}
        </p>
      )}

      <section aria-labelledby="targets-categories">
        <h3 id="targets-categories" className={labelClass}>
          Categories{selectedCategories.length > 0 && ` (${selectedCategories.length})`}
        </h3>
        <p className="mb-2 font-body text-xs text-gray-500">
          A category includes everything in its subcategories.
        </p>
        <CategorySelector
          categories={categories ?? []}
          selectedIds={selectedCategories}
          onToggle={(id) => toggle("categories", id)}
          loading={categories === null && !loadError}
        />
      </section>

      <section aria-labelledby="targets-brands">
        <h3 id="targets-brands" className={labelClass}>
          Brands{selectedBrands.length > 0 && ` (${selectedBrands.length})`}
        </h3>
        {brands === null ? (
          <p className="font-body text-sm text-gray-500">{loadError ? "" : "Loading brands…"}</p>
        ) : brands.length === 0 ? (
          <p className="font-body text-sm text-gray-500">No brands yet.</p>
        ) : (
          <ul className="max-h-56 divide-y divide-gray-100 overflow-y-auto rounded-xl border border-gray-200">
            {brands.map((brand) => (
              <li key={brand.id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 hover:bg-gray-50">
                  <input
                    type="checkbox"
                    checked={selectedBrands.includes(brand.id)}
                    onChange={() => toggle("brands", brand.id)}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <span className="min-w-0 flex-1 truncate font-body text-sm text-gray-800">
                    {brand.name}
                  </span>
                  <span className="shrink-0 font-body text-xs text-gray-500">
                    {brand.isActive
                      ? `${brand.productCount} ${brand.productCount === 1 ? "product" : "products"}`
                      : "Hidden"}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="targets-products">
        <h3 id="targets-products" className={labelClass}>
          Single products{products.length > 0 && ` (${products.length})`}
        </h3>
        {products.length > 0 && (
          <ul className="mb-3 flex flex-wrap gap-2">
            {products.map((id) => (
              <li
                key={id}
                className="flex max-w-full items-center gap-1 rounded-full bg-ibd-cream py-1 pl-3 pr-1 font-body text-xs text-ibd-dark"
              >
                <span className="truncate">{productNames[id] ?? "Loading…"}</span>
                <button
                  type="button"
                  onClick={() => toggle("products", id)}
                  aria-label={`Remove ${productNames[id] ?? "product"}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-white"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products by name to add"
          aria-label="Search products to add"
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
        {searchActive && !searching && !searchError && shownResults.length === 0 && (
          <p className="mt-2 font-body text-xs text-gray-500">No products found.</p>
        )}
        {shownResults.length > 0 && (
          <ul className="mt-2 divide-y divide-gray-100 rounded-xl border border-gray-200">
            {shownResults.map((product) => {
              const added = products.includes(product.id);
              return (
                <li key={product.id} className="flex items-center gap-3 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-body text-sm text-gray-800">{product.name}</p>
                    <p className="font-body text-xs text-gray-500">{formatPrice(product.price)}</p>
                  </div>
                  <button
                    type="button"
                    disabled={added}
                    onClick={() => addProduct(product)}
                    className="min-h-11 shrink-0 rounded-lg px-3 font-body text-sm font-bold text-ibd-navy hover:bg-ibd-cream disabled:text-gray-400 disabled:hover:bg-transparent"
                  >
                    {added ? "Added" : "Add"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
