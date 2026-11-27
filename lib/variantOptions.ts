/**
 * Spec 048: products with sizes or colours. The API answers `variantOptions` (`null` when there is nothing to
 * choose); older answers carry the variant rows, or only the `hasVariants` flag.
 */
import type { Product, ProductVariant } from "@/types/api";

/** Does the shopper have to choose a size or colour before this can go in the cart? */
export function needsOption(
  product: Pick<Product, "variantOptions" | "variants" | "hasVariants">,
): boolean {
  if (product.variantOptions !== undefined) return product.variantOptions !== null;
  if (product.variants?.length) return product.variants.some((item) => item.isActive !== false);
  return product.hasVariants === true;
}

/**
 * The price a card shows. With options, the lowest of their prices ("From" when they differ). The was-price
 * belongs to the product's own price, so it is shown only next to that price.
 */
export function cardPrice(product: Pick<Product, "price" | "originalPrice" | "variantOptions">): {
  amount: number;
  from: boolean;
  originalAmount: number | null;
} {
  const price = Number(product.price);
  const amount = product.variantOptions?.fromPrice ?? price;
  const from = product.variantOptions?.priceVaries ?? false;
  const original = Number(product.originalPrice ?? 0);
  return {
    amount,
    from,
    originalAmount: !from && amount === price && original > amount ? original : null,
  };
}

/** The text a cart line shows for the chosen option, e.g. "size: 2x3, color: Red". */
export function variantLabel(variant: Pick<ProductVariant, "name" | "attributes">): string {
  let attributes: Record<string, string> = {};
  try {
    attributes =
      typeof variant.attributes === "string"
        ? (JSON.parse(variant.attributes) as Record<string, string>)
        : (variant.attributes ?? {});
  } catch {
    attributes = {};
  }
  const text = Object.entries(attributes)
    .map(([key, value]) => `${key}: ${value}`)
    .join(", ");
  return text || variant.name;
}
