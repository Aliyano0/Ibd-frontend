/**
 * Frontend spec 054 FE 4 — pure helpers for the quantity-deal and spend-and-save admin forms: tier checks that
 * mirror the API, labels, and the campaign window rule.
 */
import { describe, it, expect } from "vitest";
import {
  spendDealLabel,
  tierDiscountLabel,
  tiersSummary,
  validateQuantityDealForm,
  validateSpendDealForm,
  validateTierDrafts,
  type TierDraft,
} from "@/lib/deals";

const rs = (n: number) => `Rs. ${n}`;
const tier = (
  minQuantity: string,
  value: string,
  type: TierDraft["type"] = "PERCENTAGE",
): TierDraft => ({
  minQuantity,
  type,
  value,
});

describe("validateTierDrafts", () => {
  it("accepts a normal ladder", () => {
    expect(validateTierDrafts([tier("3", "10"), tier("6", "20")])).toBeNull();
  });
  it("needs at least one tier and at most ten", () => {
    expect(validateTierDrafts([])).toMatch(/at least one/i);
    const eleven = Array.from({ length: 11 }, (_, i) => tier(String(i + 2), String(i + 1)));
    expect(validateTierDrafts(eleven)).toMatch(/at most 10/i);
  });
  it("checks the minimum quantity (whole number, 2 to 1000)", () => {
    for (const bad of ["", "1", "1001", "2.5", "abc"]) {
      expect(validateTierDrafts([tier(bad, "10")])).toMatch(/minimum quantity/i);
    }
    expect(validateTierDrafts([tier("2", "10")])).toBeNull();
    expect(validateTierDrafts([tier("1000", "10")])).toBeNull();
  });
  it("checks the value, and 1 to 90 for a percentage only", () => {
    expect(validateTierDrafts([tier("3", "")])).toMatch(/above 0/);
    expect(validateTierDrafts([tier("3", "0")])).toMatch(/above 0/);
    expect(validateTierDrafts([tier("3", "91")])).toMatch(/between 1 and 90/);
    expect(validateTierDrafts([tier("3", "0.5")])).toMatch(/between 1 and 90/);
    expect(validateTierDrafts([tier("3", "500", "FIXED_AMOUNT")])).toBeNull();
  });
  it("refuses a repeated minimum", () => {
    expect(validateTierDrafts([tier("3", "10"), tier("3", "20")])).toMatch(/same minimum/i);
  });
  it("refuses a higher tier that gives less, but only within the same kind", () => {
    expect(validateTierDrafts([tier("3", "20"), tier("6", "10")])).toMatch(/smaller discount/i);
    // Rows typed in any order are compared in order of quantity.
    expect(validateTierDrafts([tier("6", "10"), tier("3", "20")])).toMatch(/smaller discount/i);
    expect(validateTierDrafts([tier("3", "20"), tier("6", "10", "FIXED_AMOUNT")])).toBeNull();
  });
});

describe("labels", () => {
  it("names a tier and a ladder", () => {
    expect(tierDiscountLabel({ type: "PERCENTAGE", value: 10 }, rs)).toBe("10% off");
    expect(tierDiscountLabel({ type: "FIXED_AMOUNT", value: 50 }, rs)).toBe("Rs. 50 off each");
    expect(
      tiersSummary(
        [
          { minQuantity: 6, type: "PERCENTAGE", value: 20 },
          { minQuantity: 3, type: "PERCENTAGE", value: 10 },
        ],
        rs,
      ),
    ).toBe("3+: 10% off · 6+: 20% off");
  });
  it("names a spend and save deal, with its cap", () => {
    expect(
      spendDealLabel(
        { minimum: 3000, discountType: "FIXED_AMOUNT", value: 200, maximum: null },
        rs,
      ),
    ).toBe("Spend Rs. 3000, save Rs. 200");
    expect(
      spendDealLabel({ minimum: 3000, discountType: "PERCENTAGE", value: 10, maximum: 500 }, rs),
    ).toBe("Spend Rs. 3000, save 10% (up to Rs. 500)");
    expect(
      spendDealLabel({ minimum: 3000, discountType: "PERCENTAGE", value: 10, maximum: null }, rs),
    ).toBe("Spend Rs. 3000, save 10%");
  });
});

const START = "2026-04-01T00:00:00.000Z";
const quantityBase = {
  name: "Notebooks",
  scope: "SAME_PRODUCT" as const,
  targets: { products: ["p1"] },
  tiers: [],
  startsAt: START,
  endsAt: null,
};
const rows = [tier("3", "10")];

describe("validateQuantityDealForm", () => {
  it("accepts a deal with no end date", () => {
    expect(validateQuantityDealForm(quantityBase, rows)).toBeNull();
  });
  it("needs a name, a target and a start", () => {
    expect(validateQuantityDealForm({ ...quantityBase, name: " " }, rows)).toMatch(/name/i);
    expect(validateQuantityDealForm({ ...quantityBase, targets: {} }, rows)).toMatch(
      /at least one/i,
    );
    expect(validateQuantityDealForm({ ...quantityBase, startsAt: null }, rows)).toMatch(/starts/i);
  });
  it("reports a tier problem before the dates", () => {
    expect(
      validateQuantityDealForm({ ...quantityBase, startsAt: null }, [tier("1", "10")]),
    ).toMatch(/minimum quantity/i);
  });
  it("refuses an end that is not after the start", () => {
    expect(validateQuantityDealForm({ ...quantityBase, endsAt: START }, rows)).toMatch(
      /after the start/i,
    );
  });
  it("keeps a deal inside its campaign", () => {
    const campaign = {
      startsAt: START,
      endsAt: "2026-04-30T00:00:00.000Z",
      isActive: true,
    };
    expect(validateQuantityDealForm(quantityBase, rows, campaign)).toBeNull();
    expect(
      validateQuantityDealForm(
        { ...quantityBase, endsAt: "2026-05-02T00:00:00.000Z" },
        rows,
        campaign,
      ),
    ).toMatch(/ends after its campaign/i);
    expect(
      validateQuantityDealForm(
        { ...quantityBase, startsAt: "2026-03-01T00:00:00.000Z" },
        rows,
        campaign,
      ),
    ).toMatch(/starts before its campaign/i);
    expect(validateQuantityDealForm(quantityBase, rows, { ...campaign, isActive: false })).toMatch(
      /switched off/i,
    );
  });
});

