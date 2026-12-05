/**
 * Kit lines in the cart (frontend spec 054 FE 5b): identity (kit + choices), the quote request, the sign-in merge,
 * and the cart store's kit rules.
 */
import { describe, it, expect, beforeEach } from "vitest";
import {
  MAX_KITS_PER_LINE,
  cartKitFrom,
  cartKitKey,
  choicesComplete,
  choicesKey,
  fromServerKit,
  kitProblem,
  kitRequests,
  mergeCartKits,
  optionLabel,
} from "@/lib/cartKits";
import { buildQuoteRequest, itemsKey, quoteKey } from "@/lib/basketQuote";
import { useCartStore, type CartKit } from "@/store/useCartStore";
import type { PublicKit, QuoteKit, ServerCartKit } from "@/types/kits";

const kit = (over: Partial<PublicKit> = {}): PublicKit => ({
  id: "k1",
  name: "Study Starter Kit",
  slug: "study-starter",
  description: null,
  images: ["https://res.cloudinary.com/x/k.jpg"],
  price: 1500,
  endsAt: null,
  campaignSlug: null,
  available: true,
  availableQuantity: 5,
  saving: 200,
  singleUnitTotal: 1700,
  parts: [
    {
      id: "part-a",
      productId: "p1",
      productName: "Notebook",
      productSlug: "notebook",
      image: null,
      quantity: 2,
      shopperChoosesOption: true,
      variantId: null,
      variantName: null,
      options: [
        { id: "v-red", name: "Red", attributes: { color: "Red" }, inStock: true },
        { id: "v-blue", name: "Blue", attributes: '{"color":"Blue"}', inStock: true },
      ],
    },
    {
      id: "part-b",
      productId: "p2",
      productName: "Pen",
      productSlug: "pen",
      image: null,
      quantity: 1,
      shopperChoosesOption: false,
      variantId: null,
      variantName: null,
      options: [],
    },
  ],
  ...over,
});

const line = (over: Partial<CartKit> = {}): CartKit => ({
  kitId: "k1",
  slug: "study-starter",
  name: "Study Starter Kit",
  image: "/k.jpg",
  price: 1500,
  quantity: 1,
  choices: { "part-a": "v-red" },
  ...over,
});

const serverKit = (over: Partial<ServerCartKit> = {}): ServerCartKit => ({
  id: "ck1",
  kitId: "k1",
  name: "Study Starter Kit",
  slug: "study-starter",
  quantity: 2,
  kitPrice: 1500,
  lineTotal: 3000,
  regularTotal: 3400,
  saving: 400,
  images: ["https://res.cloudinary.com/x/k.jpg"],
  endsAt: null,
  available: true,
  issues: [],
  parts: [
    {
      partId: "part-a",
      productId: "p1",
      variantId: "v-red",
      name: "Notebook",
      variantName: "Red",
      quantity: 4,
      inStock: true,
    },
    {
      partId: "part-b",
      productId: "p2",
      variantId: null,
      name: "Pen",
      variantName: null,
      quantity: 2,
      inStock: true,
    },
  ],
  choices: { "part-a": "v-red" },
  index: 0,
  ...over,
});

describe("kit line identity", () => {
  it("does not depend on the order of the choices, and ignores empty ones", () => {
    expect(choicesKey({ b: "2", a: "1" })).toBe(choicesKey({ a: "1", b: "2" }));
    expect(choicesKey({ a: "1", b: "" })).toBe("a:1");
    expect(choicesKey(undefined)).toBe("");
  });

  it("makes the same kit with other choices another line", () => {
    expect(cartKitKey({ kitId: "k1", choices: { x: "1" } })).not.toBe(
      cartKitKey({ kitId: "k1", choices: { x: "2" } }),
    );
    expect(cartKitKey({ kitId: "k1" })).toBe(cartKitKey({ kitId: "k1", choices: {} }));
  });
});

describe("what the kit page picks", () => {
  it("is complete only when every part the shopper chooses has one of its own options", () => {
    expect(choicesComplete(kit(), {})).toBe(false);
    expect(choicesComplete(kit(), { "part-a": "not-an-option" })).toBe(false);
    expect(choicesComplete(kit(), { "part-a": "v-blue" })).toBe(true);
  });

  it("needs no picks for a kit with every option fixed", () => {
    const fixed = kit({ parts: kit().parts.filter((p) => !p.shopperChoosesOption) });
    expect(choicesComplete(fixed, {})).toBe(true);
  });

  it("words an option by its attributes (object or JSON text), else its name", () => {
    expect(optionLabel({ name: "Red", attributes: { color: "Red", size: "A4" } })).toBe(
      "color: Red, size: A4",
    );
    expect(optionLabel({ name: "Blue", attributes: '{"color":"Blue"}' })).toBe("color: Blue");
    expect(optionLabel({ name: "Plain", attributes: null })).toBe("Plain");
    expect(optionLabel({ name: "Broken", attributes: "{nope" })).toBe("Broken");
  });

  it("builds the cart line with the chosen options named", () => {
    const built = cartKitFrom(kit(), { "part-a": "v-blue" });
    expect(built).toMatchObject({
      kitId: "k1",
      price: 1500,
      choices: { "part-a": "v-blue" },
      choiceLabels: ["Notebook: color: Blue"],
    });
  });
});

