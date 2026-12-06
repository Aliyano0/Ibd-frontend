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

/** Variant attributes can come back as a JSON string or an object; anything unreadable is "no attributes". */
export function parseVariantAttributes(
  attrs: ProductVariant["attributes"],
): Record<string, string> {
  if (!attrs) return {};
  if (typeof attrs === "string") {
    try {
      return JSON.parse(attrs) ?? {};
    } catch {
      return {};
    }
  }
  return attrs;
}

/** The text a cart line shows for the chosen option, e.g. "size: 2x3, color: Red". */
export function variantLabel(variant: Pick<ProductVariant, "name" | "attributes">): string {
  const text = Object.entries(parseVariantAttributes(variant.attributes))
    .map(([key, value]) => `${key}: ${value}`)
    .join(", ");
  return text || variant.name;
}

/**
 * What the Add to Cart button of the product page and the quick view is told about the chosen option (spec 058 F3):
 * which one, its price and stock, and the words for the cart line. Nothing chosen means all four are left out, and
 * the button uses the product's own price.
 */
export function chosenVariantProps(variant: ProductVariant | null) {
  return {
    variantId: variant?.id,
    variantPrice: variant ? Number(variant.price) : undefined,
    variantStock: variant ? variant.stockQuantity : undefined,
    variantLabel: variant ? variantLabel(variant) || undefined : undefined,
  };
}

/**
 * What the Add to Cart button goes by once the options are here (spec 048): `true` when the product has an active
 * option to choose, `false` when it has none, `undefined` while they load or could not be loaded.
 */
export function optionRequired(
  variants: ProductVariant[],
  loading: boolean,
  loadError: string | null,
): boolean | undefined {
  return loading || loadError ? undefined : variants.some((item) => item.isActive !== false);
}
