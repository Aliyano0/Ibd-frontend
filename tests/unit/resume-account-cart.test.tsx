/**
 * Spec 055: a signed-in shopper's order is built from the account's cart. Restoring a saved checkout rewrote only
 * the browser's cart, so any difference ended in "Price mismatch" at Place Order.
 */
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useDraftOrder } from "@/app/(protected)/checkout/hooks/useDraftOrder";
import type { CheckoutFormData } from "@/app/(protected)/checkout/types";
import { cartTurn, matchAccountCart } from "@/lib/accountCart";
import { useCartStore, type CartItem, type CartKit } from "@/store/useCartStore";

const cart = vi.hoisted(() => ({
  getCart: vi.fn(),
  addToCart: vi.fn(),
  updateCartItem: vi.fn(),
  removeFromCart: vi.fn(),
  addKitToCart: vi.fn(),
  updateCartKit: vi.fn(),
  removeCartKit: vi.fn(),
}));
vi.mock("@/app/actions/cart", () => cart);

const mockResume = vi.fn();
vi.mock("@/app/actions/draftOrders", () => ({
  resumeDraftOrder: (...args: unknown[]) => mockResume(...args),
  saveDraftOrder: vi.fn(),
}));
vi.mock("@/app/actions/products", () => ({
  getProductById: async (id: string) => ({
    success: true,
    data: { id, slug: id, name: "Tape", images: [], categories: [], variants: [] },
  }),
}));

const line = (id: string, extra: Partial<CartItem> = {}): CartItem => ({
  id,
  slug: id,
  name: "Tape",
  price: "Rs. 520",
  priceValue: 520,
  image: "/placeholder-product.svg",
  category: "Tapes",
  quantity: 1,
  ...extra,
});
/** A line as the account holds it. */
const held = (id: string, quantity = 1, name = "Tape") => ({
  id: `ci-${id}`,
  productId: id,
  variantId: null,
  quantity,
  giftWrap: false,
  giftMessage: null,
  product: { id, name },
  variant: null,
});
const account = (items: unknown[], kits: unknown[] = []) => ({
  success: true,
  data: { items, kits },
});
const kit = (extra: Partial<CartKit> = {}): CartKit => ({
  kitId: "k1",
  slug: "set",
  name: "School set",
  image: "/placeholder-product.svg",
  price: 900,
  quantity: 1,
  ...extra,
});
const heldKit = (kitId: string, quantity: number, name: string) => ({
  id: `ck-${kitId}`,
  kitId,
  name,
  slug: name,
  images: [],
  kitPrice: 900,
  quantity,
  choices: {},
  parts: [],
});

/** `gone`: the product was withdrawn, so today's list no longer has the saved line */
const draft = (gone = false) => ({
  success: true,
  data: {
    draftOrder: {
      email: "a@example.com",
      shippingAddress: { fullName: "A", addressLine1: "House 9", city: "Karachi" },
      billingAddress: null,
      items: [{ productId: "tape", quantity: 2 }],
      paymentMethod: "COD",
      paymentAccountSelected: null,
      promoCode: null,
      shippingMethodId: null,
    },
    revalidated: {
      items: gone
        ? []
        : [
            {
              productId: "tape",
              variantId: null,
              name: "Tape",
              quantity: 2,
              unitPrice: 520,
              available: true,
            },
          ],
      kits: [],
    },
    changes: [],
  },
});

const formData = {
  shipping: { email: "" },
  billing: null,
  useSeparateBilling: false,
  payment: { method: "cod", account: null },
  shippingMethodId: null,
  guest: { honeypot: "" },
} as unknown as CheckoutFormData;

const props = (over: { isAuthenticated: boolean; isSessionLoading?: boolean }) => ({
  resumeToken: "token",
  step: "shipping" as const,
  formData,
  totals: { subtotal: 0, shippingCost: 0, discount: 0, total: 0 },
  appliedPromoCode: null,
  csrfToken: null,
  csrfSignature: null,
  enabled: false,
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  useCartStore.setState({ items: [], kits: [] });
  for (const call of [
    cart.removeFromCart,
    cart.removeCartKit,
    cart.updateCartItem,
    cart.updateCartKit,
  ]) {
    call.mockResolvedValue({ success: true });
  }
  cart.addToCart.mockResolvedValue(account([held("tape", 2)]));
});

