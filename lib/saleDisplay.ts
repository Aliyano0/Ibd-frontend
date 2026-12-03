import type { Product, ProductQuantityDeal, ProductVariant } from "@/types/api";

/**
 * How a timed sale shows on the storefront (frontend spec 054 FE 2, backend spec 057).
 *
 * The API decides every price; this only chooses what to show. Rules (owner, 2026-12-02):
 * - While a sale is live the struck-through price is the **regular price** and an old `originalPrice` markdown is
 *   ignored. After the sale it comes back (until the old markdowns are retired).
 * - A sale whose end has passed is hidden even when the cached page still carries it. `now` is `null` on the server
 *   and during hydration (see hooks/useNow.ts): then the page shows what it was built with.
 * - "Ends …" names the last day the sale is valid in Pakistan time (the end moment is not included), or "today".
 *   No countdown.
 */

const PKT_ZONE = "Asia/Karachi";

const DAY_FORMAT = new Intl.DateTimeFormat("en-CA", {
  timeZone: PKT_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const LABEL_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: PKT_ZONE,
  day: "numeric",
  month: "long",
});

/** "2026-04-15" for a moment, as the date in Pakistan. */
const pktDay = (ms: number) => DAY_FORMAT.format(new Date(ms));

/** Has the sale's end passed? Unknown time (`null`) or no end: not ended. The end moment itself is past. */
export function saleHasEnded(saleEndsAt: string | null | undefined, now: number | null): boolean {
  if (!saleEndsAt || now === null) return false;
  const end = new Date(saleEndsAt).getTime();
  return !Number.isNaN(end) && now >= end;
}

/**
 * "Ends 15 April", or "Ends today" when that is the last day. A sale ending at 12:00 am on 16 April reads
 * "Ends 15 April": the end moment is not included, so 15 April is the last day. `now` unknown: always the date.
 */
export function saleEndsLabel(
  saleEndsAt: string | null | undefined,
  now: number | null,
): string | null {
  if (!saleEndsAt) return null;
  const end = new Date(saleEndsAt).getTime();
  if (Number.isNaN(end)) return null;
  const lastValid = end - 1;
  if (now !== null && pktDay(lastValid) === pktDay(now)) return "Ends today";
  return `Ends ${LABEL_FORMAT.format(new Date(lastValid))}`;
}

/** Whole percent off, rounded: 0 when there is no saving. */
export function percentOff(regular: number, sale: number): number {
  if (!(regular > 0) || !(sale < regular)) return 0;
  return Math.round(((regular - sale) / regular) * 100);
}

export interface PriceView {
  /** What the shopper pays per unit */
  amount: number;
  /** The struck-through price, or null */
  was: number | null;
  /** "20% OFF" figure, or null */
  percentOff: number | null;
  /** "Ends 15 April" / "Ends today", only while a sale is live */
  endsLabel: string | null;
  /** True when a live sale (not an old markdown) set the price */
  onSale: boolean;
  /** The product has options of different prices: show "From" */
  from: boolean;
}

/**
 * The price a card shows. With options, the lowest of their prices ("From" when they differ). A live sale shows
 * its price; otherwise an old markdown shows as before, only next to the product's own price.
 */
export function cardPriceView(
  product: Pick<
    Product,
    "price" | "originalPrice" | "variantOptions" | "salePrice" | "regularPrice" | "saleEndsAt"
  >,
  now: number | null = null,
): PriceView {
  const price = Number(product.price);
  const options = product.variantOptions;
  const from = options?.priceVaries ?? false;
  const live = !saleHasEnded(product.saleEndsAt, now);

  const saleAmount = options
    ? (options.fromSalePrice ?? null)
    : product.salePrice != null
      ? Number(product.salePrice)
      : null;
  if (live && saleAmount != null) {
    const regular = options ? options.fromPrice : Number(product.regularPrice ?? price);
    if (saleAmount < regular) {
      return {
        amount: saleAmount,
        was: regular,
        percentOff: percentOff(regular, saleAmount),
        endsLabel: saleEndsLabel(product.saleEndsAt, now),
        onSale: true,
        from,
      };
    }
  }

  const amount = options?.fromPrice ?? price;
  const original = Number(product.originalPrice ?? 0);
  const was = !from && amount === price && original > amount ? original : null;
  return {
    amount,
    was,
    percentOff: was ? percentOff(was, amount) : null,
    endsLabel: null,
    onSale: false,
    from,
  };
}

