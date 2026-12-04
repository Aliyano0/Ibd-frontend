/** Cart lines when requests are slow or fail, and when one account is open in two browsers. */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { mergeCarts } from "@/lib/cartLines";
import { mergeCartKits } from "@/lib/cartKits";
import { pendingAdds } from "@/lib/pendingAdds";
import { useCartStore, type CartItem, type CartKit } from "@/store/useCartStore";
import { AuthSync } from "@/components/AuthSync";
import { AddToCartButton } from "@/components/Buttons";
import CartPage from "@/app/(protected)/cart/page";
import { createMockProduct } from "@/tests/utils";

const cart = vi.hoisted(() => ({
  getCart: vi.fn(),
  addToCart: vi.fn(),
  updateCartItem: vi.fn(),
  removeFromCart: vi.fn(),
  addKitToCart: vi.fn(),
  updateCartKit: vi.fn(),
  removeCartKit: vi.fn(),
  clearCart: vi.fn(),
}));
vi.mock("@/app/actions/cart", () => cart);
vi.mock("@/app/actions/user", () => ({
  getUserProfile: vi.fn(async () => ({ success: false })),
  getWishlist: vi.fn(async () => ({ success: false })),
  mergeWishlist: vi.fn(),
  getUserAddresses: vi.fn(),
}));
vi.mock("@/app/actions/shippingMethods", () => ({
  getShippingMethods: vi.fn(async () => ({ success: true, data: { shippingMethods: [] } })),
}));
vi.mock("@/lib/api-client", () => ({
  apiClient: vi.fn(async () => ({ success: false, message: "offline" })),
}));
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), loading: vi.fn(), dismiss: vi.fn(), info: vi.fn() },
}));

const line = (colour: string, extra: Partial<CartItem> = {}): CartItem => ({
  id: "tape",
  slug: "tape",
  name: "Tape",
  price: "Rs. 520",
  priceValue: 520,
  image: "/placeholder-product.svg",
  category: "Tapes",
  quantity: 1,
  variantId: colour,
  variantLabel: `color: ${colour}`,
  ...extra,
});
/** A line as the account holds it. */
const saved = (colour: string, quantity = 1) =>
  ({
    id: `ci-${colour}`,
    productId: "tape",
    variantId: colour,
    quantity,
    giftWrap: false,
    giftMessage: null,
    product: createMockProduct({ id: "tape", slug: "tape", name: "Tape", price: 520 }),
    variant: { id: colour, name: colour, price: 520, attributes: { color: colour } },
  }) as never;
const account = (...lines: never[]) => ({ success: true, data: { items: lines, kits: [] } });
const kit = (extra: Partial<CartKit> = {}): CartKit => ({
  kitId: "k1",
  slug: "set",
  name: "School set",
  image: "/placeholder-product.svg",
  price: 900,
  quantity: 1,
  ...extra,
});
/** The same kit as the account holds it. */
const accountKit = {
  id: "ck1",
  kitId: "k1",
  name: "School set",
  slug: "set",
  quantity: 1,
  kitPrice: 900,
  images: [],
  parts: [],
};
const deferred = () => {
  let resolve: (value: unknown) => void = () => {};
  const promise = new Promise((done) => (resolve = done));
  return { promise, resolve };
};
const inCart = () =>
  useCartStore
    .getState()
    .items.map(
      (item) =>
        `${item.variantId} x${item.quantity}${item.cartItemId ? ` ${item.cartItemId}` : ""}`,
    )
    .sort();
const signedIn = {
  data: { user: { id: "u1", email: "a@example.com", name: "A", role: "USER" } },
  status: "authenticated",
} as ReturnType<typeof useSession>;

beforeEach(() => {
  vi.clearAllMocks();
  pendingAdds.clear();
  vi.mocked(useSession).mockReturnValue(signedIn);
  cart.getCart.mockResolvedValue(account());
  cart.addToCart.mockResolvedValue(account());
  cart.updateCartItem.mockResolvedValue({ success: true });
  cart.removeFromCart.mockResolvedValue({ success: true });
  useCartStore.setState({ items: [], kits: [], promoCode: null, isHydrated: true });
});

