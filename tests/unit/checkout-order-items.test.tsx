/**
 * What a **guest** order sends for each cart line (spec 048 §8). The API builds a guest order from this list, so a
 * line without its option is an order that does not say which size or colour was bought, and the API refuses it for
 * products that have options. The cart held the option; the request used to drop it.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useSession } from "next-auth/react";
import { useOrderSubmission } from "@/app/(protected)/checkout/hooks/useOrderSubmission";
import type { CheckoutFormData } from "@/app/(protected)/checkout/types";
import type { CreateOrderData } from "@/types/api";

const mockPlaceOrder = vi.fn();
vi.mock("@/app/actions/orders", () => ({
  placeOrder: (...args: unknown[]) => mockPlaceOrder(...args),
}));
vi.mock("@/app/actions/promoCode", () => ({ validatePromoCode: vi.fn() }));

const line = (extra: Record<string, unknown>) => ({
  slug: "x",
  name: "Item",
  price: "Rs. 100",
  priceValue: 100,
  image: "/a.png",
  category: "Test",
  quantity: 1,
  ...extra,
});
const cartLines = [
  line({ id: "board", variantId: "small", variantLabel: "size: 2x3", quantity: 2 }),
  line({ id: "board", variantId: "large", variantLabel: "size: 6x4" }),
  line({ id: "pen" }),
];
vi.mock("@/store/useCartStore", () => ({
  useCartStore: () => ({ items: cartLines, subtotal: () => 400, clearCart: vi.fn() }),
}));

const formData: CheckoutFormData = {
  shipping: {
    fullName: "Test Buyer",
    email: "buyer@example.com",
    phone: "03001234567",
    address: "1 Test Street",
    city: "Karachi",
    province: "Sindh",
    postalCode: "74900",
    saveAddress: false,
  },
  billing: null,
  useSeparateBilling: false,
  payment: { method: "cod", account: null },
  shippingMethodId: "delivery-method-id",
  promo: { code: null, applied: false },
  guest: { createAccount: false, password: "", honeypot: "" },
  receipt: null,
};

const submit = async (): Promise<CreateOrderData> => {
  const { result } = renderHook(() => useOrderSubmission("csrf-token", "csrf-signature"));
  await act(async () => {
    await result.current.submitOrder(formData, 250, 0, null);
  });
  expect(mockPlaceOrder).toHaveBeenCalledTimes(1);
  return mockPlaceOrder.mock.calls[0]![0] as CreateOrderData;
};

describe("order payload: cart lines", () => {
  beforeEach(() => {
    mockPlaceOrder.mockReset();
    mockPlaceOrder.mockResolvedValue({
      success: true,
      data: { id: "order-1", orderNumber: "IBD-1001" },
      message: "Order created",
    });
    vi.mocked(useSession).mockReturnValue({ data: null, status: "unauthenticated" } as never);
  });

  it("sends every guest line with the option chosen for it", async () => {
    expect((await submit()).items).toEqual([
      { productId: "board", variantId: "small", quantity: 2 },
      { productId: "board", variantId: "large", quantity: 1 },
      { productId: "pen", quantity: 1 },
    ]);
  });

  it("sends no option at all for a product that has none", async () => {
    expect((await submit()).items![2]).not.toHaveProperty("variantId");
  });

  it("names the delivery method, which the API requires", async () => {
    expect((await submit()).shippingMethodId).toBe("delivery-method-id");
  });

  it("sends no lines for a signed-in order: the API reads the saved cart", async () => {
    vi.mocked(useSession).mockReturnValue({
      data: { user: { id: "u1", email: "buyer@example.com" } },
      status: "authenticated",
    } as never);
    expect(await submit()).not.toHaveProperty("items");
  });
});