describe("restoring a checkout while signed in", () => {
  it("makes the account's cart hold the saved lines, and says what it took out", async () => {
    mockResume.mockResolvedValue(draft());
    cart.getCart.mockResolvedValue(account([held("glue", 1, "Glue sticks")]));

    const { result } = renderHook(() => useDraftOrder(props({ isAuthenticated: true })));
    await waitFor(() => expect(result.current.resumeStatus).toBe("ready"));

    expect(cart.removeFromCart).toHaveBeenCalledWith("ci-glue");
    expect(cart.addToCart).toHaveBeenCalledWith({
      productId: "tape",
      variantId: undefined,
      quantity: 2,
    });
    expect(useCartStore.getState().items).toMatchObject([
      { id: "tape", quantity: 2, cartItemId: "ci-tape" },
    ]);
    expect(result.current.resumeNotices).toEqual([
      {
        kind: "cart",
        message: expect.stringContaining("Glue sticks was not part of this saved checkout"),
      },
    ]);
  });

  it("waits until it is known whether the shopper is signed in", async () => {
    mockResume.mockResolvedValue(draft());
    cart.getCart.mockResolvedValue(account([held("tape", 2)]));

    const { result, rerender } = renderHook((p) => useDraftOrder(p), {
      initialProps: props({ isAuthenticated: false, isSessionLoading: true }),
    });
    expect(result.current.resumeStatus).toBe("loading");
    expect(mockResume).not.toHaveBeenCalled();

    rerender(props({ isAuthenticated: true, isSessionLoading: false }));
    await waitFor(() => expect(result.current.resumeStatus).toBe("ready"));
    expect(mockResume).toHaveBeenCalledTimes(1);
    expect(cart.getCart).toHaveBeenCalledTimes(1);
  });

  it("still reports a changed price when the sign-in merge brought in the new one first", async () => {
    useCartStore.setState({ items: [line("tape", { priceValue: 490 })] });
    mockResume.mockResolvedValue(draft());
    cart.getCart.mockResolvedValue(account([held("tape", 2)]));
    void cartTurn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      useCartStore.setState({ items: [line("tape", { priceValue: 520, cartItemId: "ci-tape" })] });
    });

    const { result } = renderHook(() => useDraftOrder(props({ isAuthenticated: true })));
    await waitFor(() => expect(result.current.resumeStatus).toBe("ready"));

    expect(result.current.resumeNotices).toEqual([
      { kind: "price", message: "Tape is now Rs. 520." },
    ]);
  });

  it("leaves the account alone for a guest", async () => {
    mockResume.mockResolvedValue(draft());

    const { result } = renderHook(() => useDraftOrder(props({ isAuthenticated: false })));
    await waitFor(() => expect(result.current.resumeStatus).toBe("ready"));

    expect(cart.getCart).not.toHaveBeenCalled();
    expect(useCartStore.getState().items).toMatchObject([{ id: "tape", quantity: 2 }]);
  });

  it("does not empty the cart when nothing saved can be restored", async () => {
    mockResume.mockResolvedValue(draft(true));
    cart.getCart.mockResolvedValue(account([held("tape"), held("glue")]));

    const { result } = renderHook(() => useDraftOrder(props({ isAuthenticated: true })));
    await waitFor(() => expect(result.current.resumeStatus).toBe("empty"));

    expect(cart.removeFromCart.mock.calls).toEqual([["ci-tape"]]);
  });

  it("says so when the account cart cannot be updated", async () => {
    mockResume.mockResolvedValue(draft());
    cart.getCart.mockResolvedValue({ success: false, message: "offline" });

    const { result } = renderHook(() => useDraftOrder(props({ isAuthenticated: true })));
    await waitFor(() => expect(result.current.resumeStatus).toBe("ready"));

    expect(result.current.resumeNotices).toEqual([
      { kind: "cart", message: expect.stringContaining("could not be updated") },
    ]);
  });
});

describe("matching the account's cart", () => {
  it("changes a quantity instead of adding the line again, and swaps kits", async () => {
    cart.getCart.mockResolvedValue(account([held("tape", 5)], [heldKit("old", 1, "Old kit")]));
    cart.addKitToCart.mockResolvedValue(account([], [heldKit("k1", 2, "School set")]));

    const result = await matchAccountCart(
      [line("tape", { quantity: 2 })],
      [kit({ quantity: 2 })],
      new Set(),
    );

    expect(cart.updateCartItem).toHaveBeenCalledWith("ci-tape", { quantity: 2 });
    expect(cart.addToCart).not.toHaveBeenCalled();
    expect(cart.removeCartKit).toHaveBeenCalledWith("ck-old");
    expect(result).toMatchObject({
      complete: true,
      removedOthers: ["Old kit"],
      lines: [{ cartItemId: "ci-tape" }],
      kits: [{ cartKitId: "ck-k1" }],
    });
  });

  it("reports a line the account refuses", async () => {
    cart.getCart.mockResolvedValue(account([]));
    cart.addToCart.mockResolvedValue({ success: false, message: "Only 0 available" });

    const result = await matchAccountCart([line("tape")], [], new Set());

    expect(result.complete).toBe(false);
  });
});

describe("taking turns on the cart", () => {
  it("starts the next rewrite only when the one before has ended, even a failed one", async () => {
    const order: string[] = [];
    let release!: () => void;
    const first = cartTurn(async () => {
      order.push("merge");
      await new Promise<void>((resolve) => (release = resolve));
      throw new Error("offline");
    });
    const second = cartTurn(async () => void order.push("restore"));
    await waitFor(() => expect(order).toEqual(["merge"]));

    release();
    await expect(first).rejects.toThrow("offline");
    await second;
    expect(order).toEqual(["merge", "restore"]);
  });
});
