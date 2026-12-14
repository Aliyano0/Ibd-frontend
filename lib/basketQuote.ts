import { deliveryCostFor, formatRs } from "@/lib/shipping";
import { isLineWrapped } from "@/lib/giftWrap";
import { choicesKey, kitRequests } from "@/lib/cartKits";
import type { CartKit } from "@/store/useCartStore";
import type { KitChoices } from "@/types/kits";
import type { ShippingMethod } from "@/types/api";
import type {
  BasketQuote,
  QuoteDiscountSource,
  QuoteLine,
  QuoteNextTier,
  QuotePromo,
  QuoteRequest,
  QuoteSpendHint,
} from "@/types/quote";

/**
 * Pure helpers for the basket quote (frontend spec 054 FE 4b). The server decides every price; nothing here
 * calculates a deal. This file builds the request, picks which numbers to show, and words the hints.
 */

export const QUOTE_FAILED_MESSAGE = "Could not refresh prices. Showing regular prices.";

interface CartLineForQuote {
  id: string;
  variantId?: string;
  quantity: number;
  giftWrap?: boolean;
  giftWrapAvailable?: boolean;
}

/**
 * The request for the cart as it stands. One request line per cart line, in cart order, so a quote line's `index`
 * is the cart line's position. Gift wrap is sent exactly as the order will send it (`isLineWrapped`).
 */
export function buildQuoteRequest(
  items: ReadonlyArray<CartLineForQuote>,
  options: {
    promoCode?: string | null;
    shippingMethodId?: string | null;
    /** The address's region, as `quoteDestination` words it; null until a province is chosen */
    destination?: QuoteRequest["destination"] | null;
    giftWrapEnabled: boolean;
    /** Kit lines, in cart order (spec 054 FE 5b) */
    kits?: ReadonlyArray<CartKit>;
  },
): QuoteRequest {
  const kits = kitRequests(options.kits ?? []);
  return {
    items: items.map((item) => ({
      productId: item.id,
      ...(item.variantId ? { variantId: item.variantId } : {}),
      quantity: item.quantity,
      ...(isLineWrapped(item, options.giftWrapEnabled) ? { giftWrap: true } : {}),
    })),
    ...(kits.length > 0 ? { kits } : {}),
    ...(options.promoCode ? { promoCode: options.promoCode } : {}),
    ...(options.shippingMethodId ? { shippingMethodId: options.shippingMethodId } : {}),
    ...(options.destination ? { destination: options.destination } : {}),
  };
}

/** Which cart lines a priced subtotal is for: product, option and quantity of each line (gift wrap, code and delivery do not change the goods price). */
export function itemsKey(
  items: ReadonlyArray<{ id: string; variantId?: string; quantity: number }>,
  kits: ReadonlyArray<{ kitId: string; quantity: number; choices?: KitChoices | null }> = [],
): string {
  const lines = items.map((i) => [i.id, i.variantId ?? null, i.quantity]);
  // Kits join the key only when there are some, so a cart without kits keeps the key it always had
  return JSON.stringify(
    kits.length > 0
      ? [lines, kits.map((k) => [k.kitId, choicesKey(k.choices), k.quantity])]
      : lines,
  );
}

/** Same request, same key: used to skip a repeat call and to tell whether a quote still matches the cart. */
export function quoteKey(request: QuoteRequest): string {
  return JSON.stringify([
    request.items.map((i) => [i.productId, i.variantId ?? null, i.quantity, i.giftWrap === true]),
    (request.kits ?? []).map((k) => [k.kitId, choicesKey(k.choices), k.quantity]),
    request.promoCode ?? null,
    request.shippingMethodId ?? null,
    request.destination ? [request.destination.state, request.destination.city ?? null] : null,
  ]);
}

/** What the summary shows. From the quote when there is one, else the regular prices the cart already holds. */
export interface PricingView {
  /** Goods after item prices (sales, quantity deals), before spend and save and the code */
  subtotal: number;
  /** What sales and quantity deals already took off (inside `subtotal`) */
  itemSavings: number;
  itemSavingsName: string | null;
  discount: number;
  discountSource: QuoteDiscountSource;
  /** "Discount (EID10)" or "Spend and save (Rs. 200 off over Rs. 3,000)"; null when there is no discount */
  discountLabel: string | null;
  giftWrapTotal: number;
  shippingCost: number;
  total: number;
  /** False when the quote failed or is not there yet: these are the regular prices, with no deals */
  fromQuote: boolean;
}

