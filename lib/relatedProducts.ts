import type { Product } from "@/types/api";

/**
 * Products shown under a product (spec 065 D9): those that follow it in a fixed order, wrapping round. Each product is
 * then shown by its neighbours, where "the newest four" gave the new ones every link and the older ones none. Products
 * out of stock are left out while enough others exist.
 */
export function relatedProducts(
  current: Pick<Product, "id">,
  pool: Product[],
  count = 4,
): Product[] {
  const ring = pool
    .filter((product) => product.id !== current.id)
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const start = ring.findIndex((product) => product.id > current.id);
  const next = start < 0 ? ring : [...ring.slice(start), ...ring.slice(0, start)];
  return [
    ...next.filter((product) => product.inStock),
    ...next.filter((product) => !product.inStock),
  ].slice(0, count);
}
