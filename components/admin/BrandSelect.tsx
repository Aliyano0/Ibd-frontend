"use client";

import { useEffect, useState } from "react";
import { getAdminBrands } from "@/app/actions/brands";
import { BRAND_TYPE_LABELS, brandChoices } from "@/lib/brands";
import type { Brand, ProductBrand } from "@/types/api";

interface BrandSelectProps {
  /** The chosen brand's ID, or "" for none */
  value: string;
  onChange: (brandId: string) => void;
  /** The brand saved on the product, which may be hidden */
  current?: ProductBrand | null;
  /** The label style of the form it sits in; the default is the new-product form's */
  labelClassName?: string;
}

/**
 * The product forms' one "Brand / Publisher" field (spec 049). While the brands cannot be loaded the field is off
 * and the choice stays as it was, so saving the form leaves the product's brand alone (`brandPatch`).
 */
export function BrandSelect({
  value,
  onChange,
  current = null,
  labelClassName = "mb-1.5 block font-body text-xs font-bold uppercase tracking-widest text-gray-500",
}: BrandSelectProps) {
  const [brands, setBrands] = useState<Brand[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stale = false;
    getAdminBrands()
      .then((response) => {
        if (stale) return;
        if (response.success && response.data) setBrands(response.data.brands);
        else setFailed(true);
      })
      .catch(() => {
        if (!stale) setFailed(true);
      });
    return () => {
      stale = true;
    };
  }, [attempt]);

  const retry = () => {
    setFailed(false);
    setAttempt((count) => count + 1);
  };

  const groups = brandChoices(brands ?? [], current);
  const ready = brands !== null;

  return (
    <div>
      <label htmlFor="product-brand" className={labelClassName}>
        Brand / Publisher
      </label>
      <select
        id="product-brand"
        value={ready ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        disabled={!ready}
        className="min-h-11 w-full rounded-xl border border-gray-200 bg-white px-3 font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 disabled:bg-gray-100 disabled:text-gray-500"
      >
        {ready ? (
          <option value="">No brand</option>
        ) : (
          <option value="">{failed ? "Not available" : "Loading brands…"}</option>
        )}
        {(["BRAND", "PUBLISHER"] as const).map((type) =>
          groups[type].length > 0 ? (
            <optgroup key={type} label={`${BRAND_TYPE_LABELS[type]}s`}>
              {groups[type].map((choice) => (
                <option key={choice.id} value={choice.id}>
                  {choice.label}
                </option>
              ))}
            </optgroup>
          ) : null,
        )}
      </select>
      {failed && (
        <p role="alert" className="mt-1 font-body text-sm text-red-600">
          Could not load the brands. Saving keeps the product&rsquo;s current brand.{" "}
          <button type="button" onClick={retry} className="font-bold underline">
            Try again
          </button>
        </p>
      )}
    </div>
  );
}
