import type { ManualOrderChannel, ProductVariant } from "@/types/api";
import { normalizePhone } from "@/lib/validators/checkout";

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
}): ManualTotals {
  const goods = roundMoney(
    input.items.reduce((sum, item) => sum + toAmount(item.unitPrice) * item.quantity, 0),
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

  if (items.length === 0) errors.items = "Add at least one item.";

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
