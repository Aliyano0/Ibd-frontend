/**
 * The account's cart when the browser's is rewritten (spec 055). A signed-in shopper's order is built from the
 * account's cart, so after restoring a saved checkout it has to hold exactly the restored lines.
 */
import {
  addKitToCart,
  addToCart,
  getCart,
  removeCartKit,
  removeFromCart,
  updateCartItem,
  updateCartKit,
} from "@/app/actions/cart";
import { cartLineKey } from "@/lib/cartLines";
import { cartKitKey, fromServerKit } from "@/lib/cartKits";
import { variantLabel } from "@/lib/variantOptions";
import { useCartStore, type CartItem, type CartKit } from "@/store/useCartStore";

let busy: Promise<unknown> | null = null;

/**
 * The sign-in merge and a checkout restore both rewrite the browser's cart and the account's. Run side by side they
 * undo each other or add a line twice, so each waits for the one before it. With nothing running it starts at
 * once: the merge notes what the browser holds before the shopper can change it.
 */
export function cartTurn<T>(task: () => Promise<T>): Promise<T> {
  const turn = busy ? busy.then(task) : task();
  const settled: Promise<void> = turn
    .then(
      () => undefined,
      () => undefined,
    )
    .then(() => {
      if (busy === settled) busy = null;
    });
  busy = settled;
  return turn;
}

/**
 * "Reorder": the line goes into the account's cart first, because that is what the order is built from, and only
 * then into the browser's (`add`), carrying the account's id. A line the account refuses is not shown as added.
 */
export function addToBothCarts(
  line: Omit<CartItem, "quantity">,
  quantity: number,
  add: (line: Omit<CartItem, "quantity">, quantity: number) => void,
): Promise<{ added: boolean; reason?: string }> {
  return cartTurn(async () => {
    const response = await addToCart({ productId: line.id, variantId: line.variantId, quantity });
    if (!response.success) return { added: false, reason: response.message };
    const held = response.data?.items.find(
      (item) =>
        cartLineKey({ id: item.product.id, variantId: item.variantId }) === cartLineKey(line),
    );
    add(held ? { ...line, cartItemId: held.id } : line, quantity);
    return { added: true };
  });
}

/**
 * Before logging out: sends the account what it does not hold yet (an add that got no answer), because the browser's
 * cart is emptied next. A line the account refuses could not have been ordered, so it is not kept.
 */
export function saveCartBeforeLogout(): Promise<void> {
  return cartTurn(async () => {
    const { items, kits } = useCartStore.getState();
    for (const line of items.filter((item) => !item.cartItemId && !item.id.startsWith("temp-"))) {
      await addToCart({
        productId: line.id,
        variantId: line.variantId,
        quantity: line.quantity,
        ...(line.giftWrap ? { giftWrap: true, giftMessage: line.giftMessage || null } : {}),
      });
    }
    for (const kit of kits.filter((k) => !k.cartKitId)) {
      await addKitToCart({ kitId: kit.kitId, quantity: kit.quantity, choices: kit.choices });
    }
  });
}

export interface AccountCartMatch {
  /** The wanted lines, carrying the account's ids */
  lines: CartItem[];
  kits: CartKit[];
  /** Names of what the account held that the saved checkout never had */
  removedOthers: string[];
  /** False when the account could not be made to match */
  complete: boolean;
}

/**
 * Makes the account's cart hold exactly `lines` and `kits`. `saved` are the keys the saved checkout named, kept or
 * not. When none of it can be restored, only those are taken off: a failed restore must not empty the cart.
 */
export async function matchAccountCart(
  lines: CartItem[],
  kits: CartKit[],
  saved: ReadonlySet<string>,
): Promise<AccountCartMatch> {
  const answer = await getCart();
  if (!answer.success || !answer.data) return { lines, kits, removedOthers: [], complete: false };

  let complete = true;
  const removedOthers: string[] = [];
  const nothingRestored = lines.length === 0 && kits.length === 0;
  const wanted = new Set([...lines.map(cartLineKey), ...kits.map(cartKitKey)]);
  const goes = (key: string) => !wanted.has(key) && (!nothingRestored || saved.has(key));

  const held = new Map(
    answer.data.items.map((item) => [
      cartLineKey({ id: item.product.id, variantId: item.variantId }),
      item,
    ]),
  );
  const heldKits = new Map(
    (answer.data.kits ?? []).map(fromServerKit).map((kit) => [cartKitKey(kit), kit]),
  );

  // Removals first: they free stock the additions may need
  for (const [key, item] of held) {
    if (!goes(key)) continue;
    const response = await removeFromCart(item.id);
    if (!response.success) complete = false;
    else if (!saved.has(key)) {
      const option = item.variant ? ` (${variantLabel(item.variant)})` : "";
      removedOthers.push(`${item.product.name}${option}`);
    }
  }
  for (const [key, kit] of heldKits) {
    if (!goes(key) || !kit.cartKitId) continue;
    const response = await removeCartKit(kit.cartKitId);
    if (!response.success) complete = false;
    else if (!saved.has(key)) removedOthers.push(kit.name);
  }

  const matched: CartItem[] = [];
  for (const line of lines) {
    const key = cartLineKey(line);
    const item = held.get(key);
    const wrap = line.giftWrap === true;
    const message = wrap ? line.giftMessage || null : null;
    let id = item?.id;
    if (!item) {
      const response = await addToCart({
        productId: line.id,
        variantId: line.variantId,
        quantity: line.quantity,
        ...(wrap ? { giftWrap: true, giftMessage: message } : {}),
      });
      if (!response.success) complete = false;
      id = response.data?.items.find(
        (added) => cartLineKey({ id: added.product.id, variantId: added.variantId }) === key,
      )?.id;
    } else {
      const wrapDiffers =
        (item.giftWrap === true) !== wrap || (item.giftMessage || null) !== message;
      if (item.quantity !== line.quantity || wrapDiffers) {
        const response = await updateCartItem(item.id, {
          quantity: line.quantity,
          ...(wrapDiffers ? { giftWrap: wrap, giftMessage: message } : {}),
        });
        if (!response.success) complete = false;
      }
    }
    const { cartItemId: _old, ...rest } = line;
    matched.push(id ? { ...rest, cartItemId: id } : rest);
  }

  const matchedKits: CartKit[] = [];
  for (const kit of kits) {
    const key = cartKitKey(kit);
    const existing = heldKits.get(key);
    let id = existing?.cartKitId;
    if (!existing) {
      const response = await addKitToCart({
        kitId: kit.kitId,
        quantity: kit.quantity,
        choices: kit.choices,
      });
      if (!response.success) complete = false;
      id = response.data?.kits
        ?.map(fromServerKit)
        .find((added) => cartKitKey(added) === key)?.cartKitId;
    } else if (existing.quantity !== kit.quantity && existing.cartKitId) {
      const response = await updateCartKit(existing.cartKitId, kit.quantity);
      if (!response.success) complete = false;
    }
    const { cartKitId: _old, ...rest } = kit;
    matchedKits.push(id ? { ...rest, cartKitId: id } : rest);
  }

  return { lines: matched, kits: matchedKits, removedOthers, complete };
}
