/** Spec 072 §4.14: logging out empties this device's cart; the account keeps its own */
import { renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { signOut } from "next-auth/react";
import { addToCart } from "@/app/actions/cart";
import { useLogout } from "@/hooks/useLogout";
import { useCartStore, type CartItem } from "@/store/useCartStore";

vi.mock("@/app/actions/cart", () => ({
  addToCart: vi.fn(async () => ({ success: true })),
  addKitToCart: vi.fn(async () => ({ success: true })),
}));
vi.mock("@/app/actions/auth-nextauth", () => ({ logoutUserAction: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const line = (id: string, extra: Partial<CartItem> = {}) =>
  ({ id, slug: id, name: id, priceValue: 10, quantity: 2, ...extra }) as CartItem;
const logout = () => renderHook(() => useLogout()).result.current();
const cart = () => useCartStore.getState().items.map((item) => item.id);

beforeEach(() => {
  vi.clearAllMocks();
  useCartStore.setState({
    items: [line("saved", { cartItemId: "ci-1" }), line("unsaved")],
    kits: [],
    promoCode: "SAVE",
  });
});

it("sends the account what it does not hold, then empties the device before signing out", async () => {
  let atSignOut: string[] | undefined;
  vi.mocked(signOut).mockImplementation((async () => {
    atSignOut = cart();
  }) as never);
  await expect(logout()).resolves.toBe(true);
  expect(vi.mocked(addToCart).mock.calls.map(([sent]) => sent.productId)).toEqual(["unsaved"]);
  expect(atSignOut).toEqual([]);
  expect(cart()).toEqual([]);
  expect(useCartStore.getState().promoCode).toBeNull();
});

it("keeps the cart when signing out failed", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.mocked(signOut).mockRejectedValue(new Error("offline"));
  await expect(logout()).resolves.toBe(false);
  expect(cart()).toEqual(["saved", "unsaved"]);
  expect(useCartStore.getState().promoCode).toBe("SAVE");
});
