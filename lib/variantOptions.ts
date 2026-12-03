/**
 * Spec 048: products with sizes or colours. The API answers `variantOptions` (`null` when there is nothing to
 * choose); older answers carry the variant rows, or only the `hasVariants` flag.
 */
import { cardPriceView } from "@/lib/saleDisplay";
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
 * belongs to the product's own price, so it is shown only next to that price. A live timed sale shows its price
 * and the regular price as the was-price (lib/saleDisplay.ts); cards that also show "% OFF" and "Ends …" use
 * `cardPriceView` there.
 */
export function cardPrice(
  product: Pick<
    Product,
    "price" | "originalPrice" | "variantOptions" | "salePrice" | "regularPrice" | "saleEndsAt"
  >,
  now: number | null = null,
): { amount: number; from: boolean; originalAmount: number | null } {
  const view = cardPriceView(product, now);
  return { amount: view.amount, from: view.from, originalAmount: view.was };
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
