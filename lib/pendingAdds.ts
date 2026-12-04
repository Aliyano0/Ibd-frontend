/**
 * A signed-in shopper's add shows in the cart at once, while it is still being saved. These are the temporary ids of
 * those lines. It lives in memory only: after a reload nothing is on its way any more.
 */
import { removeFromCart, updateCartItem } from "@/app/actions/cart";

export const pendingAdds = new Set<string>();

/**
 * Once an add is saved: the shopper may have removed the line, or changed its quantity, while it was on its way. Tells
 * the account, given the line it now holds, how many were sent and how many the browser wants.
 */
export async function settleAdd(
  held: { id: string; quantity: number },
  sent: number,
  wanted: number,
): Promise<{ success: boolean }> {
  if (wanted === sent) return { success: true };
  const quantity = held.quantity + wanted - sent;
  return quantity > 0 ? updateCartItem(held.id, { quantity }) : removeFromCart(held.id);
}
