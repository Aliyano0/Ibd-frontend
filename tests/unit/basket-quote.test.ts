import { describe, it, expect } from "vitest";
import {
  buildQuoteRequest,
  quoteKey,
  resolveTotals,
  spendHintText,
  nextTierText,
  lineDealName,
  appliedPromoCode,
  promoOffText,
} from "@/lib/basketQuote";
import { freeShippingProgressFor } from "@/lib/shipping";
import type { ShippingMethod } from "@/types/api";
import type { BasketQuote, QuoteLine } from "@/types/quote";

const method = (over: Partial<ShippingMethod> = {}): ShippingMethod =>
  ({
    id: "std",
    name: "Standard",
    code: "standard",
    baseCost: 250,
    conditionalCost: 250,
    freeShippingThreshold: 3000,
    duration: "3-5 days",
    isActive: true,
    ...over,
  }) as ShippingMethod;

const quote = (over: Partial<BasketQuote> = {}, totals: Partial<BasketQuote["totals"]> = {}) =>
  ({
    lines: [],
    unavailable: [],
    kits: [],
    totals: {
      subtotal: 2700,
      discountAmount: 0,
      discountSource: null,
      shippingCost: 250,
      giftWrapTotal: 0,
      total: 2950,
      ...totals,
    },
    itemSavings: { amount: 300, name: "Buy 3 save 10%" },
    spend: { applied: null, hint: null },
    promo: { status: "none" },
    shipping: { methodId: "std", cost: 250 },
    ...over,
  }) as BasketQuote;

describe("buildQuoteRequest", () => {
  const items = [
    { id: "p1", quantity: 2 },
    { id: "p2", variantId: "v9", quantity: 1, giftWrap: true, giftWrapAvailable: true },
  ];

  it("sends one line per cart line, in cart order, with the chosen option", () => {
    const req = buildQuoteRequest(items, {
      promoCode: "EID10",
      shippingMethodId: "std",
      giftWrapEnabled: true,
    });
    expect(req.items).toEqual([
      { productId: "p1", quantity: 2 },
      { productId: "p2", variantId: "v9", quantity: 1, giftWrap: true },
    ]);
    expect(req.promoCode).toBe("EID10");
    expect(req.shippingMethodId).toBe("std");
  });

  it("sends gift wrap exactly as the order will: not when the owner switched it off", () => {
    const req = buildQuoteRequest(items, { giftWrapEnabled: false });
    expect(req.items[1]).toEqual({ productId: "p2", variantId: "v9", quantity: 1 });
    expect(req.promoCode).toBeUndefined();
    expect(req.shippingMethodId).toBeUndefined();
  });
});

describe("quoteKey", () => {
  const base = buildQuoteRequest([{ id: "p1", quantity: 2 }], { giftWrapEnabled: false });

  it("is the same for the same request and changes with anything the price depends on", () => {
    expect(quoteKey(base)).toBe(
      quoteKey(buildQuoteRequest([{ id: "p1", quantity: 2 }], { giftWrapEnabled: false })),
    );
    const other = (o: Parameters<typeof buildQuoteRequest>[1], q = 2) =>
      quoteKey(buildQuoteRequest([{ id: "p1", quantity: q }], o));
    expect(other({ giftWrapEnabled: false }, 3)).not.toBe(quoteKey(base));
    expect(other({ giftWrapEnabled: false, promoCode: "X" })).not.toBe(quoteKey(base));
    expect(other({ giftWrapEnabled: false, shippingMethodId: "std" })).not.toBe(quoteKey(base));
  });
});