/**
 * The price on a product page or quick view for the chosen option (or the product itself). A sale on the option
 * wins; an old markdown is shown only when no sale is live.
 */
export function detailPriceView(
  product: Pick<Product, "price" | "originalPrice" | "salePrice" | "regularPrice" | "saleEndsAt">,
  variant: Pick<ProductVariant, "price" | "regularPrice" | "salePrice"> | null | undefined,
  now: number | null = null,
): PriceView {
  const live = !saleHasEnded(product.saleEndsAt, now);
  const regular = Number(
    variant ? (variant.regularPrice ?? variant.price) : (product.regularPrice ?? product.price),
  );
  const saleRaw = variant ? variant.salePrice : product.salePrice;
  if (live && saleRaw != null && Number(saleRaw) < regular) {
    const amount = Number(saleRaw);
    return {
      amount,
      was: regular,
      percentOff: percentOff(regular, amount),
      endsLabel: saleEndsLabel(product.saleEndsAt, now),
      onSale: true,
      from: false,
    };
  }
  const amount = Number(variant ? variant.price : product.price);
  const original = Number(product.originalPrice ?? 0);
  const was = original > amount ? original : null;
  return {
    amount,
    was,
    percentOff: was ? percentOff(was, amount) : null,
    endsLabel: null,
    onSale: false,
    from: false,
  };
}

// ─── Quantity deals on the product page (frontend spec 054 FE 4) ─────────────────────────────

export interface QuantityTierRow {
  minQuantity: number;
  /** Price per unit at this tier for the chosen option, or null when it is not known (options, none chosen) */
  unitPrice: number | null;
  /** "10% off" / "Rs. 50 off each", shown when there is no price to show */
  discountText: string;
}

export interface QuantityDealView {
  id: string;
  name: string;
  /** Units are counted across a group of items, not only this product */
  mixed: boolean;
  endsLabel: string | null;
  rows: QuantityTierRow[];
}

/**
 * The tier tables to show: ended deals dropped (the cached page may be older than the deal), tiers in order of
 * quantity, and the price taken from the chosen option when the product has options. The API worked every price;
 * nothing is calculated here. With options and none chosen, a tier shows its discount instead of a price.
 */
export function quantityDealViews(
  deals: ProductQuantityDeal[] | undefined,
  options: { hasOptions: boolean; variantId?: string | null },
  now: number | null,
  formatMoney: (n: number) => string,
): QuantityDealView[] {
  const views: QuantityDealView[] = [];
  for (const deal of deals ?? []) {
    if (saleHasEnded(deal.endsAt, now) || deal.tiers.length === 0) continue;
    const rows = [...deal.tiers]
      .sort((a, b) => a.minQuantity - b.minQuantity)
      .map<QuantityTierRow>((tier) => {
        let unitPrice: number | null = null;
        if (options.hasOptions) {
          const byOption = tier.variantUnitPrices;
          if (options.variantId && byOption && options.variantId in byOption) {
            unitPrice = byOption[options.variantId] ?? null;
          }
        } else {
          unitPrice = tier.unitPrice;
        }
        return {
          minQuantity: tier.minQuantity,
          unitPrice,
          discountText:
            tier.type === "PERCENTAGE"
              ? `${tier.value}% off`
              : `${formatMoney(tier.value)} off each`,
        };
      });
    views.push({
      id: deal.id,
      name: deal.name,
      mixed: deal.scope === "MIXED_GROUP",
      endsLabel: saleEndsLabel(deal.endsAt, now),
      rows,
    });
  }
  return views;
}