const spendBase = {
  name: "Rs. 200 off",
  minimum: 3000,
  discountType: "FIXED_AMOUNT" as const,
  value: 200,
  maximum: null,
  startsAt: START,
  endsAt: null,
};

describe("validateSpendDealForm", () => {
  it("accepts fixed and percentage deals", () => {
    expect(validateSpendDealForm(spendBase)).toBeNull();
    expect(
      validateSpendDealForm({ ...spendBase, discountType: "PERCENTAGE", value: 10, maximum: 500 }),
    ).toBeNull();
  });
  it("checks minimum and saving", () => {
    expect(validateSpendDealForm({ ...spendBase, minimum: 0 })).toMatch(/minimum spend/i);
    expect(validateSpendDealForm({ ...spendBase, minimum: Number.NaN })).toMatch(/minimum spend/i);
    expect(validateSpendDealForm({ ...spendBase, value: 0 })).toMatch(/saving above 0/i);
    expect(validateSpendDealForm({ ...spendBase, discountType: "PERCENTAGE", value: 95 })).toMatch(
      /between 1 and 90/,
    );
  });
  it("allows a maximum on a percentage deal only", () => {
    expect(validateSpendDealForm({ ...spendBase, maximum: 500 })).toMatch(/percentage deal/i);
    expect(
      validateSpendDealForm({ ...spendBase, discountType: "PERCENTAGE", value: 10, maximum: 0 }),
    ).toMatch(/above 0/);
  });
  it("checks the dates and the campaign window", () => {
    expect(validateSpendDealForm({ ...spendBase, startsAt: null })).toMatch(/starts/i);
    expect(validateSpendDealForm({ ...spendBase, endsAt: START })).toMatch(/after the start/i);
    expect(
      validateSpendDealForm(spendBase, {
        startsAt: "2026-04-10T00:00:00.000Z",
        endsAt: null,
        isActive: true,
      }),
    ).toMatch(/starts before its campaign/i);
  });
});

import { quantityDealViews } from "@/lib/saleDisplay";
import type { ProductQuantityDeal } from "@/types/api";

describe("quantityDealViews (product page tier table)", () => {
  const deal: ProductQuantityDeal = {
    id: "qd1",
    name: "Buy more",
    scope: "SAME_PRODUCT",
    endsAt: "2026-04-15T19:00:00.000Z",
    tiers: [
      {
        minQuantity: 6,
        type: "PERCENTAGE",
        value: 20,
        unitPrice: 800,
        variantUnitPrices: { v1: 1600, v2: null },
      },
      {
        minQuantity: 3,
        type: "PERCENTAGE",
        value: 10,
        unitPrice: 900,
        variantUnitPrices: { v1: 1800, v2: 90 },
      },
    ],
  };
  const before = new Date("2026-04-10T00:00:00.000Z").getTime();

  it("lists tiers in order of quantity, with the product's own price when it has no options", () => {
    const [view] = quantityDealViews([deal], { hasOptions: false }, before, rs);
    expect(view!.rows.map((r) => [r.minQuantity, r.unitPrice])).toEqual([
      [3, 900],
      [6, 800],
    ]);
    expect(view!.endsLabel).toBe("Ends 15 April");
    expect(view!.mixed).toBe(false);
  });

  it("takes the price of the chosen option, and shows the discount until one is chosen", () => {
    const chosen = quantityDealViews([deal], { hasOptions: true, variantId: "v1" }, before, rs)[0]!;
    expect(chosen.rows.map((r) => r.unitPrice)).toEqual([1800, 1600]);
    const none = quantityDealViews([deal], { hasOptions: true }, before, rs)[0]!;
    expect(none.rows.map((r) => [r.unitPrice, r.discountText])).toEqual([
      [null, "10% off"],
      [null, "20% off"],
    ]);
  });

  it("keeps a skipped (null) tier price null instead of inventing one", () => {
    const view = quantityDealViews([deal], { hasOptions: true, variantId: "v2" }, before, rs)[0]!;
    expect(view.rows.map((r) => r.unitPrice)).toEqual([90, null]);
  });

  it("drops a deal whose end has passed, even from a cached page, and keeps one with no end", () => {
    const after = new Date("2026-04-15T19:00:00.000Z").getTime();
    expect(quantityDealViews([deal], { hasOptions: false }, after, rs)).toEqual([]);
    expect(quantityDealViews([deal], { hasOptions: false }, null, rs)).toHaveLength(1);
    expect(
      quantityDealViews([{ ...deal, endsAt: null }], { hasOptions: false }, after, rs),
    ).toHaveLength(1);
  });

  it("copes with no deals, and marks a mixed group", () => {
    expect(quantityDealViews(undefined, { hasOptions: false }, before, rs)).toEqual([]);
    expect(quantityDealViews([], { hasOptions: false }, before, rs)).toEqual([]);
    const mixed = quantityDealViews(
      [{ ...deal, scope: "MIXED_GROUP" }],
      { hasOptions: false },
      before,
      rs,
    );
    expect(mixed[0]!.mixed).toBe(true);
  });
});
