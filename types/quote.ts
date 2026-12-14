import type { KitRequest, QuoteKit } from "@/types/kits";

/**
 * The basket quote (frontend spec 054 FE 4b, backend spec 057 BE 3b): the answer of `POST /orders/quote`.
 * The server prices the whole basket (sales, quantity deals, spend and save, promo code, delivery, gift wrap);
 * the storefront only shows it. `totals.total` is the order's `expectedTotal`.
 */

export type QuoteDealType = "SALE" | "QUANTITY" | "KIT" | null;

export interface QuoteNextTier {
  dealId: string;
  dealName: string;
  minQuantity: number;
  unitsToAdd: number;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  value: number;
  unitPriceAtTier: number;
}

export interface QuoteLine {
  /** Position of the line in the request: the cart line it prices */
  index: number;
  productId: string;
  variantId: string | null;
  name: string;
  variantName: string | null;
  quantity: number;
  regularUnitPrice: number;
  unitPrice: number;
  lineTotal: number;
  dealType: QuoteDealType;
  dealName: string | null;
  dealEndsAt: string | null;
  savingsPerUnit: number;
  nextTier: QuoteNextTier | null;
  giftWrap: boolean;
  giftWrapFee: number;
  inStock: boolean;
  availableQuantity: number | null;
}

export type QuoteUnavailableReason =
  "PRODUCT_UNAVAILABLE" | "OPTION_UNAVAILABLE" | "OPTION_REQUIRED";

export interface QuoteUnavailable {
  index: number;
  productId: string;
  variantId: string | null;
  reason: QuoteUnavailableReason;
  message: string;
}

export type QuoteDiscountSource = "PROMO" | "SPEND_AND_SAVE" | null;

export interface QuoteTotals {
  /** Goods after item prices, before spend and save and the code */
  subtotal: number;
  discountAmount: number;
  discountSource: QuoteDiscountSource;
  shippingCost: number;
  giftWrapTotal: number;
  total: number;
}

export interface QuoteSpendApplied {
  dealId: string;
  dealName: string;
  minimum: number;
  saving: number;
  dealEndsAt: string | null;
}

export interface QuoteSpendHint {
  dealId: string;
  dealName: string;
  minimum: number;
  remaining: number;
  savingAtMinimum: number;
}

export type QuotePromo =
  | { status: "none" }
  | {
      status: "applied";
      code: string;
      discountType: "PERCENTAGE" | "FIXED_AMOUNT";
      discountValue: number;
      discountAmount: number;
    }
  | { status: "invalid"; message: string }
  | { status: "beaten"; code: string; wouldSave: number; message: string };

export interface BasketQuote {
  lines: QuoteLine[];
  unavailable: QuoteUnavailable[];
  /** Kit lines, in the order they were sent (spec 054 FE 5b) */
  kits: QuoteKit[];
  totals: QuoteTotals;
  itemSavings: { amount: number; name: string | null };
  spend: { applied: QuoteSpendApplied | null; hint: QuoteSpendHint | null };
  promo: QuotePromo;
  shipping: { methodId: string; cost: number } | null;
  /** Delivery is priced by region and no province was sent: the totals are goods only (backend spec 063) */
  deliveryPending?: boolean;
}

export interface QuoteRequestItem {
  productId: string;
  variantId?: string;
  quantity: number;
  giftWrap?: boolean;
}

export interface QuoteRequest {
  items: QuoteRequestItem[];
  /** Kit lines; none when the cart holds no kit */
  kits?: KitRequest[];
  promoCode?: string;
  shippingMethodId?: string;
  /** Where it goes: the region's province, and the city for Karachi (spec 060) */
  destination?: { state: string; city?: string };
}
