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

/** The most manual badges a product may carry; the API refuses more (spec 058 F6). */
export const MAX_MANUAL_BADGES = 2;

/** Adds `item` to a list, or removes it when it is already there (the category checkboxes). */
export function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((entry) => entry !== item) : [...list, item];
}

/**
 * Picks or drops a badge. A third badge is refused: the same list comes back, so a state update that returns it
 * changes nothing.
 */
export function toggleBadge(badges: string[], badge: string): string[] {
  if (badges.includes(badge)) return badges.filter((b) => b !== badge);
  if (badges.length >= MAX_MANUAL_BADGES) return badges;
  return [...badges, badge];
}

/** The flag fields both product forms hold (the create and the edit page keep the rest of their state apart). */
export interface ProductFlagsForm {
  badges: string[];
  inStock: boolean;
  isActive: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  isLocallyManufactured: boolean;
  giftWrapAvailable: boolean;
}

/**
 * The flags of a product as the API takes them. One place for the names: the form says `isLocallyManufactured`, the
 * API says `locallyManufactured`, and the two pages used to spell this out each on their own (spec 059 F-01).
 */
export function productFlagsPayload(form: ProductFlagsForm) {
  return {
    badges: form.badges,
    inStock: form.inStock,
    isActive: form.isActive,
    isFeatured: form.isFeatured,
    isNewArrival: form.isNewArrival,
    locallyManufactured: form.isLocallyManufactured,
    giftWrapAvailable: form.giftWrapAvailable,
  };
}
