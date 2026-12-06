import { useEffect, useMemo, useState } from "react";
import type { ProductVariant } from "@/types/api";
import { parseVariantAttributes } from "@/lib/variantOptions";

/** The chosen value of each attribute, e.g. `{ color: "Red", size: "A4" }`. */
export interface VariantAttribute {
  [key: string]: string;
}

/** Every value that can be chosen, by attribute: `colors` and `sizes` are always there, others by their own name. */
export interface AvailableAttributes {
  colors: string[];
  sizes: string[];
  [key: string]: string[];
}

/**
 * Choosing a size, a colour or another option of a product (spec 058 F3). The product page and the quick view did
 * this word for word; this is the one copy.
 *
 * - The starting option is the shopper's saved choice for this product, else the default option, else the first
 *   with stock, else the first active one. An inactive option is never chosen.
 * - A new choice finds the option that has exactly those attributes (none when the combination does not exist) and
 *   is saved in this browser for next time.
 * - A new choice sets the quantity back to 1: each option has its own stock, price and quantity deals, so the
 *   shopper chooses the quantity for the option they end up with (the screens used to differ here: the product
 *   page reset it, the quick view kept it; owner decision 2026-12-07 to reset in both).
 * - `disabledCombos` lists, per attribute, the values that no option with stock has together with the other
 *   attributes chosen now, so the screens can grey them out.
 */
export function useVariantSelection(productId: string, variants: ProductVariant[]) {
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [selectedAttributes, setSelectedAttributes] = useState<VariantAttribute>({});
  const [quantity, setQuantity] = useState(1);

  // Extract selectable attribute values from the fetched variants
  const availableAttributes = useMemo<AvailableAttributes>(() => {
    const colors = new Set<string>();
    const sizes = new Set<string>();
    const otherAttrs: Record<string, Set<string>> = {};

    variants.forEach((variant) => {
      const attrs = parseVariantAttributes(variant.attributes);
      if (attrs.color) colors.add(attrs.color);
      if (attrs.size) sizes.add(attrs.size);
      Object.entries(attrs).forEach(([key, value]) => {
        if (key !== "color" && key !== "size" && value) {
          if (!otherAttrs[key]) otherAttrs[key] = new Set();
          otherAttrs[key].add(value);
        }
      });
    });

    return {
      colors: Array.from(colors),
      sizes: Array.from(sizes),
      ...Object.fromEntries(Object.entries(otherAttrs).map(([key, set]) => [key, Array.from(set)])),
    };
  }, [variants]);

  // Smart default: session preferences → default variant → first in-stock → first active
  useEffect(() => {
    if (variants.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the starting choice uses the saved preference, which only the browser has
      setSelectedVariant(null);
      setSelectedAttributes({});
      return;
    }

    let prefs: VariantAttribute = {};
    try {
      const saved = localStorage.getItem(`variant-prefs-${productId}`);
      if (saved) prefs = JSON.parse(saved);
    } catch {
      /* ignore malformed prefs */
    }

    const matches = (variant: ProductVariant, selection: VariantAttribute) => {
      const attrs = parseVariantAttributes(variant.attributes);
      return Object.keys(selection).every((key) => attrs[key] === selection[key]);
    };

    const active = variants.filter((v) => v.isActive !== false);
    const preferred =
      (Object.keys(prefs).length > 0 && active.find((v) => matches(v, prefs))) ||
      active.find((v) => v.isDefault) ||
      active.find((v) => v.stockQuantity > 0) ||
      active[0] ||
      null;

    if (preferred) {
      setSelectedVariant(preferred);
      setSelectedAttributes(parseVariantAttributes(preferred.attributes));
    } else {
      setSelectedVariant(null);
      setSelectedAttributes({});
    }
  }, [variants, productId]);

  // Resolve the matching variant whenever the attribute selection changes
  useEffect(() => {
    if (variants.length === 0 || Object.keys(selectedAttributes).length === 0) return;

    const matchingVariant =
      variants.find((variant) => {
        const attrs = parseVariantAttributes(variant.attributes);
        return Object.keys(selectedAttributes).every(
          (key) => attrs[key] === selectedAttributes[key],
        );
      }) ?? null;

    // eslint-disable-next-line react-hooks/set-state-in-effect -- follows the picked options and saves them as the preference in one step
    setSelectedVariant(matchingVariant);

    // Session memory: remember the shopper's preferences for next time
    try {
      localStorage.setItem(`variant-prefs-${productId}`, JSON.stringify(selectedAttributes));
    } catch {
      /* storage unavailable */
    }

    // Reset quantity when variant changes
    setQuantity(1);
  }, [selectedAttributes, variants, productId]);

  // For each attribute, the set of values that have NO in-stock variant
  // matching the currently-selected attributes (combination-based disabling).
  const disabledCombos = useMemo<Record<string, Set<string>>>(() => {
    const disabled: Record<string, Set<string>> = {};
    const activeVariants = variants.filter((v) => v.isActive !== false);

    // Map the plural display keys back to the singular attribute names stored on variants
    const attrKeyFor = (displayKey: string): string => {
      if (displayKey === "colors") return "color";
      if (displayKey === "sizes") return "size";
      return displayKey;
    };

    Object.entries(availableAttributes).forEach(([displayKey, values]) => {
      const attrKey = attrKeyFor(displayKey);

      values.forEach((value) => {
        // A value is unavailable if no in-stock variant matches the current
        // selection AND this value for this attribute
        const hasAvailable = activeVariants.some((variant) => {
          if (variant.stockQuantity <= 0) return false;
          const attrs = parseVariantAttributes(variant.attributes);
          if (attrs[attrKey] !== value) return false;
          // All other selected attributes must also match
          return Object.entries(selectedAttributes).every(
            ([k, v]) => k === attrKey || attrs[k] === v,
          );
        });

        if (!hasAvailable) {
          if (!disabled[attrKey]) disabled[attrKey] = new Set();
          disabled[attrKey].add(value);
        }
      });
    });

    return disabled;
  }, [availableAttributes, variants, selectedAttributes]);

  const handleAttributeChange = (key: string, value: string) => {
    setSelectedAttributes((prev) => ({ ...prev, [key]: value }));
  };

  return {
    selectedVariant,
    selectedAttributes,
    availableAttributes,
    disabledCombos,
    handleAttributeChange,
    quantity,
    setQuantity,
  };
}
