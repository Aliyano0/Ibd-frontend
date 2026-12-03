/**
 * The manual-order form and the staff quote (frontend spec 054 FE 5c). The server prices the lines staff did not price
 * by hand and the kits; the form adds hand-priced lines, works out delivery on every line, and compares spend and save
 * with the staff discount the way the order does. These tests pin those rules, and that the payload carries only the
 * staff discount (never the spend-and-save saving, which the server would then read as a staff discount).
 */
import { describe, expect, it } from "vitest";
import {
  manualDiscountToSend,
  manualPricing,
  manualQuotePlan,
  maxKitQuantity,
  validateManualOrderForm,
  type ManualDraftItem,
  type ManualDraftKit,
  type ManualOrderFormValues,
} from "@/lib/manualOrder";
import type { PublicKit } from "@/types/kits";
import type { BasketQuote } from "@/types/quote";
import type { ShippingMethod } from "@/types/api";

const method: ShippingMethod = {
  id: "sm_1",
  name: "Standard",
  code: "standard",
  duration: "3 days",
  baseCost: 200,
  freeShippingThreshold: 5000,
  conditionalCost: 150,
};

const item = (over: Partial<ManualDraftItem> = {}): ManualDraftItem => ({
  key: "p1:base",
  productId: "p1",
  productName: "Notebook",
  sku: "NB",
  productPrice: 1000,
  productStock: 50,
  isActive: true,
  giftWrapAvailable: true,
  variants: [],
  variantId: null,
  quantity: 3,
  priceOverride: false,
  unitPrice: 1000,
  giftWrap: false,
  giftMessage: "",
  ...over,
});

const publicKit = (over: Partial<PublicKit> = {}): PublicKit => ({
  id: "k1",
  name: "Study Kit",
  slug: "study-kit",
  description: null,
  images: [],
  price: 1500,
  endsAt: null,
  campaignSlug: null,
  available: true,
  availableQuantity: 4,
  saving: null,
  singleUnitTotal: 1500,
  parts: [
    {
      id: "part1",
      productId: "p9",
      productName: "Tape",
      productSlug: "tape",
      image: null,
      quantity: 2,
      shopperChoosesOption: true,
      variantId: null,
      variantName: null,
      options: [
        { id: "o1", name: "White", attributes: {}, inStock: true },
        { id: "o2", name: "Black", attributes: {}, inStock: false },
      ],
    },
  ],
  ...over,
});

const kitLine = (over: Partial<ManualDraftKit> = {}): ManualDraftKit => ({
  key: "k1#a",
  kit: publicKit(),
  choices: { part1: "o1" },
  quantity: 2,
  ...over,
});

const quote = (over: Partial<BasketQuote> = {}): BasketQuote => ({
  lines: [],
  unavailable: [],
  kits: [],
  totals: {
    subtotal: 2700,
    discountAmount: 0,
    discountSource: null,
    shippingCost: 0,
    giftWrapTotal: 0,
    total: 2700,
  },
  itemSavings: { amount: 300, name: "Buy 3 save 10%" },
  spend: { applied: null, hint: null },
  promo: { status: "none" },
  shipping: null,
  ...over,
});

const base = {
  isAdmin: true,
  giftWrapFee: 100,
  giftWrapEnabled: true,
  shippingMethod: method,
  shippingOverride: null,
  manualDiscount: 0,
  quoteNeeded: true,
};

