/**
 * Manual-order helpers (spec 051, backend 054). The form shows a total before anything is sent and
 * the server recomputes it; these tests keep the two in step for the rules a shop clerk can hit:
 * a hidden product, a staff-only price, a changed delivery fee, a discount on the goods total.
 */
import { describe, expect, it } from "vitest";
import { deliveryCostFor } from "@/lib/shipping";
import {
  MANUAL_CHANNELS,
  cataloguePriceFor,
  itemLabel,
  manualChannelLabel,
  manualOrderTotals,
  roundMoney,
  stockFor,
  toAmount,
  validateManualOrderForm,
  type ManualDraftItem,
  type ManualOrderFormValues,
} from "@/lib/manualOrder";
import type { ShippingMethod } from "@/types/api";

const method = (over: Partial<ShippingMethod> = {}): ShippingMethod => ({
  id: "sm_1",
  name: "Standard delivery",
  code: "standard",
  duration: "3–5 days",
  baseCost: 150,
  ...over,
});

const draft = (over: Partial<ManualDraftItem> = {}): ManualDraftItem => ({
  key: "p1:base",
  productId: "p1",
  productName: "Rollerball Pen",
  sku: "PEN-1",
  productPrice: 400,
  productStock: 5,
  isActive: true,
  giftWrapAvailable: true,
  variants: [],
  variantId: null,
  quantity: 1,
  priceOverride: false,
  unitPrice: 400,
  giftWrap: false,
  giftMessage: "",
  ...over,
});

const values = (over: Partial<ManualOrderFormValues> = {}): ManualOrderFormValues => ({
  channel: "PHONE",
  fullName: "Ayesha Khan",
  phoneNumber: "03001234567",
  email: "",
  addressLine1: "12 Mall Road",
  addressLine2: "",
  city: "Lahore",
  state: "Punjab",
  postalCode: "",
  shippingMethodId: "sm_1",
  feeOverride: false,
  shippingFee: "",
  discountAmount: "",
  discountReason: "",
  paymentMethod: "COD",
  paymentReceived: false,
  paymentAccountSelected: "",
  notes: "",
  ...over,
});

describe("money helpers", () => {
  it("reads decimal strings from the API as numbers", () => {
    expect(toAmount("950.00")).toBe(950);
    expect(toAmount(null)).toBe(0);
    expect(toAmount(undefined)).toBe(0);
    expect(toAmount("not a number")).toBe(0);
  });

  it("rounds sums to two decimals", () => {
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
  });
});

describe("deliveryCostFor", () => {
  it("charges the base cost when the method has no threshold", () => {
    expect(deliveryCostFor(method(), 0)).toBe(150);
  });

  it("is free at or above the threshold", () => {
    const m = method({ baseCost: 200, freeShippingThreshold: 5000, conditionalCost: 150 });
    expect(deliveryCostFor(m, 5000)).toBe(0);
    expect(deliveryCostFor(m, 6000)).toBe(0);
  });

  it("uses the conditional cost below the threshold, falling back to the base", () => {
    expect(
      deliveryCostFor(
        method({ baseCost: 200, freeShippingThreshold: 5000, conditionalCost: 150 }),
        4999,
      ),
    ).toBe(150);
    expect(deliveryCostFor(method({ baseCost: 200, freeShippingThreshold: 5000 }), 100)).toBe(200);
  });

  it("is 0 without a method", () => {
    expect(deliveryCostFor(null, 1000)).toBe(0);
  });
});

describe("manualOrderTotals", () => {
  it("adds goods, one gift-wrap fee per wrapped line, delivery, then the discount", () => {
    const totals = manualOrderTotals({
      items: [
        { unitPrice: 400, quantity: 2, giftWrap: true },
        { unitPrice: 250, quantity: 1, giftWrap: false },
      ],
      giftWrapFee: 100,
      giftWrapEnabled: true,
      shippingCost: 150,
      discountAmount: 50,
    });
    expect(totals).toEqual({
      goods: 1050,
      giftWrap: 100,
      delivery: 150,
      discount: 50,
      total: 1250,
    });
  });

  it("ignores gift wrap while the feature is off", () => {
    const totals = manualOrderTotals({
      items: [{ unitPrice: 400, quantity: 1, giftWrap: true }],
      giftWrapFee: 100,
      giftWrapEnabled: false,
      shippingCost: 0,
      discountAmount: 0,
    });
    expect(totals.giftWrap).toBe(0);
    expect(totals.total).toBe(400);
  });

  it("never discounts more than the goods and never goes below zero", () => {
    const totals = manualOrderTotals({
      items: [{ unitPrice: 400, quantity: 1, giftWrap: false }],
      giftWrapFee: 100,
      giftWrapEnabled: false,
      shippingCost: 150,
      discountAmount: 1000,
    });
    expect(totals.discount).toBe(400);
    // Delivery is still payable, so the total stops at the delivery cost.
    expect(totals.total).toBe(150);
  });

  it("allows a zero total", () => {
    const totals = manualOrderTotals({
      items: [{ unitPrice: 400, quantity: 1, giftWrap: false }],
      giftWrapFee: 0,
      giftWrapEnabled: false,
      shippingCost: 0,
      discountAmount: 400,
    });
    expect(totals.total).toBe(0);
  });
});

