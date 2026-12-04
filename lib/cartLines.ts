/** Spec 048: building cart lines from server data. A line is a product **plus** its chosen option. */
import { formatRs } from "@/lib/shipping";
import { variantLabel, needsOption } from "@/lib/variantOptions";
import type {
  CartItem as ServerCartItem,
  OrderItem,
  Product,
  WishlistProductItem,
} from "@/types/api";
import type { CartItem } from "@/store/useCartStore";

const PLACEHOLDER_IMAGE = "/placeholder-product.svg";

export const cartLineKey = (line: { id: string; variantId?: string | null }) =>
  `${line.id}:${line.variantId ?? ""}`;

const categoryName = (product: Product) =>
  product.categories?.[0]?.category.name || "Uncategorized";

function fromServerLine(item: ServerCartItem): CartItem {
  const priceValue = Number(item.variant?.price ?? item.product.price);
  return {
    id: item.product.id,
    slug: item.product.slug,
    name: item.product.name,
    price: formatRs(priceValue),
    priceValue,
    image: item.product.images?.[0]?.url || PLACEHOLDER_IMAGE,
    category: categoryName(item.product),
    quantity: item.quantity,
    cartItemId: item.id,
    variantId: item.variantId ?? undefined,
    variantLabel: item.variant ? variantLabel(item.variant) : undefined,
    giftWrap: item.giftWrap === true,
    giftMessage: item.giftMessage ?? undefined,
    giftWrapAvailable: item.product.giftWrapAvailable !== false,
  };
}

/**
 * Sign-in: the browser's cart and the account's cart become one, keeping the larger quantity of a line both
 * have. `needsBackendSync` marks what the account still has to be told.
 *
 * `askedWith` is what the browser held when the account was asked, `localLines` what it holds now; `pending` are the
 * lines whose add is still on its way (lib/pendingAdds).
 */
export function mergeCarts(
  localLines: CartItem[],
  serverLines: ServerCartItem[],
  askedWith: CartItem[] = localLines,
  pending: ReadonlySet<string> = new Set(),
): Array<CartItem & { needsBackendSync: boolean }> {
  const merged = new Map<string, CartItem & { needsBackendSync: boolean }>();
  const heldByServer = new Set(serverLines.map((item) => cartLineKey(fromServerLine(item))));
  const askedIds = new Set(askedWith.map((line) => line.cartItemId));
  for (const line of localLines) {
    const key = cartLineKey(line);
    if (line.id.startsWith("temp-")) {
      // The add that made it will replace it. One left from before a reload never will, so it goes.
      if (pending.has(line.id)) merged.set(key, { ...line, needsBackendSync: false });
    } else if (line.cartItemId && !heldByServer.has(key)) {
      // The account had this line and has it no longer: bought or removed elsewhere. Keeping it would show a total
      // the order cannot match. A line saved after we asked is simply not in this answer yet.
      if (!askedIds.has(line.cartItemId)) merged.set(key, { ...line, needsBackendSync: false });
    } else {
      merged.set(key, { ...line, needsBackendSync: true });
    }
  }
  const asked = new Set(askedWith.map(cartLineKey));
  const now = new Set(localLines.map(cartLineKey));
  for (const item of serverLines) {
    const line = fromServerLine(item);
    // Removed here while the account was being asked: the answer is older than the removal
    if (asked.has(cartLineKey(line)) && !now.has(cartLineKey(line))) continue;
    const local = merged.get(cartLineKey(line));
    const quantity = Math.max(local?.quantity ?? 0, line.quantity);
    merged.set(cartLineKey(line), {
      ...line,
      quantity,
      needsBackendSync: quantity !== line.quantity,
    });
  }
  return Array.from(merged.values());
}

export type ReorderResult =
  | { ok: true; line: Omit<CartItem, "quantity"> }
  | { ok: false; reason: "unavailable" | "needs-option" };

/** "Order again": the same option at today's price, or why it cannot be added. */
export function reorderLine(
  ordered: Pick<OrderItem, "variantId">,
  product: Product,
): ReorderResult {
  const unavailable = { ok: false, reason: "unavailable" } as const;
  if (!product.isActive || !product.inStock) return unavailable;

  const variant = ordered.variantId
    ? product.variants?.find((item) => item.id === ordered.variantId && item.isActive !== false)
    : undefined;
  if (ordered.variantId && (!variant || variant.stockQuantity <= 0)) return unavailable;
  if (!variant && needsOption(product)) return { ok: false, reason: "needs-option" };

  const priceValue = Number(variant?.price ?? product.price);
  return {
    ok: true,
    line: {
      id: product.id,
      slug: product.slug,
      name: product.name,
      price: formatRs(priceValue),
      priceValue,
      image: product.images?.[0]?.url || PLACEHOLDER_IMAGE,
      category: categoryName(product),
      ...(variant ? { variantId: variant.id, variantLabel: variantLabel(variant) } : {}),
      giftWrapAvailable: product.giftWrapAvailable !== false,
    },
  };
}

/** A saved wishlist entry from the account, in the shape the wishlist cards and buttons read. */
export function wishlistProduct(item: WishlistProductItem): Product {
  const image = item.image ?? PLACEHOLDER_IMAGE;
  return {
    id: item.productId,
    name: item.name,
    slug: item.slug,
    price: item.price,
    originalPrice: item.originalPrice,
    stockQuantity: item.stockQuantity,
    inStock: item.available && item.stockQuantity > 0,
    hasVariants: item.hasVariants,
    // Absent from an older API: then `hasVariants` decides (see `needsOption`)
    ...(item.variantOptions !== undefined ? { variantOptions: item.variantOptions } : {}),
    // Wishlist cards render `images[0].url`
    images: [{ id: item.productId, productId: item.productId, url: image }],
  } as unknown as Product;
}
