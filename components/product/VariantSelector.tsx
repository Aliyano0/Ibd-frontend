"use client";

import { Skeleton, SkeletonRegion } from "@/components/ui/skeleton";
import { useState, useEffect } from "react";
import { formatRs } from "@/lib/shipping";
import type { ProductVariant } from "@/types/api";
import { getProductVariants } from "@/app/actions/variants";

interface VariantSelectorProps {
  productId: string;
  onVariantChange?: (variant: ProductVariant | null) => void;
  className?: string;
}

export function VariantSelector({
  productId,
  onVariantChange,
  className = "",
}: VariantSelectorProps) {
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVariants();
  }, [productId]);

  const fetchVariants = async () => {
    try {
      const response = await getProductVariants(productId);

      if (response.success && response.data?.variants) {
        const variantList = response.data.variants;
        setVariants(variantList);

        // Auto-select default variant or first active variant
        const defaultVariant = variantList.find((v: ProductVariant) => v.isDefault && v.isActive);
        const firstActive = variantList.find((v: ProductVariant) => v.isActive);
        const initial = defaultVariant || firstActive || null;

        setSelectedVariant(initial);
        onVariantChange?.(initial);
      }
    } catch (err) {
      console.error("Failed to load variants:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleVariantSelect = (variant: ProductVariant) => {
    setSelectedVariant(variant);
    onVariantChange?.(variant);
  };

  const parseAttributes = (attrs: any) => {
    return typeof attrs === "string" ? JSON.parse(attrs) : attrs || {};
  };

  // Group variants by primary attribute (size, color, etc.)
  const groupedVariants = variants.reduce(
    (acc, variant) => {
      const attrs = parseAttributes(variant.attributes);

      // Determine primary grouping attribute
      const primaryAttr = attrs.size || attrs.color || attrs.bindingType || "default";

      if (!acc[primaryAttr]) {
        acc[primaryAttr] = [];
      }
      acc[primaryAttr].push(variant);
      return acc;
    },
    {} as Record<string, ProductVariant[]>,
  );

  if (loading) {
    return (
      <SkeletonRegion label="Loading options" className={`space-y-3 ${className}`}>
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-10 w-full" />
      </SkeletonRegion>
    );
  }

  if (variants.length === 0) {
    return null;
  }

  return (
    <div className={className}>
      <div className="space-y-4">
        {/* Variant Selection */}
        <div>
          <label
            htmlFor="variantselector-select-variant"
            className="block font-body font-bold text-sm text-gray-700 mb-2"
          >
            Select Variant
          </label>

          {/* Simple dropdown for now (Phase 1 MVP) */}
          <select
            id="variantselector-select-variant"
            value={selectedVariant?.id || ""}
            onChange={(e) => {
              const variant = variants.find((v) => v.id === e.target.value);
              if (variant) handleVariantSelect(variant);
            }}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy"
          >
            {variants
              .filter((v) => v.isActive)
              .map((variant) => {
                const attrs = parseAttributes(variant.attributes);
                const attrStr = Object.entries(attrs)
                  .filter(([_, v]) => v)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(", ");

                return (
                  <option key={variant.id} value={variant.id}>
                    {variant.name} - {formatRs(Number(variant.price))}
                    {attrStr && ` (${attrStr})`}
                    {variant.stockQuantity === 0 && " - Out of Stock"}
                  </option>
                );
              })}
          </select>
        </div>

        {/* Selected Variant Details */}
        {selectedVariant && (
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-body font-bold text-base text-ibd-dark">
                  {formatRs(Number(selectedVariant.price))}
                </p>
                <p className="font-body text-xs text-gray-500">SKU: {selectedVariant.sku}</p>
              </div>

              {/* Stock Status */}
              <div>
                {selectedVariant.stockQuantity > 0 ? (
                  <div className="text-right">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-body font-bold bg-green-50 text-green-700 border border-green-200">
                      In Stock
                    </span>
                    {selectedVariant.stockQuantity <= 10 && (
                      <p className="font-body text-xs text-orange-600 mt-1">
                        Only {selectedVariant.stockQuantity} left!
                      </p>
                    )}
                  </div>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-body font-bold bg-red-50 text-red-700 border border-red-200">
                    Out of Stock
                  </span>
                )}
              </div>
            </div>

            {/* Attributes Display */}
            {(() => {
              const attrs = parseAttributes(selectedVariant.attributes);
              const entries = Object.entries(attrs).filter(([_, v]) => v);

              if (entries.length > 0) {
                return (
                  <div className="pt-2 border-t border-gray-200">
                    <div className="flex flex-wrap gap-2">
                      {entries.map(([key, value]) => (
                        <div
                          key={key}
                          className="inline-flex items-center gap-1.5 text-xs font-body"
                        >
                          <span className="text-gray-500 capitalize">{key}:</span>
                          <span className="text-gray-700 font-bold">{String(value)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }
              return null;
            })()}
          </div>
        )}

        {/* Info Message */}
        {variants.some((v) => !v.isActive) && (
          <p className="font-body text-xs text-gray-400">* Some variants may be unavailable</p>
        )}
      </div>
    </div>
  );
}