describe("resolveTotals", () => {
  it("without a quote shows regular prices, delivery by the method's rule, and no discount", () => {
    const view = resolveTotals({
      quote: null,
      localSubtotal: 1000,
      localGiftWrapTotal: 200,
      shippingMethod: method(),
    });
    expect(view).toMatchObject({
      subtotal: 1000,
      discount: 0,
      shippingCost: 250,
      giftWrapTotal: 200,
      total: 1450,
      fromQuote: false,
    });
  });

  it("free delivery at the threshold on the regular subtotal", () => {
    const view = resolveTotals({
      quote: null,
      localSubtotal: 3000,
      localGiftWrapTotal: 0,
      shippingMethod: method(),
    });
    expect(view.shippingCost).toBe(0);
    expect(view.total).toBe(3000);
  });

  it("with a quote shows the server's numbers, untouched", () => {
    const view = resolveTotals({
      quote: quote(),
      localSubtotal: 3000,
      localGiftWrapTotal: 0,
      shippingMethod: method(),
    });
    expect(view).toMatchObject({
      subtotal: 2700,
      itemSavings: 300,
      itemSavingsName: "Buy 3 save 10%",
      shippingCost: 250,
      total: 2950,
      fromQuote: true,
    });
  });

  it("names the discount by what gave it", () => {
    const promo = resolveTotals({
      quote: quote(
        {
          promo: {
            status: "applied",
            code: "EID10",
            discountType: "PERCENTAGE",
            discountValue: 10,
            discountAmount: 270,
          },
        },
        { discountAmount: 270, discountSource: "PROMO", total: 2680 },
      ),
      localSubtotal: 3000,
      localGiftWrapTotal: 0,
      shippingMethod: method(),
    });
    expect(promo.discountLabel).toBe("Discount (EID10)");

    const spend = resolveTotals({
      quote: quote(
        {
          spend: {
            applied: {
              dealId: "sd",
              dealName: "Rs. 200 off over Rs. 2,500",
              minimum: 2500,
              saving: 200,
              dealEndsAt: null,
            },
            hint: null,
          },
        },
        { discountAmount: 200, discountSource: "SPEND_AND_SAVE", total: 2750 },
      ),
      localSubtotal: 3000,
      localGiftWrapTotal: 0,
      shippingMethod: method(),
    });
    expect(spend.discountLabel).toBe("Spend and save (Rs. 200 off over Rs. 2,500)");
  });

  it("follows a newly chosen delivery method until its own quote lands", () => {
    const view = resolveTotals({
      quote: quote(), // quoted for "std": 250
      localSubtotal: 3000,
      localGiftWrapTotal: 0,
      shippingMethod: method({
        id: "express",
        baseCost: 500,
        conditionalCost: 500,
        freeShippingThreshold: null,
      }),
    });
    expect(view.shippingCost).toBe(500);
    expect(view.total).toBe(2700 + 500);
  });
});

describe("wording", () => {
  it("words the spend and save hint and the next tier from the quote's numbers", () => {
    expect(
      spendHintText({
        dealId: "d",
        dealName: "n",
        minimum: 5000,
        remaining: 2300,
        savingAtMinimum: 500,
      }),
    ).toBe("Add Rs. 2,300 of full-price items to save Rs. 500");
    expect(
      nextTierText({
        dealId: "d",
        dealName: "n",
        minQuantity: 6,
        unitsToAdd: 3,
        discountType: "PERCENTAGE",
        value: 20,
        unitPriceAtTier: 800,
      }),
    ).toBe("Add 3 more to pay Rs. 800 each");
  });

  it("names a deal only on a line that is really below its regular price", () => {
    const line = (over: Partial<QuoteLine>) =>
      ({
        dealType: "QUANTITY",
        dealName: "Buy 3",
        unitPrice: 900,
        regularUnitPrice: 1000,
        ...over,
      }) as QuoteLine;
    expect(lineDealName(line({}))).toBe("Buy 3");
    expect(lineDealName(line({ unitPrice: 1000 }))).toBeNull();
    expect(lineDealName(line({ dealType: null }))).toBeNull();
    expect(lineDealName(undefined)).toBeNull();
  });

  it("reports an applied code, and not a refused or beaten one", () => {
    const applied = quote({
      promo: {
        status: "applied",
        code: "EID10",
        discountType: "FIXED_AMOUNT",
        discountValue: 100,
        discountAmount: 100,
      },
    });
    expect(appliedPromoCode(applied)).toBe("EID10");
    expect(appliedPromoCode(quote({ promo: { status: "invalid", message: "x" } }))).toBeNull();
    expect(
      appliedPromoCode(
        quote({ promo: { status: "beaten", code: "A", wouldSave: 1, message: "m" } }),
      ),
    ).toBeNull();
    expect(appliedPromoCode(null)).toBeNull();
    if (applied.promo.status === "applied") expect(promoOffText(applied.promo)).toBe("Rs. 100 off");
  });
});

describe("freeShippingProgressFor", () => {
  it("measures the goods after item prices against the method's threshold", () => {
    expect(freeShippingProgressFor(method(), 2700)).toEqual({
      threshold: 3000,
      remaining: 300,
      isEligible: false,
      percentage: 90,
    });
    expect(freeShippingProgressFor(method(), 3500)).toMatchObject({
      remaining: 0,
      isEligible: true,
      percentage: 100,
    });
    expect(freeShippingProgressFor(method({ freeShippingThreshold: null }), 100)).toBeNull();
    expect(freeShippingProgressFor(undefined, 100)).toBeNull();
  });
});
