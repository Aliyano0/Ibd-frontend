/**
 * Spec 055 §20–§22: a restored checkout keeps its link, an account's checkout asks a signed-out shopper to sign in,
 * and the signed-in profile fills a checkout form that was drawn before it had loaded.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { useDraftOrder } from "@/app/(protected)/checkout/hooks/useDraftOrder";
import { useCheckoutForm } from "@/app/(protected)/checkout/hooks/useCheckoutForm";
import {
  ResumeOtherAccount,
  ResumeSignIn,
} from "@/app/(protected)/checkout/components/ResumeBanners";
import { useCartStore } from "@/store/useCartStore";
import { useUserStore, type UserProfile } from "@/store/userStore";
import type { CheckoutFormData } from "@/app/(protected)/checkout/types";

const mockResume = vi.fn();
const mockSave = vi.fn();
const mockAsGuest = vi.fn();
const mockSignOut = vi.fn();
vi.mock("@/app/actions/draftOrders", () => ({
  resumeDraftOrder: (...args: unknown[]) => mockResume(...args),
  saveDraftOrder: (...args: unknown[]) => mockSave(...args),
  continueDraftAsGuest: (...args: unknown[]) => mockAsGuest(...args),
}));
vi.mock("next-auth/react", () => ({ signOut: (...args: unknown[]) => mockSignOut(...args) }));
vi.mock("@/app/actions/products", () => ({
  getProductById: async () => ({ success: false }),
}));
vi.mock("@/app/actions/auth", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/accountCart", () => ({
  cartTurn: (run: () => Promise<unknown>) => run(),
  matchAccountCart: async (lines: unknown[], kits: unknown[]) => ({
    lines,
    kits,
    removedOthers: [],
    complete: true,
  }),
}));

const address = {
  fullName: "Saved Buyer",
  phoneNumber: "+923007654321",
  addressLine1: "House 9, Saved Street",
  city: "Karachi",
  state: "Sindh",
  postalCode: "75600",
  country: "Pakistan",
};

const answer = (accountCheckout?: boolean) => ({
  success: true,
  data: {
    draftOrder: {
      id: "draft-1",
      email: "buyer@example.com",
      ...(accountCheckout === undefined ? {} : { accountCheckout }),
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
  shipping: {
    fullName: "Saved Buyer",
    email: "buyer@example.com",
    phone: "+923007654321",
    address: "House 9, Saved Street",
    city: "Karachi",
    province: "Sindh",
    postalCode: "75600",
  },
  billing: null,
  useSeparateBilling: false,
  payment: { method: "cod", account: null },
  guest: { honeypot: "" },
  shippingMethodId: "",
} as unknown as CheckoutFormData;

const props = (over: Record<string, unknown> = {}) => ({
  resumeToken: "token-from-the-email" as string | null,
  step: "shipping" as const,
  formData,
  totals: { subtotal: 100, shippingCost: 0, discount: 0, total: 100 },
  appliedPromoCode: null,
  isAuthenticated: false,
  csrfToken: null,
  csrfSignature: null,
  enabled: true,
  ...over,
});

const line = { id: "p1", name: "Tape", priceValue: 100, price: "Rs. 100", quantity: 1 } as never;

beforeEach(() => {
  mockResume.mockReset();
  mockSave.mockReset().mockResolvedValue({ success: true });
  mockAsGuest.mockReset().mockResolvedValue({ success: true });
  mockSignOut.mockReset().mockResolvedValue(undefined);
  useCartStore.setState({ items: [line], kits: [], promoCode: null });
  localStorage.clear();
});

describe("an account's saved checkout opened signed out", () => {
  it("asks for sign-in and leaves the cart alone", async () => {
    mockResume.mockResolvedValue(answer(true));
    const { result } = renderHook(() => useDraftOrder(props()));

    await waitFor(() => expect(result.current.resumeStatus).toBe("sign_in"));

    expect(result.current.resumePatch).toBeNull();
    expect(useCartStore.getState().items).toEqual([line]);
  });

  it("is restored once the shopper turns out to be signed in", async () => {
    mockResume.mockResolvedValue(answer(true));
    const { result, rerender } = renderHook((p) => useDraftOrder(p), { initialProps: props() });
    await waitFor(() => expect(result.current.resumeStatus).toBe("sign_in"));

    rerender(props({ isAuthenticated: true }));

    await waitFor(() => expect(result.current.resumePatch).not.toBeNull());
    expect(mockResume).toHaveBeenCalledTimes(2);
  });

  it.each([false, undefined])(
    "a guest's checkout (accountCheckout %s) is restored signed out",
    async (accountCheckout) => {
      mockResume.mockResolvedValue(answer(accountCheckout));
      const { result } = renderHook(() => useDraftOrder(props()));

      await waitFor(() => expect(result.current.resumePatch).not.toBeNull());
    },
  );

  it("offers sign-in, back to the same link, and a guest way on", () => {
    const onGuest = vi.fn();
    render(
      <ResumeSignIn
        resumeToken="abc_123"
        onContinueAsGuest={onGuest}
        pending={false}
        error={null}
      />,
    );

    expect(screen.getByRole("link", { name: "Sign in to continue" })).toHaveAttribute(
      "href",
      `/login?callbackUrl=${encodeURIComponent("/checkout?resume=abc_123")}`,
    );
    screen.getByRole("button", { name: "Continue as guest" }).click();
    expect(onGuest).toHaveBeenCalledOnce();
  });
});

describe("continuing an account's checkout as a guest", () => {
  const held = async () => {
    mockResume.mockResolvedValue(answer(true));
    const hook = renderHook(() => useDraftOrder(props()));
    await waitFor(() => expect(hook.result.current.resumeStatus).toBe("sign_in"));
    return hook;
  };

  it("moves the checkout to a guest's, then restores it", async () => {
    const { result } = await held();
    mockResume.mockResolvedValue(answer(false));

    await act(() => result.current.continueAsGuest());

    expect(mockAsGuest).toHaveBeenCalledWith("token-from-the-email");
    expect(result.current.resumeStatus).not.toBe("sign_in");
    expect(result.current.resumePatch).not.toBeNull();
  });

  it("stays on the sign-in screen and says so when it fails", async () => {
    const { result } = await held();
    mockAsGuest.mockResolvedValue({ success: false, message: "boom" });

    await act(() => result.current.continueAsGuest());

    expect(result.current.resumeStatus).toBe("sign_in");
    expect(result.current.guestError).toMatch(/could not continue as a guest/i);
    expect(result.current.guestPending).toBe(false);
  });

  it("says so when there is no answer, and the button can be pressed again", async () => {
    const { result } = await held();
    mockAsGuest.mockRejectedValue(new TypeError("Failed to fetch"));

    await act(() => result.current.continueAsGuest());

    expect(result.current.resumeStatus).toBe("sign_in");
    expect(result.current.guestError).toMatch(/could not reach the shop/i);
    expect(result.current.guestPending).toBe(false);

    // The checkout became a guest's but reading it got no answer
    mockAsGuest.mockResolvedValue({ success: true });
    mockResume.mockRejectedValue(new TypeError("Failed to fetch"));
    await act(() => result.current.continueAsGuest());

    expect(result.current.resumeStatus).toBe("sign_in");
    expect(result.current.guestPending).toBe(false);
  });

  it("says the link has expired when it has", async () => {
    const { result } = await held();
    mockAsGuest.mockResolvedValue({ success: false, expired: true, message: "Expired." });

    await act(() => result.current.continueAsGuest());

    expect(result.current.resumeStatus).toBe("expired");
  });
});

describe("an account's saved checkout opened from another account", () => {
  const other = { isAuthenticated: true, accountEmail: "someone-else@example.com" };

  it("is held back: the cart is left alone and nothing is saved over it", async () => {
    mockResume.mockResolvedValue(answer(true));
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() => useDraftOrder(props({ ...other, step: "payment" })));
      await act(() => vi.advanceTimersByTimeAsync(100)); // the answer arrives, and React draws it
      await act(() => vi.advanceTimersByTimeAsync(3500));

      expect(result.current.resumeStatus).toBe("other_account");
      expect(result.current.resumePatch).toBeNull();
      expect(useCartStore.getState().items).toEqual([line]);
      expect(mockSave).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("asks for sign-in once they have signed out", async () => {
    mockResume.mockResolvedValue(answer(true));
    const { result, rerender } = renderHook((p) => useDraftOrder(p), {
      initialProps: props(other),
    });
    await waitFor(() => expect(result.current.resumeStatus).toBe("other_account"));

    rerender(props());

    await waitFor(() => expect(result.current.resumeStatus).toBe("sign_in"));
  });

  it("is restored for its own account, whatever the letter case", async () => {
    mockResume.mockResolvedValue(answer(true));
    const { result } = renderHook(() =>
      useDraftOrder(props({ isAuthenticated: true, accountEmail: "Buyer@Example.com" })),
    );

    await waitFor(() => expect(result.current.resumePatch).not.toBeNull());
  });

  it("keeps the cart when signing out gets no answer", async () => {
    mockSignOut.mockRejectedValue(new TypeError("Failed to fetch"));
    render(<ResumeOtherAccount resumeToken="abc_123" signedInAs="someone-else@example.com" />);

    screen.getByRole("button", { name: "Sign out and continue" }).click();

    await waitFor(() => expect(useCartStore.getState().items).toEqual([line]));
  });

  it("signs out back to the link, taking this device's cart with it", () => {
    render(<ResumeOtherAccount resumeToken="abc_123" signedInAs="someone-else@example.com" />);

    expect(screen.getByText("someone-else@example.com")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to my own checkout" })).toHaveAttribute(
      "href",
      "/checkout",
    );
    screen.getByRole("button", { name: "Sign out and continue" }).click();
    expect(useCartStore.getState().items).toEqual([]);
    expect(mockSignOut).toHaveBeenCalledWith({ callbackUrl: "/checkout?resume=abc_123" });
  });
});

describe("saving a restored checkout", () => {
  const savedWith = async (over: Record<string, unknown>) => {
    vi.useFakeTimers();
    try {
      renderHook(() => useDraftOrder(props({ step: "payment", ...over })));
      await act(() => vi.advanceTimersByTimeAsync(3500));
    } finally {
      vi.useRealTimers();
    }
    return mockSave.mock.calls[0]?.[0] as Record<string, unknown>;
  };

  it("sends the link's token, so the link keeps working", async () => {
    mockResume.mockResolvedValue(answer(false));
    expect(await savedWith({})).toMatchObject({ resumeToken: "token-from-the-email" });
  });

  it("sends none for a checkout that was not opened from a link", async () => {
    expect(await savedWith({ resumeToken: null })).not.toHaveProperty("resumeToken");
  });
});

describe("a signed-in shopper's checkout form", () => {
  const profile = (over: Partial<UserProfile> = {}) =>
    ({
      name: "Local Customer",
      email: "buyer@example.com",
      phone: "",
      address: "",
      city: "",
      ...over,
    }) as UserProfile;

  beforeEach(() => useUserStore.setState({ profile: null }));

  const open = () =>
    renderHook(
      (p: { signedIn: boolean }) =>
        useCheckoutForm(p.signedIn, p.signedIn ? "buyer@example.com" : null),
      {
        initialProps: { signedIn: false },
      },
    );

  it("is filled when sign-in loads after the page, and again as more of the profile arrives", () => {
    const { result, rerender } = open();
    expect(result.current.formData.shipping.email).toBe("");

    act(() => useUserStore.setState({ profile: profile() }));
    rerender({ signedIn: true });
    expect(result.current.formData.shipping).toMatchObject({
      fullName: "Local Customer",
      email: "buyer@example.com",
      phone: "",
    });

    act(() => useUserStore.setState({ profile: profile({ phone: "+923001234567" }) }));
    expect(result.current.formData.shipping.phone).toBe("+923001234567");
  });

  it("keeps what the shopper typed, including a field they emptied", () => {
    const { result, rerender } = open();
    act(() => result.current.updateField("shipping", "fullName", "Gift for Sara"));
    act(() => result.current.updateField("shipping", "email", ""));

    act(() => useUserStore.setState({ profile: profile() }));
    rerender({ signedIn: true });

    expect(result.current.formData.shipping).toMatchObject({
      fullName: "Gift for Sara",
      email: "",
    });
  });

  it("is not filled from another account's stored profile", () => {
    const { result, rerender } = open();
    act(() => useUserStore.setState({ profile: profile({ email: "someone-else@example.com" }) }));
    rerender({ signedIn: true });

    expect(result.current.formData.shipping).toMatchObject({ fullName: "", email: "" });
  });
});

describe("a held checkout read again after the shopper signs in", () => {
  it("offers a retry when that read gets no answer", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    mockResume.mockResolvedValue(answer(true));
    const hook = renderHook((over: Parameters<typeof props>[0]) => useDraftOrder(props(over)), {
      initialProps: {},
    });
    await waitFor(() => expect(hook.result.current.resumeStatus).toBe("sign_in"));

    mockResume.mockRejectedValue(new TypeError("Failed to fetch"));
    hook.rerender({ isAuthenticated: true, accountEmail: "buyer@example.com" });

    await waitFor(() => expect(hook.result.current.resumeStatus).toBe("failed"));
  });
});