describe("manualQuotePlan", () => {
  it("sends the lines staff did not price by hand, and kits with every option chosen", () => {
    const plan = manualQuotePlan(
      [item(), item({ key: "p2:base", productId: "p2", priceOverride: true, unitPrice: 800 })],
      [kitLine()],
      { isAdmin: true, giftWrapEnabled: true },
    );
    expect(plan.request).toEqual({
      items: [{ productId: "p1", quantity: 3 }],
      kits: [{ kitId: "k1", quantity: 2, choices: { part1: "o1" } }],
    });
    expect(plan.itemKeys).toEqual(["p1:base"]);
    expect(plan.kitKeys).toEqual(["k1#a"]);
  });

  it("leaves out a line still missing its size or colour, and a kit missing an option", () => {
    const plan = manualQuotePlan(
      [item({ variants: [{ id: "v1" } as never], variantId: null })],
      [kitLine({ choices: {} })],
      { isAdmin: false, giftWrapEnabled: false },
    );
    expect(plan.request).toBeNull();
  });

  it("asks for gift wrap only where the order will (switch on, line wrapped, product allows it)", () => {
    const wrapped = item({ giftWrap: true });
    expect(
      manualQuotePlan([wrapped], [], { isAdmin: true, giftWrapEnabled: true }).request?.items[0],
    ).toMatchObject({ giftWrap: true });
    expect(
      manualQuotePlan([wrapped], [], { isAdmin: true, giftWrapEnabled: false }).request?.items[0],
    ).not.toHaveProperty("giftWrap");
    expect(
      manualQuotePlan([item({ giftWrap: true, giftWrapAvailable: false })], [], {
        isAdmin: true,
        giftWrapEnabled: true,
      }).request?.items[0],
    ).not.toHaveProperty("giftWrap");
  });

  it("a moderator's price override never exists, so every line is quoted", () => {
    const plan = manualQuotePlan([item({ priceOverride: true })], [], {
      isAdmin: false,
      giftWrapEnabled: false,
    });
    expect(plan.itemKeys).toEqual(["p1:base"]);
  });
});

describe("manualPricing from the quote", () => {
  it("takes the goods the server priced, and works out delivery on them", () => {
    const pricing = manualPricing({ ...base, quote: quote(), items: [item()], kits: [] });
    expect(pricing.goods).toBe(2700);
    expect(pricing.delivery).toBe(150); // below the free-delivery threshold
    expect(pricing.total).toBe(2850);
    expect(pricing.itemSavings).toBe(300);
  });

  it("adds a hand-priced line at the price entered, and counts it for free delivery", () => {
    const hand = item({
      key: "p2:base",
      productId: "p2",
      priceOverride: true,
      unitPrice: 900,
      quantity: 3,
    });
    const pricing = manualPricing({ ...base, quote: quote(), items: [item(), hand], kits: [] });
    expect(pricing.goods).toBe(5400); // 2,700 priced by the server + 3 × 900
    expect(pricing.delivery).toBe(0); // 5,400 passes the 5,000 threshold
    expect(pricing.total).toBe(5400);
  });

  it("takes gift wrap from the quote for server-priced lines and adds the fee for wrapped hand-priced ones", () => {
    const hand = item({ key: "p2:base", productId: "p2", priceOverride: true, giftWrap: true });
    const pricing = manualPricing({
      ...base,
      quote: quote({ totals: { ...quote().totals, giftWrapTotal: 100 } }),
      items: [item({ giftWrap: true }), hand],
      kits: [],
    });
    expect(pricing.giftWrap).toBe(200);
  });

  it("with no gift wrap switch, no wrap fee is ever added", () => {
    const hand = item({ priceOverride: true, giftWrap: true });
    const pricing = manualPricing({
      ...base,
      giftWrapEnabled: false,
      quote: null,
      quoteNeeded: false,
      items: [hand],
      kits: [],
    });
    expect(pricing.giftWrap).toBe(0);
  });

  it("uses an admin's delivery fee for this order instead of the method's", () => {
    const pricing = manualPricing({
      ...base,
      shippingOverride: 0,
      quote: quote(),
      items: [item()],
      kits: [],
    });
    expect(pricing.delivery).toBe(0);
    expect(pricing.total).toBe(2700);
  });

  const withSpend = (saving: number) =>
    quote({
      spend: {
        applied: {
          dealId: "sd1",
          dealName: "Rs. 200 off over Rs. 2,000",
          minimum: 2000,
          saving,
          dealEndsAt: null,
        },
        hint: null,
      },
    });

  it("spend and save applies by itself", () => {
    const pricing = manualPricing({ ...base, quote: withSpend(200), items: [item()], kits: [] });
    expect(pricing.discount).toBe(200);
    expect(pricing.spendDealName).toBe("Rs. 200 off over Rs. 2,000");
    expect(pricing.total).toBe(2650); // 2,700 + 150 − 200
  });

  it("the bigger of spend and save and the staff discount applies; a tie goes to spend and save", () => {
    const bigger = manualPricing({
      ...base,
      manualDiscount: 500,
      quote: withSpend(200),
      items: [item()],
      kits: [],
    });
    expect(bigger.discount).toBe(500);
    expect(bigger.spendDealName).toBeNull();
    expect(bigger.spendLost).toEqual({ dealName: "Rs. 200 off over Rs. 2,000", saving: 200 });

    const smaller = manualPricing({
      ...base,
      manualDiscount: 50,
      quote: withSpend(200),
      items: [item()],
      kits: [],
    });
    expect(smaller.discount).toBe(200);
    expect(smaller.spendDealName).not.toBeNull();

    const tie = manualPricing({
      ...base,
      manualDiscount: 200,
      quote: withSpend(200),
      items: [item()],
      kits: [],
    });
    expect(tie.spendDealName).not.toBeNull();
    expect(tie.spendLost).toBeNull();
  });

  it("a staff discount is capped at the goods, and the total never goes below zero", () => {
    const pricing = manualPricing({
      ...base,
      manualDiscount: 99999,
      shippingOverride: 0,
      quote: quote(),
      items: [item()],
      kits: [],
    });
    expect(pricing.discount).toBe(2700);
    expect(pricing.total).toBe(0);
  });

  it("a form with only hand-priced lines needs no quote", () => {
    const hand = item({ priceOverride: true, unitPrice: 900, quantity: 2 });
    const pricing = manualPricing({
      ...base,
      quote: null,
      quoteNeeded: false,
      items: [hand],
      kits: [],
    });
    expect(pricing.goods).toBe(1800);
    expect(pricing.delivery).toBe(150);
  });

  it("while the quote is not here, stand-in figures use catalogue prices and the kit's set price", () => {
    const pricing = manualPricing({
      ...base,
      quote: null,
      items: [item({ quantity: 1 })],
      kits: [kitLine({ quantity: 2 })],
    });
    expect(pricing.goods).toBe(4000); // 1,000 + 2 × 1,500
    expect(pricing.spendDealName).toBeNull();
    expect(pricing.itemSavings).toBe(0);
  });
});

