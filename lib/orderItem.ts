/**
 * Order lines show what was bought, which size or colour was chosen, and link to the product.
 *
 * The link must use the slug: `/product/[slug]` resolves by slug only, so a product id in the URL is a 404.
 * The API includes the product's `slug` on order lines; an older answer, or a product that was deleted since,
 * leaves nothing to link to — the line then shows plain text instead of a broken link.
 */

/** The fields these helpers read. `variantAttributes` may still arrive as a JSON string from older rows. */
interface OrderLine {
  variantName?: string | null;
  variantAttributes?: Record<string, string> | string | null;
  productId?: string;
  product?: { slug?: string } | null;
}

/** The chosen option, e.g. "colour: Green". Falls back to the variant's own name. */
export function orderItemVariantLabel(item: OrderLine): string | null {
  const raw = item.variantAttributes;
  let attributes: Record<string, string> = {};
  try {
    attributes =
      typeof raw === "string" ? (JSON.parse(raw) as Record<string, string>) : (raw ?? {});
  } catch {
    attributes = {};
  }
  const text = Object.entries(attributes)
    .map(([key, value]) => `${key}: ${value}`)
    .join(", ");
  return text || item.variantName || null;
}

/** `/product/<slug>` when the product is still there; `null` when the line has nothing to link to. */
export function orderItemProductHref(item: OrderLine): string | null {
  const slug = item.product?.slug;
  return slug ? `/product/${slug}` : null;
}
