"use client";

import { useState, useEffect } from "react";
import { motion } from "motion/react";

export type ProductVariant = {
  id: string;
  name: string;
  sku: string;
  price: number;
  stockQuantity: number;
  attributes: Record<string, string>;
  isActive: boolean;
  isDefault: boolean;
  images?: { id: string; url: string; altText?: string }[];
};

type VariantSelectorProps = {
  variants: ProductVariant[];
  onVariantChange: (variant: ProductVariant | null) => void;
  className?: string;
};

export default function VariantSelector({
  variants,
  onVariantChange,
  className = "",
}: VariantSelectorProps) {
  // Extract unique attribute names and their possible values
  const attributeGroups = extractAttributeGroups(variants);

  // State for selected attributes
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});

  // Find matching variant based on selected attributes
  const selectedVariant = findMatchingVariant(variants, selectedAttributes);

  // Initialize with default variant on mount
  useEffect(() => {
    const defaultVariant = variants.find((v) => v.isDefault) || variants[0];
    if (defaultVariant) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- picks the default again when the variants change
      setSelectedAttributes(defaultVariant.attributes);
      onVariantChange(defaultVariant);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs for new variants only; onVariantChange may be new on every render
  }, [variants]);

  // Update parent when selected variant changes
  useEffect(() => {
    onVariantChange(selectedVariant || null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reports a new choice only; onVariantChange may be new on every render
  }, [selectedVariant]);

  const handleAttributeSelect = (attributeName: string, value: string) => {
    setSelectedAttributes((prev) => ({
      ...prev,
      [attributeName]: value,
    }));
  };

  // Check if a specific attribute value is available (has stock)
  const isAttributeValueAvailable = (attributeName: string, value: string): boolean => {
    const potentialAttributes = { ...selectedAttributes, [attributeName]: value };
    const matchingVariant = findMatchingVariant(variants, potentialAttributes);
    return matchingVariant ? matchingVariant.stockQuantity > 0 && matchingVariant.isActive : false;
  };

  if (variants.length === 0 || attributeGroups.length === 0) {
    return null;
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {attributeGroups.map((group) => (
        <div key={group.name}>
          <label className="block font-body font-bold text-sm text-ibd-dark mb-2">
            {group.name}
            {selectedAttributes[group.name] && (
              <span className="font-normal text-gray-500 ml-2">
                - {selectedAttributes[group.name]}
              </span>
            )}
          </label>

          {/* Button Group for <= 6 options */}
          {group.values.length <= 6 ? (
            <div className="flex flex-wrap gap-2">
              {group.values.map((value) => {
                const isSelected = selectedAttributes[group.name] === value;
                const isAvailable = isAttributeValueAvailable(group.name, value);

                return (
                  <motion.button
                    key={value}
                    type="button"
                    whileHover={isAvailable ? { scale: 1.05 } : {}}
                    whileTap={isAvailable ? { scale: 0.95 } : {}}
                    onClick={() => isAvailable && handleAttributeSelect(group.name, value)}
                    disabled={!isAvailable}
                    className={`px-4 py-2 rounded-xl font-body text-sm font-bold transition-all border-2 ${
                      isSelected
                        ? "border-ibd-navy bg-ibd-navy text-white"
                        : isAvailable
                          ? "border-gray-200 text-gray-700 hover:border-ibd-navy hover:text-ibd-navy"
                          : "border-gray-200 text-gray-300 cursor-not-allowed line-through"
                    }`}
                  >
                    {value}
                  </motion.button>
                );
              })}
            </div>
          ) : (
            /* Dropdown for > 6 options */
            <select
              value={selectedAttributes[group.name] || ""}
              onChange={(e) => handleAttributeSelect(group.name, e.target.value)}
              className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl font-body text-sm focus:outline-none focus:ring-2 focus:ring-ibd-navy/20 focus:border-ibd-navy"
            >
              <option value="">Select {group.name}</option>
              {group.values.map((value) => {
                const isAvailable = isAttributeValueAvailable(group.name, value);
                return (
                  <option key={value} value={value} disabled={!isAvailable}>
                    {value} {!isAvailable ? "(Out of Stock)" : ""}
                  </option>
                );
              })}
            </select>
          )}
        </div>
      ))}

      {/* Stock Status */}
      {selectedVariant && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center gap-2 p-3 rounded-xl ${
            selectedVariant.stockQuantity > 0
              ? "bg-green-50 border border-green-200"
              : "bg-red-50 border border-red-200"
          }`}
        >
          <svg
            className={`w-4 h-4 ${
              selectedVariant.stockQuantity > 0 ? "text-green-600" : "text-red-600"
            }`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            {selectedVariant.stockQuantity > 0 ? (
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            ) : (
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            )}
          </svg>
          <p
            className={`font-body text-sm font-bold ${
              selectedVariant.stockQuantity > 0 ? "text-green-700" : "text-red-700"
            }`}
          >
            {selectedVariant.stockQuantity > 0
              ? selectedVariant.stockQuantity < 10
                ? `Only ${selectedVariant.stockQuantity} left in stock`
                : "In Stock"
              : "Out of Stock"}
          </p>
        </motion.div>
      )}

      {/* Selected Variant Info */}
      {selectedVariant && (
        <div className="text-xs font-body text-gray-500">SKU: {selectedVariant.sku}</div>
      )}
    </div>
  );
}

// Helper function to extract attribute groups from variants
function extractAttributeGroups(variants: ProductVariant[]): { name: string; values: string[] }[] {
  const attributeMap = new Map<string, Set<string>>();

  variants.forEach((variant) => {
    Object.entries(variant.attributes).forEach(([key, value]) => {
      if (!attributeMap.has(key)) {
        attributeMap.set(key, new Set());
      }
      attributeMap.get(key)!.add(value);
    });
  });

  return Array.from(attributeMap.entries()).map(([name, values]) => ({
    name,
    values: Array.from(values).sort(),
  }));
}

// Helper function to find variant matching selected attributes
function findMatchingVariant(
  variants: ProductVariant[],
  selectedAttributes: Record<string, string>,
): ProductVariant | null {
  return (
    variants.find((variant) => {
      return Object.entries(selectedAttributes).every(
        ([key, value]) => variant.attributes[key] === value,
      );
    }) || null
  );
}