describe("draft line helpers", () => {
  it("uses the chosen variant's price and stock", () => {
    const item = draft({
      variants: [
        {
          id: "v1",
          productId: "p1",
          name: "Green",
          sku: "PEN-GRN",
          price: "450.00",
          stockQuantity: 2,
          attributes: {},
        },
      ],
      variantId: "v1",
    });
    expect(cataloguePriceFor(item)).toBe(450);
    expect(stockFor(item)).toBe(2);
    expect(itemLabel(item)).toBe("Rollerball Pen — Green");
  });

  it("falls back to the product when no variant is chosen", () => {
    expect(cataloguePriceFor(draft())).toBe(400);
    expect(stockFor(draft())).toBe(5);
    expect(itemLabel(draft())).toBe("Rollerball Pen");
  });
});

describe("manualChannelLabel", () => {
  it("names every channel and falls back to Other", () => {
    for (const channel of MANUAL_CHANNELS) {
      expect(manualChannelLabel(channel.value)).toBe(channel.label);
    }
    expect(manualChannelLabel(null)).toBe("Other");
    expect(manualChannelLabel("SOMETHING")).toBe("Other");
  });
});

describe("validateManualOrderForm", () => {
  const admin = { isAdmin: true, goodsSubtotal: 400 };
  const moderator = { isAdmin: false, goodsSubtotal: 400 };

  it("accepts a filled COD order", () => {
    expect(validateManualOrderForm(values(), [draft()], admin)).toEqual({});
  });

  it("asks for the customer, address, item and delivery method", () => {
    const errors = validateManualOrderForm(
      values({
        fullName: " ",
        phoneNumber: "",
        addressLine1: "",
        city: "",
        state: "",
        shippingMethodId: "",
      }),
      [],
      admin,
    );
    expect(errors.fullName).toBeTruthy();
    expect(errors.phoneNumber).toBeTruthy();
    expect(errors.addressLine1).toBeTruthy();
    expect(errors.city).toBeTruthy();
    expect(errors.state).toBeTruthy();
    expect(errors.items).toBeTruthy();
    expect(errors.shippingMethodId).toBeTruthy();
  });

  it("accepts the usual ways a Pakistani number is written", () => {
    for (const phone of ["03001234567", "3001234567", "+92 300 1234567", "923001234567"]) {
      expect(validateManualOrderForm(values({ phoneNumber: phone }), [draft()], admin)).toEqual({});
    }
    expect(
      validateManualOrderForm(values({ phoneNumber: "12345" }), [draft()], admin).phoneNumber,
    ).toBeTruthy();
  });

  it("rejects a malformed email but allows an empty one", () => {
    expect(validateManualOrderForm(values({ email: "" }), [draft()], admin).email).toBeUndefined();
    expect(validateManualOrderForm(values({ email: "nope" }), [draft()], admin).email).toBeTruthy();
  });

  it("requires a choice when the product has options", () => {
    const item = draft({
      variants: [
        {
          id: "v1",
          productId: "p1",
          name: "Green",
          sku: "PEN-GRN",
          price: 400,
          stockQuantity: 2,
          attributes: {},
        },
      ],
      variantId: null,
    });
    expect(
      validateManualOrderForm(values(), [item], admin)[`item.${item.key}.variant`],
    ).toBeTruthy();
  });

  it("checks quantity against stock", () => {
    expect(
      validateManualOrderForm(values(), [draft({ quantity: 9 })], admin)[
        `item.${draft().key}.quantity`
      ],
    ).toBe("Only 5 available.");
    expect(
      validateManualOrderForm(values(), [draft({ productStock: 0 })], admin)[
        `item.${draft().key}.quantity`
      ],
    ).toBe("This item is out of stock.");
  });

  it("lets an admin override the fee only with a valid amount", () => {
    expect(
      validateManualOrderForm(values({ feeOverride: true, shippingFee: "" }), [draft()], admin)
        .shippingFee,
    ).toBeTruthy();
    expect(
      validateManualOrderForm(values({ feeOverride: true, shippingFee: "-1" }), [draft()], admin)
        .shippingFee,
    ).toBeTruthy();
    expect(
      validateManualOrderForm(values({ feeOverride: true, shippingFee: "80" }), [draft()], admin)
        .shippingFee,
    ).toBeUndefined();
  });

  it("caps the discount at the goods total and asks for a reason", () => {
    expect(
      validateManualOrderForm(values({ discountAmount: "401" }), [draft()], admin).discountAmount,
    ).toBeTruthy();
    expect(
      validateManualOrderForm(
        values({ discountAmount: "50", discountReason: "" }),
        [draft()],
        admin,
      ).discountReason,
    ).toBeTruthy();
    expect(
      validateManualOrderForm(
        values({ discountAmount: "400", discountReason: "Damaged box" }),
        [draft()],
        admin,
      ),
    ).toEqual({});
  });

  it("never asks a moderator for admin-only fields, whatever the values say", () => {
    expect(
      validateManualOrderForm(
        values({ feeOverride: true, shippingFee: "", discountAmount: "9999", discountReason: "" }),
        [draft()],
        moderator,
      ),
    ).toEqual({});
  });

  it("needs the account when a bank transfer has already arrived", () => {
    const errors = validateManualOrderForm(
      values({ paymentMethod: "BANK_TRANSFER", paymentReceived: true }),
      [draft()],
      admin,
    );
    expect(errors.paymentAccountSelected).toBeTruthy();

    expect(
      validateManualOrderForm(
        values({
          paymentMethod: "BANK_TRANSFER",
          paymentReceived: true,
          paymentAccountSelected: "bank",
        }),
        [draft()],
        admin,
      ),
    ).toEqual({});
  });

  it("does not need an account while the transfer is still awaited", () => {
    expect(
      validateManualOrderForm(
        values({ paymentMethod: "BANK_TRANSFER", paymentReceived: false }),
        [draft()],
        admin,
      ),
    ).toEqual({});
  });
});
