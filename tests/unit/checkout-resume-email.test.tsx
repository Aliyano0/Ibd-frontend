/**
 * Spec 055: a saved checkout reopened from the emailed link must come back with the shopper's email. An address
 * has none, so without it "Place Order" refuses a form that looks complete.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useDraftOrder } from "@/app/(protected)/checkout/hooks/useDraftOrder";
import { useCartStore } from "@/store/useCartStore";
import type { CheckoutFormData } from "@/app/(protected)/checkout/types";

const mockResume = vi.fn();
vi.mock("@/app/actions/draftOrders", () => ({
  resumeDraftOrder: (...args: unknown[]) => mockResume(...args),
  saveDraftOrder: vi.fn(),
}));
vi.mock("@/app/actions/products", () => ({
  getProductById: async () => ({
    success: true,
    data: { id: "p1", slug: "tape", name: "Tape", images: [], categories: [], variants: [] },
  }),
}));

const address = {
  fullName: "Guest Resume",
  phoneNumber: "+923007654321",
  addressLine1: "House 9, Saved Street",
  city: "Karachi",
  state: "Sindh",
  postalCode: "75600",
  country: "Pakistan",
};

const answer = (email?: string | null) => ({
  success: true,
  data: {
    draftOrder: {
      id: "draft-1",
      ...(email === undefined ? {} : { email }),
      shippingAddress: address,
      billingAddress: address,
      items: [],
      paymentMethod: "COD",
      paymentAccountSelected: null,
      promoCode: null,
      shippingMethodId: null,
      createdAt: "2026-12-04T00:00:00.000Z",
      expiresAt: "2026-12-07T00:00:00.000Z",
    },
    revalidated: { items: [], subtotal: 0, shippingCost: 0, discountAmount: 0, total: 0 },
    changes: [],
  },
});

const formData = {
  shipping: { email: "" },
  payment: { method: "cod", account: null },
} as unknown as CheckoutFormData;

const props = {
  resumeToken: "token-from-the-email",
  step: "shipping" as const,
  formData,
  totals: { subtotal: 0, shippingCost: 0, discount: 0, total: 0 },
  appliedPromoCode: null,
  isAuthenticated: false,
  csrfToken: null,
  csrfSignature: null,
  enabled: false,
};

const resume = async () => {
  const { result } = renderHook(() => useDraftOrder(props));
  await waitFor(() => expect(result.current.resumePatch).not.toBeNull());
  return result.current.resumePatch!.shipping;
};

describe("resuming a saved checkout", () => {
  beforeEach(() => mockResume.mockReset());

  it("restores the shopper's email with the address", async () => {
    mockResume.mockResolvedValue(answer("guest@example.com"));
    expect(await resume()).toMatchObject({ email: "guest@example.com", fullName: "Guest Resume" });
  });

  it.each([undefined, null])(
    "leaves the form's email alone when the API gives %s",
    async (email) => {
      mockResume.mockResolvedValue(answer(email));
      expect(await resume()).not.toHaveProperty("email");
    },
  );
});

describe("a price that changed since the checkout was saved", () => {
  it("is reported once: the banner already says 'Price updated'", async () => {
    useCartStore.setState({
      items: [{ id: "p1", name: "Tape", priceValue: 520, price: "Rs. 520", quantity: 1 } as never],
      kits: [],
    });
    const changed = answer("guest@example.com");
    changed.data.revalidated.items = [
      {
        productId: "p1",
        variantId: null,
        name: "Tape",
        quantity: 1,
        unitPrice: 550,
        available: true,
      },
    ] as never;
    mockResume.mockResolvedValue(changed);

    const { result } = renderHook(() => useDraftOrder(props));
    await waitFor(() => expect(result.current.resumeNotices).toHaveLength(1));

    expect(result.current.resumeNotices[0]).toMatchObject({ kind: "price" });
    expect(result.current.resumeNotices[0]!.message).toBe("Tape is now Rs. 550.");
  });
});