describe("the quote request", () => {
  it("sends kits in cart order, with choices only when there are some", () => {
    expect(kitRequests([line({ quantity: 2 }), line({ choices: undefined, kitId: "k2" })])).toEqual(
      [
        { kitId: "k1", quantity: 2, choices: { "part-a": "v-red" } },
        { kitId: "k2", quantity: 1 },
      ],
    );
  });

  it("leaves `kits` out when the cart holds none, so the request is what it always was", () => {
    const request = buildQuoteRequest([{ id: "p1", quantity: 1 }], { giftWrapEnabled: false });
    expect(request).not.toHaveProperty("kits");
  });

  it("changes the request key when a kit, its choices or its quantity change", () => {
    const base = buildQuoteRequest([], { giftWrapEnabled: false, kits: [line()] });
    const key = quoteKey(base);
    const other = (kits: CartKit[]) =>
      quoteKey(buildQuoteRequest([], { giftWrapEnabled: false, kits }));
    expect(other([line()])).toBe(key);
    expect(other([line({ quantity: 2 })])).not.toBe(key);
    expect(other([line({ choices: { "part-a": "v-blue" } })])).not.toBe(key);
    expect(other([])).not.toBe(key);
  });

  it("keeps the priced-subtotal key of a cart without kits as it was", () => {
    const items = [{ id: "p1", quantity: 2 }];
    expect(itemsKey(items)).toBe(itemsKey(items, []));
    expect(itemsKey(items, [line()])).not.toBe(itemsKey(items));
  });
});

describe("sign-in merge", () => {
  it("keeps the larger quantity of a line both have and marks what the account must be told", () => {
    const merged = mergeCartKits([line({ quantity: 3 })], [serverKit({ quantity: 2 })]);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ quantity: 3, cartKitId: "ck1", needsBackendSync: true });

    const same = mergeCartKits([line({ quantity: 1 })], [serverKit({ quantity: 2 })]);
    expect(same[0]).toMatchObject({ quantity: 2, needsBackendSync: false });
  });

  it("sends a line only the browser has, and keeps one only the account has", () => {
    const merged = mergeCartKits(
      [line({ choices: { "part-a": "v-blue" } })],
      [serverKit({ id: "ck9" })],
    );
    expect(merged).toHaveLength(2);
    const local = merged.find((k) => k.choices?.["part-a"] === "v-blue")!;
    expect(local).toMatchObject({ needsBackendSync: true });
    expect(local.cartKitId).toBeUndefined();
    expect(merged.find((k) => k.cartKitId === "ck9")).toMatchObject({ needsBackendSync: false });
  });

  it("never goes past the per-line limit", () => {
    const merged = mergeCartKits([line({ quantity: 10 })], [serverKit({ quantity: 10 })]);
    expect(merged[0]?.quantity).toBe(MAX_KITS_PER_LINE);
  });

  it("reads an account line back with its chosen options named", () => {
    expect(fromServerKit(serverKit())).toMatchObject({
      cartKitId: "ck1",
      quantity: 2,
      price: 1500,
      choiceLabels: ["Notebook: Red"],
    });
  });
});

describe("what a kit line says is wrong", () => {
  it("is nothing for a fine or unpriced line, else the server's first reason", () => {
    expect(kitProblem(undefined)).toBeNull();
    expect(kitProblem({ issues: [] } as unknown as QuoteKit)).toBeNull();
    expect(
      kitProblem({
        issues: [{ reason: "OUT_OF_STOCK", message: "Only 1 left" }],
      } as unknown as QuoteKit),
    ).toBe("Only 1 left.");
    expect(
      kitProblem({
        issues: [{ reason: "OUT_OF_STOCK", message: "Sold out." }],
      } as unknown as QuoteKit),
    ).toBe("Sold out.");
  });
});

describe("cart store: kits", () => {
  beforeEach(() => {
    useCartStore.setState({ items: [], kits: [], promoCode: null });
  });
  const store = () => useCartStore.getState();
  const { quantity: _q, ...base } = line();

  it("adds the same kit with the same choices to one line, and other choices to another", () => {
    store().addKit(base, 1);
    store().addKit(base, 2);
    store().addKit({ ...base, choices: { "part-a": "v-blue" } }, 1);
    expect(store().kits).toHaveLength(2);
    expect(store().kits[0]?.quantity).toBe(3);
  });

  it("caps a line at the limit", () => {
    store().addKit(base, 8);
    store().addKit(base, 8);
    expect(store().kits[0]?.quantity).toBe(MAX_KITS_PER_LINE);
  });

  it("changes and removes one line by its key; zero removes", () => {
    store().addKit(base, 2);
    const key = cartKitKey(base);
    store().updateKitQuantity(key, 4);
    expect(store().kits[0]?.quantity).toBe(4);
    store().updateKitQuantity(key, 0);
    expect(store().kits).toHaveLength(0);
    store().addKit(base, 1);
    store().removeKit(key);
    expect(store().kits).toHaveLength(0);
  });

  it("counts kits in the item count and the stored-price subtotal", () => {
    useCartStore.setState({
      items: [{ id: "p1", priceValue: 100, quantity: 2 } as never],
    });
    store().addKit(base, 2);
    expect(store().totalItems()).toBe(4);
    expect(store().subtotal()).toBe(200 + 3000);
  });

  it("is emptied with the cart", () => {
    store().addKit(base, 1);
    store().clearCart();
    expect(store().kits).toEqual([]);
  });

  it("gives an older saved cart an empty kit list", () => {
    const migrate = useCartStore.persist.getOptions().migrate!;
    expect(migrate({ items: [], promoCode: null }, 1)).toMatchObject({ kits: [] });
  });
});
