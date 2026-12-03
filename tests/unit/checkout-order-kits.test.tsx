/**
 * What an order sends for the kits in the cart (frontend spec 054 FE 5b). A guest's order lists the kits (kit,
 * how many, the option chosen for each part the shopper chose); a signed-in shopper's kits are in the account cart,
 * which the API reads, so nothing is sent. A cart with no kit sends no `kits` key at all.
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

let cartKits: unknown[] = [];
vi.mock("@/store/useCartStore", () => ({
  useCartStore: () => ({ items: [], kits: cartKits, subtotal: () => 0, clearCart: vi.fn() }),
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
    await result.current.submitOrder(formData, { total: 3250, promoCode: null });
  });
  expect(mockPlaceOrder).toHaveBeenCalledTimes(1);
  return mockPlaceOrder.mock.calls[0]![0] as CreateOrderData;
};

describe("order payload: kits", () => {
  beforeEach(() => {
    mockPlaceOrder.mockReset();
    mockPlaceOrder.mockResolvedValue({
      success: true,
      data: { id: "order-1", orderNumber: "IBD-1001" },
      message: "Order created",
    });
    vi.mocked(useSession).mockReturnValue({ data: null, status: "unauthenticated" } as never);
    cartKits = [
      {
        kitId: "k1",
        slug: "study-starter",
        name: "Study Starter Kit",
        image: "",
        price: 1500,
        quantity: 2,
        choices: { "part-a": "v-red" },
        choiceLabels: ["Notebook: Red"],
        cartKitId: "ck1",
      },
      { kitId: "k2", slug: "bag", name: "Bag Kit", image: "", price: 900, quantity: 1 },
    ];
  });

  it("sends a guest's kits with their choices, and nothing the cart only uses for display", async () => {
    expect((await submit()).kits).toEqual([
      { kitId: "k1", quantity: 2, choices: { "part-a": "v-red" } },
      { kitId: "k2", quantity: 1 },
    ]);
  });

  it("sends no kit key for a cart without kits", async () => {
    cartKits = [];
    expect(await submit()).not.toHaveProperty("kits");
  });

  it("sends no kits for a signed-in order: the API reads the account cart", async () => {
    vi.mocked(useSession).mockReturnValue({
      data: { user: { id: "u1", email: "buyer@example.com" } },
      status: "authenticated",
    } as never);
    expect(await submit()).not.toHaveProperty("kits");
  });
});