export function resolveTotals(input: {
  quote: BasketQuote | null;
  /** Cart total at the prices stored on each line */
  localSubtotal: number;
  localGiftWrapTotal: number;
  /** The chosen method at the price of the address's region (`methodsForRegion`) */
  shippingMethod: ShippingMethod | null | undefined;
  /** The quote is for an earlier method, region or cart; a newer one is on the way */
  stale?: boolean;
}): PricingView {
  const { quote, localSubtotal, localGiftWrapTotal, shippingMethod, stale = false } = input;

  if (!quote) {
    const shippingCost = deliveryCostFor(shippingMethod, localSubtotal);
    return {
      subtotal: localSubtotal,
      itemSavings: 0,
      itemSavingsName: null,
      discount: 0,
      discountSource: null,
      discountLabel: null,
      giftWrapTotal: localGiftWrapTotal,
      shippingCost,
      total: localSubtotal + shippingCost + localGiftWrapTotal,
      fromQuote: false,
    };
  }

  const { totals } = quote;
  // A quote made for another delivery method or another region (the shopper just switched): delivery follows the
  // chosen method by the same rule, on the quote's own subtotal, until the new quote lands.
  const quotedForOtherDelivery =
    stale ||
    (!!shippingMethod && !!quote.shipping && quote.shipping.methodId !== shippingMethod.id);
  const shippingCost = quotedForOtherDelivery
    ? deliveryCostFor(shippingMethod, totals.subtotal)
    : totals.shippingCost;
  const total = quotedForOtherDelivery
    ? totals.subtotal - totals.discountAmount + totals.giftWrapTotal + shippingCost
    : totals.total;

  let discountLabel: string | null = null;
  if (totals.discountAmount > 0) {
    if (totals.discountSource === "PROMO" && quote.promo.status === "applied") {
      discountLabel = `Discount (${quote.promo.code})`;
    } else if (totals.discountSource === "SPEND_AND_SAVE" && quote.spend.applied) {
      discountLabel = `Spend and save (${quote.spend.applied.dealName})`;
    } else {
      discountLabel = "Discount";
    }
  }

  return {
    subtotal: totals.subtotal,
    itemSavings: quote.itemSavings.amount,
    itemSavingsName: quote.itemSavings.name,
    discount: totals.discountAmount,
    discountSource: totals.discountSource,
    discountLabel,
    giftWrapTotal: totals.giftWrapTotal,
    shippingCost,
    total,
    fromQuote: true,
  };
}

/** "Add Rs. 2,300 of full-price items to save Rs. 500" */
export function spendHintText(hint: QuoteSpendHint): string {
  return `Add ${formatRs(hint.remaining)} of full-price items to save ${formatRs(hint.savingAtMinimum)}`;
}

/** "Add 3 more to pay Rs. 800 each" */
export function nextTierText(tier: QuoteNextTier): string {
  return `Add ${tier.unitsToAdd} more to pay ${formatRs(tier.unitPriceAtTier)} each`;
}

/** The name of the deal that priced a line below its regular price, or null for a full-price line. */
export function lineDealName(line: QuoteLine | undefined): string | null {
  if (!line || !line.dealType || !(line.unitPrice < line.regularUnitPrice)) return null;
  return line.dealName;
}

/** The code the shopper typed that the server accepted and used; null otherwise. */
export function appliedPromoCode(quote: BasketQuote | null): string | null {
  return quote?.promo.status === "applied" ? quote.promo.code : null;
}

/** A code the server accepted but did not use because spend and save saves at least as much. */
export function promoBeatenText(promo: QuotePromo): string | null {
  return promo.status === "beaten" ? promo.message : null;
}

/** "10% off" or "Rs. 200 off" for the applied-code chip. */
export function promoOffText(promo: Extract<QuotePromo, { status: "applied" }>): string {
  return promo.discountType === "PERCENTAGE"
    ? `${promo.discountValue}% off`
    : `${formatRs(promo.discountAmount)} off`;
}