describe("joining the browser's cart with the account's", () => {
  it("drops a line the account no longer has (bought or removed elsewhere)", () => {
    expect(mergeCarts([line("white", { cartItemId: "old" })], [])).toEqual([]);
    expect(mergeCartKits([kit({ cartKitId: "old" })], [])).toEqual([]);
  });

  it("keeps a line added before signing in, to be sent to the account", () => {
    expect(mergeCarts([line("white")], [])).toMatchObject([{ needsBackendSync: true }]);
    expect(mergeCartKits([kit()], [])).toMatchObject([{ needsBackendSync: true }]);
  });

  it("keeps a line that got its account id after the account was asked", () => {
    const now = [line("black", { cartItemId: "new" })];
    expect(mergeCarts(now, [], [line("black")])).toMatchObject([
      { cartItemId: "new", needsBackendSync: false },
    ]);
    expect(mergeCartKits([kit({ cartKitId: "new" })], [], [kit()])).toHaveLength(1);
  });

  it("does not bring back a line removed while the account was being asked", () => {
    expect(mergeCarts([], [saved("black")], [line("black", { cartItemId: "ci-black" })])).toEqual(
      [],
    );
    const held = accountKit as never;
    expect(mergeCartKits([], [held], [kit({ cartKitId: "ck1" })])).toEqual([]);
  });

  it("keeps a line still being added, without sending it twice, and drops a leftover one", () => {
    const adding = line("black", { id: "temp-1-tape" });
    expect(mergeCarts([adding], [], [adding], new Set(["temp-1-tape"]))).toMatchObject([
      { id: "temp-1-tape", needsBackendSync: false },
    ]);
    // after a reload nothing is being added: the account's own line is the true one
    expect(mergeCarts([adding], [saved("black")])).toMatchObject([{ id: "tape" }]);
    expect(mergeCarts([adding], [saved("black")])).toHaveLength(1);
  });
});

describe("account sync", () => {
  it("removes what was bought elsewhere, sends guest lines and keeps the promo code", async () => {
    useCartStore.setState({
      items: [line("white", { cartItemId: "old" }), line("black")],
      promoCode: "SAVE10",
    });
    cart.addToCart.mockResolvedValue(account(saved("black")));
    render(<AuthSync />);
    await waitFor(() => expect(inCart()).toEqual(["black x1 ci-black"]));
    expect(cart.addToCart).toHaveBeenCalledTimes(1);
    expect(cart.updateCartItem).not.toHaveBeenCalled();
    expect(useCartStore.getState().promoCode).toBe("SAVE10");
  });

  it("leaves out a line removed while it was syncing", async () => {
    useCartStore.setState({
      items: [line("black", { cartItemId: "ci-black" }), line("white", { cartItemId: "ci-white" })],
    });
    const answer = deferred();
    cart.getCart.mockReturnValue(answer.promise);
    render(<AuthSync />);
    act(() => useCartStore.getState().removeItem("tape", "black"));
    await act(async () => answer.resolve(account(saved("black"), saved("white"))));
    expect(inCart()).toEqual(["white x1 ci-white"]);
  });

  it("takes a guest line off the account when it is removed while being sent", async () => {
    useCartStore.setState({ items: [line("black")] });
    const answer = deferred();
    cart.addToCart.mockReturnValue(answer.promise);
    render(<AuthSync />);
    await waitFor(() => expect(cart.addToCart).toHaveBeenCalled());
    act(() => useCartStore.getState().removeItem("tape", "black"));
    await act(async () => answer.resolve(account(saved("black"))));
    expect(cart.removeFromCart).toHaveBeenCalledWith("ci-black");
    expect(inCart()).toEqual([]);
  });

  it("sends the gift wrap chosen before signing in", async () => {
    useCartStore.setState({ items: [line("black", { giftWrap: true, giftMessage: "Eid" })] });
    cart.addToCart.mockResolvedValue(account(saved("black")));
    render(<AuthSync />);
    await waitFor(() => expect(inCart()).toEqual(["black x1 ci-black"]));
    expect(cart.addToCart.mock.calls[0][0]).toMatchObject({ giftWrap: true, giftMessage: "Eid" });
  });

  it("adds the line unwrapped when the account refuses the wrap", async () => {
    useCartStore.setState({ items: [line("black", { giftWrap: true })] });
    cart.addToCart
      .mockResolvedValueOnce({ success: false, message: "Gift wrap is not available" })
      .mockResolvedValue(account(saved("black")));
    render(<AuthSync />);
    await waitFor(() => expect(inCart()).toEqual(["black x1 ci-black"]));
    expect(useCartStore.getState().items[0].giftWrap).toBe(false);
    expect(toast.error).toHaveBeenCalled();
  });
});

