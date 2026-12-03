/** Rules of the admin's bulk variant generator: SKUs, and which combinations a product already has. */
import type { ProductVariant } from "@/types/api";

/** The most variants the server creates in one request. */
export const MAX_BULK_VARIANTS = 50;
const SKU_LIMIT = 100;

const skuPart = (text: string) =>
  text
    .toUpperCase()
    .replace(/[^\p{L}\p{M}\p{N}.]+/gu, "-")
    .replace(/^-+|-+$/g, "");

/**
 * One SKU per combination of values. A SKU is unique across the whole shop, so each starts with the product's own and
 * spells the values out ("Green" and "Grey" must differ). A number is added if the SKU is still taken.
 */
export function buildVariantSkus(
  productSku: string,
  combinations: string[][],
  taken: string[] = [],
): string[] {
  const used = new Set(taken.map((sku) => sku.toUpperCase()));
  return combinations.map((values) => {
    const base = [productSku, ...values].map(skuPart).filter(Boolean).join("-").slice(0, SKU_LIMIT);
    let sku = base;
    for (let n = 2; used.has(sku); n++) {
      sku = `${base.slice(0, SKU_LIMIT - String(n).length - 1)}-${n}`;
    }
    used.add(sku);
    return sku;
  });
}

const optionsKey = (attributes: ProductVariant["attributes"] | Record<string, string>) => {
  let values: Record<string, unknown> = {};
  try {
    values = typeof attributes === "string" ? JSON.parse(attributes) : (attributes ?? {});
  } catch {
    // unreadable stored options match nothing
  }
  return JSON.stringify(
    Object.entries(values)
      .map(([name, value]) => [name, String(value).trim().toLowerCase()])
      .sort(([a], [b]) => a.localeCompare(b)),
  );
};

/** Does one of these variants already offer exactly this combination (letter case aside)? */
export function hasOptions(
  variants: Array<Pick<ProductVariant, "attributes">>,
  options: Record<string, string>,
): boolean {
  const wanted = optionsKey(options);
  return variants.some((variant) => optionsKey(variant.attributes) === wanted);
}
