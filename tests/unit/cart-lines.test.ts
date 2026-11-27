/** Spec 048: a cart line is a product plus its chosen option, everywhere a cart is rebuilt or changed. */
import { beforeEach, describe, expect, it } from "vitest";
import { cartLineKey, mergeCarts, reorderLine, wishlistProduct } from "@/lib/cartLines";
import { useCartStore, type CartItem } from "@/store/useCartStore";
import { createMockProduct } from "@/tests/utils";

const line = (id: string, variantId: string | undefined, quantity = 1): CartItem => ({
  id,
  slug: id,
  name: id,
  price: "Rs. 100",
  priceValue: 100,
  image: "/a.png",
  category: "Test",
  quantity,
  ...(variantId ? { variantId } : {}),
});

const serverLine = (productId: string, variantId: string | null, quantity = 1) =>
  ({
    id: `server-${productId}-${variantId}`,
    productId,
    variantId,
    quantity,
    product: createMockProduct({ id: productId, name: productId, slug: productId, price: 100 }),
    variant: variantId
      ? { id: variantId, name: variantId, price: 70, attributes: { size: variantId } }
      : null,
  }) as never;

const keys = (lines: Array<{ id: string; variantId?: string }>) => lines.map(cartLineKey).sort();

describe("mergeCarts (sign-in)", () => {
  it("keeps two options of one product as two lines, each with its own option", () => {
    const merged = mergeCarts([line("board", "small", 2), line("board", "large")], []);
    expect(keys(merged)).toEqual(["board:large", "board:small"]);
    expect(merged.every((item) => item.needsBackendSync)).toBe(true);
  });

  it("matches a saved server line only with the same option, keeping the larger quantity", () => {
    const merged = mergeCarts([line("board", "small", 3)], [serverLine("board", "small", 1)]);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({
      variantId: "small",
      quantity: 3,
      priceValue: 70,
      variantLabel: "size: small",
      cartItemId: "server-board-small",
      needsBackendSync: true,
    });
  });

  it("does not fold a different option into the server's line", () => {
    const merged = mergeCarts([line("board", "large")], [serverLine("board", "small")]);
    expect(keys(merged)).toEqual(["board:large", "board:small"]);
  });

  it("takes a server-only line as it is", () => {
    expect(mergeCarts([], [serverLine("pen", null, 2)])).toEqual([
      expect.objectContaining({ id: "pen", quantity: 2, priceValue: 100, needsBackendSync: false }),
    ]);
  });
});

describe("cart store", () => {
  beforeEach(() => {
    useCartStore.setState({
      items: [line("board", "small"), line("board", "large"), line("board", undefined)],
    });
  });
  const state = () => useCartStore.getState();
  const quantities = () =>
    Object.fromEntries(state().items.map((item) => [cartLineKey(item), item.quantity]));

  it.each([
    ["small", ["board:", "board:large"]],
    [undefined, ["board:large", "board:small"]],
  ])("removes only the line asked for (option %s)", (variantId, left) => {
    state().removeItem("board", variantId);
    expect(keys(state().items)).toEqual(left);
  });

  it("changes only the quantity of the line asked for", () => {
    state().updateQuantity("board", 5, undefined);
    expect(quantities()).toEqual({ "board:": 5, "board:small": 1, "board:large": 1 });
    state().updateQuantity("board", 3, "large");
    expect(quantities()).toEqual({ "board:": 5, "board:small": 1, "board:large": 3 });
  });
});

describe("reorderLine", () => {
  const small = {
    id: "small",
    name: "Small",
    price: 2500,
    stockQuantity: 4,
    attributes: { size: "2x3" },
    isActive: true,
  };
  const board = (extra: Record<string, unknown> = {}) =>
    createMockProduct({
      id: "board",
      price: 8000,
      variants: [small],
      variantOptions: { fromPrice: 2500, priceVaries: true },
      ...extra,
    });
  const ordered = (variantId: string | null) => ({ productId: "board", variantId }) as never;

  it("brings back the ordered option at that option's current price", () => {
    expect(reorderLine(ordered("small"), board())).toEqual({
      ok: true,
      line: expect.objectContaining({
        id: "board",
        variantId: "small",
        variantLabel: "size: 2x3",
        priceValue: 2500,
      }),
    });
  });

  it("asks for a choice when the old order has none but the product now needs one", () => {
    expect(reorderLine(ordered(null), board())).toEqual({ ok: false, reason: "needs-option" });
  });

  it.each([
    ["the option is gone", ordered("retired"), {}],
    ["the option is sold out", ordered("small"), { variants: [{ ...small, stockQuantity: 0 }] }],
    ["the product is hidden", ordered("small"), { isActive: false }],
    ["the product is sold out", ordered("small"), { inStock: false }],
  ])("reports it as unavailable when %s", (_label, item, extra) => {
    expect(reorderLine(item, board(extra))).toEqual({ ok: false, reason: "unavailable" });
  });

  it("brings back a product with nothing to choose", () => {
    const plain = createMockProduct({ id: "board", price: "300.00", variantOptions: null });
    expect(reorderLine(ordered(null), plain)).toEqual({
      ok: true,
      line: expect.objectContaining({ priceValue: 300 }),
    });
  });
});

describe("wishlistProduct (signed-in wishlist)", () => {
  const saved = {
    id: "w1",
    productId: "board",
    addedAt: "2026-01-01",
    name: "Board",
    slug: "board",
    price: 8000,
    originalPrice: 12000,
    image: null,
    stockQuantity: 4,
    hasVariants: true,
    variantOptions: { fromPrice: 2500, priceVaries: true },
    available: true,
  };

  it("keeps numeric prices, stock and the option summary", () => {
    expect(wishlistProduct(saved)).toMatchObject({
      id: "board",
      price: 8000,
      originalPrice: 12000,
      inStock: true,
      hasVariants: true,
      variantOptions: saved.variantOptions,
      images: [expect.objectContaining({ url: "/placeholder-product.svg" })],
    });
  });

  it.each([
    ["sold out", { stockQuantity: 0 }],
    ["no longer sold", { available: false }],
  ])("is out of stock when %s", (_label, extra) => {
    expect(wishlistProduct({ ...saved, ...extra }).inStock).toBe(false);
  });
});
