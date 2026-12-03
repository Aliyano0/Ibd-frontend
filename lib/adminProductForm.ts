import type { Product } from "@/types/api";

/**
 * The saved "locally manufactured" flag for the admin edit form (spec 059).
 *
 * The form used to read `product.isLocallyManufactured`, a name the API never sends, so the box always opened
 * unticked and the next save wrote `locallyManufactured: false`: editing any locally made product silently cleared
 * the flag. The API field is `locallyManufactured`; the old name is still accepted in case an older answer has it.
 */
export function savedLocallyManufactured(
  product: Pick<Product, "locallyManufactured"> & { isLocallyManufactured?: boolean },
): boolean {
  return product.locallyManufactured ?? product.isLocallyManufactured ?? false;
}