describe("a kit deleted while it is being sent", () => {
  it("is taken off the account and stays deleted", async () => {
    useCartStore.setState({ kits: [kit()] });
    const answer = deferred();
    cart.addKitToCart.mockReturnValue(answer.promise);
    cart.removeCartKit.mockResolvedValue({ success: true, data: { items: [], kits: [] } });
    render(<AuthSync />);
    await waitFor(() => expect(cart.addKitToCart).toHaveBeenCalled());
    act(() => useCartStore.getState().setCartKits([]));
    const held = accountKit;
    await act(async () => answer.resolve({ success: true, data: { items: [], kits: [held] } }));
    await waitFor(() => expect(cart.removeCartKit).toHaveBeenCalledWith("ck1"));
    expect(useCartStore.getState().kits).toEqual([]);
  });
});

describe("cart screen", () => {
  const open = () => {
    // the sync is not part of this screen: the lines are as it left them
    useCartStore.setState({ items: [line("black", { cartItemId: "ci-black" })] });
    render(<CartPage />);
  };
  const remove = () => screen.getAllByRole("button", { name: "Remove item" });
  const failure = (code: string) => ({
    success: false,
    message: "Server unavailable",
    error: { code },
  });

  it("keeps the line and says so when the account could not remove it", async () => {
    cart.removeFromCart.mockResolvedValue(failure("SERVICE_UNAVAILABLE"));
    open();
    fireEvent.click(remove()[0]);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Server unavailable"));
    expect(inCart()).toEqual(["black x1 ci-black"]);
    expect(toast.success).not.toHaveBeenCalled();
    expect(remove()[0]).toHaveProperty("disabled", false);
  });

  it("removes a line the account had already dropped", async () => {
    cart.removeFromCart.mockResolvedValue(failure("NOT_FOUND"));
    open();
    fireEvent.click(remove()[0]);
    await waitFor(() => expect(inCart()).toEqual([]));
  });

  it("sends one request however often delete is pressed", async () => {
    const answer = deferred();
    cart.removeFromCart.mockReturnValue(answer.promise);
    open();
    fireEvent.click(remove()[0]);
    for (const button of remove()) expect(button).toHaveProperty("disabled", true);
    fireEvent.click(remove()[0]);
    await act(async () => answer.resolve({ success: true }));
    expect(cart.removeFromCart).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  it("leaves the quantity alone when the account refuses the change", async () => {
    cart.updateCartItem.mockResolvedValue({ success: false, message: "Only 1 left" });
    open();
    fireEvent.click(screen.getAllByRole("button", { name: "Increase quantity" })[0]);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Only 1 left"));
    expect(inCart()).toEqual(["black x1 ci-black"]);
  });
});

describe("a line changed while it is still being added", () => {
  const add = () => {
    const answer = deferred();
    cart.addToCart.mockReturnValue(answer.promise);
    render(
      <AddToCartButton
        product={createMockProduct({ id: "tape", slug: "tape", name: "Tape", price: 520 })}
        type="grid"
        variantId="black"
        variantStock={9}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /add to cart/i }));
    return answer;
  };
  const temp = () => useCartStore.getState().items[0].id;

  it("stays deleted, in the browser and in the account", async () => {
    const answer = add();
    await waitFor(() => expect(cart.addToCart).toHaveBeenCalled());
    expect(pendingAdds.has(temp())).toBe(true);
    act(() => useCartStore.getState().removeItem(temp(), "black"));
    await act(async () => answer.resolve(account(saved("black"))));
    expect(inCart()).toEqual([]);
    expect(cart.removeFromCart).toHaveBeenCalledWith("ci-black");
    expect(pendingAdds.size).toBe(0);
  });

  it("saves a quantity chosen meanwhile", async () => {
    const answer = add();
    await waitFor(() => expect(cart.addToCart).toHaveBeenCalled());
    act(() => useCartStore.getState().updateQuantity(temp(), 3, "black"));
    await act(async () => answer.resolve(account(saved("black"))));
    expect(cart.updateCartItem).toHaveBeenCalledWith("ci-black", { quantity: 3 });
    expect(inCart()).toEqual(["black x3 ci-black"]);
  });
});
