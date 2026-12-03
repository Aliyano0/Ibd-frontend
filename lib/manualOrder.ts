import type { ManualOrderChannel, ProductVariant, ShippingMethod } from "@/types/api";
import type { KitChoices, PublicKit } from "@/types/kits";
import type { BasketQuote, QuoteRequest } from "@/types/quote";
import { normalizePhone } from "@/lib/validators/checkout";
import { deliveryCostFor } from "@/lib/shipping";
import { MAX_KITS_PER_LINE, choicesComplete, choicesKey } from "@/lib/cartKits";

/**
 * Manual-order helpers (spec 051, backend 054). Pure functions only, so the maths and the
 * copy can be unit-tested without a browser or a server.
 */

export const MANUAL_CHANNELS: ReadonlyArray<{ value: ManualOrderChannel; label: string }> = [
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "MESSENGER", label: "Messenger" },
  { value: "PHONE", label: "Phone" },
  { value: "IN_STORE", label: "In the shop" },
  { value: "OTHER", label: "Other" },
];

export function manualChannelLabel(channel: string | null | undefined): string {
  return MANUAL_CHANNELS.find((option) => option.value === channel)?.label ?? "Other";
}

/** What API money fields can be: a number or a decimal string such as "950.00". */
export function toAmount(value: number | string | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Money is compared and sent with two decimals; this keeps float sums honest. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Delivery cost — the single implementation lives in `lib/shipping.ts`; re-exported here so
 *  `lib/manualOrder.ts` remains the manual-order helpers barrel. */
export { deliveryCostFor } from "@/lib/shipping";

/** One line the shop is entering. Variants are already the staff-visible set (active + inactive). */
export interface ManualDraftItem {
  /** Local key, stable while the line is edited. */
  key: string;
  productId: string;
  productName: string;
  sku: string;
  productPrice: number;
  productStock: number;
  /** False when the catalogue hides this product — shown to staff, selectable for an in-store sale. */
  isActive: boolean;
  giftWrapAvailable: boolean;
  variants: ProductVariant[];
  variantId: string | null;
  quantity: number;
  /** Admins only: the explicit "override price for this order" switch. */
  priceOverride: boolean;
  /** The price actually charged for this line. */
  unitPrice: number;
  giftWrap: boolean;
  giftMessage: string;
}

export function variantFor(item: ManualDraftItem): ProductVariant | undefined {
  if (!item.variantId) return undefined;
  return item.variants.find((variant) => variant.id === item.variantId);
}

/** The catalogue price for the chosen option (or the product when it has no options). */
export function cataloguePriceFor(item: ManualDraftItem): number {
  return toAmount(variantFor(item)?.price ?? item.productPrice);
}

/** Stock for the chosen option (or the product when it has no options). */
export function stockFor(item: ManualDraftItem): number {
  return variantFor(item)?.stockQuantity ?? item.productStock;
}

export function itemLabel(item: ManualDraftItem): string {
  const variant = variantFor(item);
  return variant ? `${item.productName} — ${variant.name}` : item.productName;
}

export interface ManualTotals {
  goods: number;
  giftWrap: number;
  delivery: number;
  discount: number;
  total: number;
}

/**
 * The summary the form shows and sends as `expectedTotal`. Goods = sum of line totals; the gift
 * wrap fee is one per wrapped line (not per unit); delivery is the method cost or the admin's
 * override; the discount comes off last. A zero total is allowed.
 */
export function manualOrderTotals(input: {
  items: ReadonlyArray<Pick<ManualDraftItem, "unitPrice" | "quantity" | "giftWrap">>;
  giftWrapFee: number;
  giftWrapEnabled: boolean;
  shippingCost: number;
  discountAmount: number;
  /** Goods that are not item lines: kits at their set price (spec 054 FE 5c) */
  extraGoods?: number;
}): ManualTotals {
  const goods = roundMoney(
    input.items.reduce((sum, item) => sum + toAmount(item.unitPrice) * item.quantity, 0) +
      toAmount(input.extraGoods),
  );
  const giftWrap = input.giftWrapEnabled
    ? roundMoney(
        input.items.reduce(
          (sum, item) => sum + (item.giftWrap ? toAmount(input.giftWrapFee) : 0),
          0,
        ),
      )
    : 0;
  const delivery = roundMoney(toAmount(input.shippingCost));
  const discount = roundMoney(Math.min(toAmount(input.discountAmount), goods));
  return {
    goods,
    giftWrap,
    delivery,
    discount,
    total: roundMoney(Math.max(0, goods + giftWrap + delivery - discount)),
  };
}

// ─── Kits and the staff quote (frontend spec 054 FE 5c, backend spec 057 BE 3b / 4b) ─────────────────

/** A kit the shop is entering: the kit as the shop shows it, the options chosen for it, how many. */
export interface ManualDraftKit {
  /** Local key, stable while the line is edited (the kit and its choices can change). */
  key: string;
  kit: PublicKit;
  choices: KitChoices;
  quantity: number;
}

/** The most kits one line may hold: the backend's limit, and what the stock allows. */
export const maxKitQuantity = (kit: PublicKit): number =>
  Math.max(1, Math.min(MAX_KITS_PER_LINE, kit.availableQuantity));

/** Staff may set a price by hand only as an admin; such a line is outside every deal. */
export const isHandPriced = (item: Pick<ManualDraftItem, "priceOverride">, isAdmin: boolean) =>
  isAdmin && item.priceOverride;

/** The server cannot price a line that still lacks its size or colour. */
const isQuotable = (item: ManualDraftItem) => item.variants.length === 0 || !!item.variantId;

export interface ManualQuotePlan {
  /** What to send to `POST /admin/orders/quote`; null when nothing the server prices is on the form */
  request: QuoteRequest | null;
  /** The form's item key for each request item, by position (a quote line's `index`) */
  itemKeys: string[];
  /** The form's kit key for each request kit, by position */
  kitKeys: string[];
}

/**
 * What the server prices: the lines staff did not price by hand and kits whose options are all chosen. A hand-priced
 * line stays out (the order keeps its price and counts it in no deal), and delivery is left out because it depends on
 * every line, hand-priced ones included (the form works it out, see {@link manualPricing}).
 */
export function manualQuotePlan(
  items: ReadonlyArray<ManualDraftItem>,
  kits: ReadonlyArray<ManualDraftKit>,
  options: { isAdmin: boolean; giftWrapEnabled: boolean },
): ManualQuotePlan {
  const quoted = items.filter((item) => !isHandPriced(item, options.isAdmin) && isQuotable(item));
  const quotedKits = kits.filter((line) => choicesComplete(line.kit, line.choices));
  if (quoted.length === 0 && quotedKits.length === 0) {
    return { request: null, itemKeys: [], kitKeys: [] };
  }
  return {
    request: {
      items: quoted.map((item) => ({
        productId: item.productId,
        ...(item.variantId ? { variantId: item.variantId } : {}),
        quantity: item.quantity,
        ...(options.giftWrapEnabled && item.giftWrap && item.giftWrapAvailable
          ? { giftWrap: true }
          : {}),
      })),
      ...(quotedKits.length > 0
        ? {
            kits: quotedKits.map((line) => ({
              kitId: line.kit.id,
              quantity: line.quantity,
              ...(Object.keys(line.choices).length > 0 ? { choices: line.choices } : {}),
            })),
          }
        : {}),
    },
    itemKeys: quoted.map((item) => item.key),
    kitKeys: quotedKits.map((line) => line.key),
  };
}

export interface ManualPricing extends ManualTotals {
  /** Spend and save is the discount in use (it saved at least as much as the staff discount) */
  spendDealName: string | null;
  /** What sales and quantity deals already took off the goods (inside `goods`) */
  itemSavings: number;
  /** Spend and save would have saved this, but the staff discount saves more */
  spendLost: { dealName: string; saving: number } | null;
}

/**
 * The summary the form shows and sends as `expectedTotal`. The goods the server priced come from the quote; hand-priced
 * lines are added at the price entered; delivery follows the method on all the goods; spend and save and the staff
 * discount are compared the way the order does (the bigger one applies, a tie goes to spend and save).
 *
 * `quote` is null when there is nothing for the server to price (`quoteNeeded` false) or while its answer is not
 * here; then the lines' catalogue prices and kit prices stand in, and the form refuses to save (`quoteNeeded`).
 */
export function manualPricing(input: {
  quote: BasketQuote | null;
  items: ReadonlyArray<ManualDraftItem>;
  kits: ReadonlyArray<ManualDraftKit>;
  isAdmin: boolean;
  giftWrapFee: number;
  giftWrapEnabled: boolean;
  shippingMethod: ShippingMethod | null | undefined;
  /** An admin's delivery fee for this order, or null to use the method's */
  shippingOverride: number | null;
  /** The staff discount typed in (admins only), before it is capped at the goods */
  manualDiscount: number;
  /** The form has something the server prices */
  quoteNeeded: boolean;
}): ManualPricing {
  const handPriced = input.items.filter((item) => isHandPriced(item, input.isAdmin));
  const fee = toAmount(input.giftWrapFee);

  if (input.quoteNeeded && !input.quote) {
    // Stand-in figures: every item line at the price on the form, kits at their set price. Never sent.
    const kitGoods = input.kits.reduce((sum, line) => sum + line.kit.price * line.quantity, 0);
    const goods = roundMoney(
      input.items.reduce((sum, item) => sum + toAmount(item.unitPrice) * item.quantity, 0) +
        kitGoods,
    );
    const totals = manualOrderTotals({
      items: input.items,
      giftWrapFee: input.giftWrapFee,
      giftWrapEnabled: input.giftWrapEnabled,
      shippingCost: input.shippingOverride ?? deliveryCostFor(input.shippingMethod, goods),
      discountAmount: input.manualDiscount,
      extraGoods: kitGoods,
    });
    return { ...totals, spendDealName: null, itemSavings: 0, spendLost: null };
  }

  const quoted = input.quote;
  const handGoods = handPriced.reduce(
    (sum, item) => sum + toAmount(item.unitPrice) * item.quantity,
    0,
  );
  const goods = roundMoney((quoted?.totals.subtotal ?? 0) + handGoods);
  const giftWrap = input.giftWrapEnabled
    ? roundMoney(
        (quoted?.totals.giftWrapTotal ?? 0) +
          handPriced.filter((item) => item.giftWrap && item.giftWrapAvailable).length * fee,
      )
    : 0;
  const delivery = roundMoney(
    input.shippingOverride ?? deliveryCostFor(input.shippingMethod, goods),
  );

  const manual = roundMoney(Math.min(toAmount(input.manualDiscount), goods));
  const spend = quoted?.spend.applied ?? null;
  const spendSaving = spend?.saving ?? 0;
  const spendWins = spend !== null && spendSaving > 0 && spendSaving >= manual;
  const discount = spendWins ? spendSaving : manual;

  return {
    goods,
    giftWrap,
    delivery,
    discount,
    total: roundMoney(Math.max(0, goods + giftWrap + delivery - discount)),
    spendDealName: spendWins ? spend.dealName : null,
    itemSavings: quoted?.itemSavings.amount ?? 0,
    spendLost:
      spend !== null && spendSaving > 0 && !spendWins
        ? { dealName: spend.dealName, saving: spendSaving }
        : null,
  };
}

/** The staff discount the order is sent with: what was typed, capped at the goods. Never the spend-and-save saving. */
export const manualDiscountToSend = (typed: number, goods: number): number =>
  roundMoney(Math.min(Math.max(0, toAmount(typed)), goods));

/** Two lines with the same kit and the same options are one line (the key the form merges by). */
export const manualKitKey = (kit: PublicKit, choices: KitChoices): string =>
  `${kit.id}|${choicesKey(choices)}`;

/** A gift message is cleaned the same way the server stores it (spec 047). */
export { cleanGiftMessage, GIFT_MESSAGE_MAX } from "@/lib/giftWrap";

/** The plain fields the form keeps as strings (so typing is never lost to a number cast). */
export interface ManualOrderFormValues {
  channel: ManualOrderChannel | "";
  fullName: string;
  phoneNumber: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  shippingMethodId: string;
  /** Admins only. */
  feeOverride: boolean;
  shippingFee: string;
  /** Admins only. */
  discountAmount: string;
  discountReason: string;
  paymentMethod: "COD" | "BANK_TRANSFER";
  paymentReceived: boolean;
  paymentAccountSelected: string;
  notes: string;
}

export interface ManualOrderValidationOptions {
  isAdmin: boolean;
  goodsSubtotal: number;
}

/**
 * Client-side checks that mirror the backend, so a mistake is shown beside the field instead of
 * coming back as one server message. The server stays authoritative (prices, stock, totals).
 */
export function validateManualOrderForm(
  values: ManualOrderFormValues,
  items: ReadonlyArray<ManualDraftItem>,
  options: ManualOrderValidationOptions,
  kits: ReadonlyArray<ManualDraftKit> = [],
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!values.channel) errors.channel = "Choose where the order came from.";
  if (!values.fullName.trim()) errors.fullName = "Customer name is required.";
  if (!values.phoneNumber.trim()) {
    errors.phoneNumber = "Phone number is required.";
  } else if (!/^\+92[0-9]{10}$/.test(normalizePhone(values.phoneNumber))) {
    errors.phoneNumber = "Enter a valid Pakistani phone number.";
  }
  if (values.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) {
    errors.email = "Enter a valid email address, or leave it empty.";
  }
  if (!values.addressLine1.trim()) errors.addressLine1 = "Address line 1 is required.";
  if (!values.city.trim()) errors.city = "City is required.";
  if (!values.state.trim()) errors.state = "Province is required.";

  if (items.length === 0 && kits.length === 0) errors.items = "Add at least one item or kit.";

  for (const line of kits) {
    if (!choicesComplete(line.kit, line.choices)) {
      errors[`kit.${line.key}.choices`] = "Choose an option for every part.";
    }
    const max = line.kit.available ? Math.min(MAX_KITS_PER_LINE, line.kit.availableQuantity) : 0;
    if (max <= 0) {
      errors[`kit.${line.key}.quantity`] = "This kit is out of stock.";
    } else if (!Number.isInteger(line.quantity) || line.quantity < 1) {
      errors[`kit.${line.key}.quantity`] = "Quantity must be at least 1.";
    } else if (line.quantity > max) {
      errors[`kit.${line.key}.quantity`] = `Only ${max} available.`;
    }
  }

  for (const item of items) {
    if (item.variants.length > 0 && !item.variantId) {
      errors[`item.${item.key}.variant`] = "Choose the size or colour.";
    }
    const stock = stockFor(item);
    if (stock <= 0) {
      errors[`item.${item.key}.quantity`] = "This item is out of stock.";
    } else if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      errors[`item.${item.key}.quantity`] = "Quantity must be at least 1.";
    } else if (item.quantity > stock) {
      errors[`item.${item.key}.quantity`] = `Only ${stock} available.`;
    }
    if (!Number.isFinite(item.unitPrice) || item.unitPrice < 0) {
      errors[`item.${item.key}.price`] = "Price must be 0 or more.";
    }
  }

  if (!values.shippingMethodId) errors.shippingMethodId = "Choose a delivery method.";

  if (options.isAdmin && values.feeOverride) {
    const fee = Number(values.shippingFee);
    if (values.shippingFee.trim() === "" || !Number.isFinite(fee) || fee < 0) {
      errors.shippingFee = "Enter a delivery fee of 0 or more.";
    }
  }

  if (options.isAdmin) {
    const discount = values.discountAmount.trim() === "" ? 0 : Number(values.discountAmount);
    if (!Number.isFinite(discount) || discount < 0) {
      errors.discountAmount = "Discount must be 0 or more.";
    } else if (discount > options.goodsSubtotal + 0.001) {
      errors.discountAmount = "Discount cannot be more than the goods total.";
    } else if (discount > 0 && !values.discountReason.trim()) {
      errors.discountReason = "Add a reason for the discount.";
    }
  }

  if (values.paymentMethod === "BANK_TRANSFER" && values.paymentReceived) {
    if (!values.paymentAccountSelected) {
      errors.paymentAccountSelected = "Choose the account the money arrived in.";
    }
  }

  return errors;
}
