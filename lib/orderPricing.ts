/**
 * Pure helpers that decide what an order screen says about deals (frontend spec 054, FE 4c).
 *
 * The server priced the order when it was placed and stored every number. Nothing here calculates a price: it
 * groups kit parts into one block, picks the deal wording for a line, and lays out the summary rows from the
 * stored amounts. Used by the account's order view, the guest tracking page and the admin order view.
 */

/** The line fields these helpers read (the API's `OrderItem`, and the tracking answer's items). */
export interface PricedOrderLine {
  id?: string;
  productName: string;
  variantName?: string | null;
  sku?: string;
  quantity: number;
  unitPrice?: string | number | null;
  price?: string | number | null;
  totalPrice: string | number;
  regularUnitPrice?: string | number | null;
  dealType?: string | null;
  dealName?: string | null;
  kitName?: string | null;
  kitGroupId?: string | null;
  kitQuantity?: number | null;
}

/** The order fields the summary reads. */
export interface PricedOrder {
  subtotal?: string | number | null;
  giftWrapTotal?: string | number | null;
  shippingCost?: string | number | null;
  tax?: string | number | null;
  total: string | number;
  discountAmount?: string | number | null;
  autoDiscountAmount?: string | number | null;
  spendDealName?: string | null;
}

const num = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

/** Money to the paisa, so sums of decimals never show 0.1 + 0.2 noise. */
const money = (value: number): number => Math.round(value * 100) / 100;

export interface KitPart<T> {
  item: T;
  /** Units of this part in ONE kit. */
  perKit: number;
}

export interface KitBlock<T> {
  kind: "kit";
  groupId: string;
  name: string;
  /** How many kits were bought. */
  quantity: number;
  /** What the kits cost together: the parts' totals added up (the truth; a part's unit price is not). */
  total: number;
  parts: KitPart<T>[];
}

export interface SingleLine<T> {
  kind: "line";
  item: T;
}

export type OrderLineEntry<T> = SingleLine<T> | KitBlock<T>;

/**
 * Lines in order, with each kit's parts gathered into one block at the position of its first part. A kit part
 * with no group id (should not happen) stays a normal line.
 */
export function groupOrderLines<T extends PricedOrderLine>(
  items: ReadonlyArray<T>,
): OrderLineEntry<T>[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    if (!item.kitGroupId) continue;
    const parts = groups.get(item.kitGroupId) ?? [];
    parts.push(item);
    groups.set(item.kitGroupId, parts);
  }

  const done = new Set<string>();
  const entries: OrderLineEntry<T>[] = [];
  for (const item of items) {
    const groupId = item.kitGroupId;
    if (!groupId) {
      entries.push({ kind: "line", item });
      continue;
    }
    if (done.has(groupId)) continue;
    done.add(groupId);

    const parts = groups.get(groupId) ?? [item];
    const kits = Math.max(1, Math.trunc(num(item.kitQuantity)) || 1);
    entries.push({
      kind: "kit",
      groupId,
      name: item.kitName || item.productName,
      quantity: kits,
      total: money(parts.reduce((sum, part) => sum + num(part.totalPrice), 0)),
      parts: parts.map((part) => ({
        item: part,
        perKit: Math.max(1, Math.round(part.quantity / kits)),
      })),
    });
  }
  return entries;
}

export interface LineDealNote {
  /** The deal's name, e.g. "Pen bulk price". */
  name: string;
  /** What the unit cost before the deal. */
  regularUnitPrice: number;
  /** What the unit cost with it (what the order charged). */
  unitPrice: number;
  /** Whole-line saving. */
  saved: number;
}

/**
 * The deal behind a normal line's price, or `null` when the line was bought at the regular price (no deal, a deal
 * that saved nothing, a manual order's hand price, or an old order from before deals). Kit parts never have one:
 * their price is the kit's.
 */
export function lineDealNote(item: PricedOrderLine): LineDealNote | null {
  if (item.kitGroupId) return null;
  if (item.dealType !== "SALE" && item.dealType !== "QUANTITY") return null;
  if (item.regularUnitPrice == null) return null;
  const regular = num(item.regularUnitPrice);
  const unit = num(item.unitPrice ?? item.price);
  const saved = money((regular - unit) * item.quantity);
  if (!(saved > 0)) return null;
  const name =
    item.dealName?.trim() || (item.dealType === "SALE" ? "Sale price" : "Quantity price");
  return { name, regularUnitPrice: regular, unitPrice: unit, saved };
}

export interface OrderSummaryRows {
  /** Goods after sale and quantity prices (the order's `subtotal`). */
  subtotal: number;
  /** What sales and quantity deals already took off. Inside `subtotal`: shown as a note, never subtracted. */
  autoSaved: number;
  giftWrap: number;
  shipping: number;
  tax: number;
  /** Promo code, spend and save, or a staff discount: whatever `discountAmount` holds. */
  discount: number;
  /** "Spend and save: <deal>" when that is what the amount is, else a plain "Discount". */
  discountLabel: string;
  total: number;
}

/**
 * The summary rows from the stored amounts. `total = subtotal + giftWrap + shipping + tax − discount`, exactly the
 * way the server added it up; `autoSaved` is information only. When the order has no stored subtotal (an old
 * answer) the lines' totals stand in for it.
 */
export function orderSummaryRows(
  order: PricedOrder,
  items: ReadonlyArray<PricedOrderLine> = [],
): OrderSummaryRows {
  const fromLines = money(items.reduce((sum, item) => sum + num(item.totalPrice), 0));
  const spendName = order.spendDealName?.trim();
  return {
    subtotal: order.subtotal == null ? fromLines : money(num(order.subtotal)),
    autoSaved: money(Math.max(0, num(order.autoDiscountAmount))),
    giftWrap: money(num(order.giftWrapTotal)),
    shipping: money(num(order.shippingCost)),
    tax: money(num(order.tax)),
    discount: money(Math.max(0, num(order.discountAmount))),
    discountLabel: spendName ? `Spend and save: ${spendName}` : "Discount",
    total: money(num(order.total)),
  };
}

/** "Includes Rs. 285 off with sale and quantity prices", or `null` when no deal took anything off. */
export function autoSavedNote(
  autoSaved: number,
  formatMoney: (n: number) => string,
): string | null {
  return autoSaved > 0
    ? `Includes ${formatMoney(autoSaved)} off with sale and quantity prices`
    : null;
}
