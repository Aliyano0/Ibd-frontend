import type { Product } from "@/types/api";

/**
 * The comparison all three product cards give `memo` (spec 058 F1): a card draws again only when something it shows
 * has changed. `fluid` on the carousel card is not compared, as before: it is fixed where the card is placed.
 */
export function sameCardProduct(
  prev: { product: Product; index: number },
  next: { product: Product; index: number },
): boolean {
  return (
    prev.product.id === next.product.id &&
    prev.product.price === next.product.price &&
    prev.product.salePrice === next.product.salePrice &&
    prev.product.saleEndsAt === next.product.saleEndsAt &&
    prev.product.variantOptions === next.product.variantOptions &&
    prev.product.inStock === next.product.inStock &&
    prev.product.images === next.product.images &&
    prev.index === next.index
  );
}