describe("the staff discount sent with the order", () => {
  it("is what was typed, capped at the goods, and never the spend-and-save saving", () => {
    expect(manualDiscountToSend(500, 2700)).toBe(500);
    expect(manualDiscountToSend(99999, 2700)).toBe(2700);
    expect(manualDiscountToSend(-5, 2700)).toBe(0);
    expect(manualDiscountToSend(0, 2700)).toBe(0);
  });
});

describe("kits in the form", () => {
  it("allows up to the stock, never above ten", () => {
    expect(maxKitQuantity(publicKit({ availableQuantity: 4 }))).toBe(4);
    expect(maxKitQuantity(publicKit({ availableQuantity: 50 }))).toBe(10);
    expect(maxKitQuantity(publicKit({ availableQuantity: 0 }))).toBe(1);
  });

  const values: ManualOrderFormValues = {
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
  };
  const options = { isAdmin: true, goodsSubtotal: 3000 };

  it("a form of only kits is a complete order", () => {
    expect(validateManualOrderForm(values, [], options, [kitLine()])).toEqual({});
  });

  it("an empty form asks for an item or a kit", () => {
    expect(validateManualOrderForm(values, [], options, []).items).toBe(
      "Add at least one item or kit.",
    );
  });

  it("asks for every option, and refuses a quantity the stock cannot cover", () => {
    const errors = validateManualOrderForm(values, [], options, [
      kitLine({ choices: {}, quantity: 9 }),
    ]);
    expect(errors["kit.k1#a.choices"]).toBe("Choose an option for every part.");
    expect(errors["kit.k1#a.quantity"]).toBe("Only 4 available.");
  });

  it("refuses a kit that is out of stock", () => {
    const errors = validateManualOrderForm(values, [], options, [
      kitLine({ kit: publicKit({ available: false, availableQuantity: 0 }) }),
    ]);
    expect(errors["kit.k1#a.quantity"]).toBe("This kit is out of stock.");
  });
});
