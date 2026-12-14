/**
 * Spec 061: a server action is a request, and a request can get no answer. Then the call rejects. Each customer action
 * here says so (or carries on) instead of leaving the rejection unhandled and the screen stuck.
 */
import type { ComponentProps } from "react";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PageError from "@/app/error";
import { useDraftOrder } from "@/app/(protected)/checkout/hooks/useDraftOrder";
import { useGuestCsrfToken } from "@/app/(protected)/checkout/hooks/useGuestCsrfToken";
import { useShippingMethods } from "@/app/(protected)/checkout/hooks/useShippingMethods";
import { useOrderSubmission } from "@/app/(protected)/checkout/hooks/useOrderSubmission";
import { ErrorRecoveryModal } from "@/app/(protected)/checkout/components/ErrorRecoveryModal";
import { ORDER_NO_ANSWER } from "@/lib/noAnswer";
import { ShippingStep } from "@/app/(protected)/checkout/components/ShippingStep";
import { ReceiptReUploadModal } from "@/app/(protected)/user/ReceiptReUploadModal";
import type { CheckoutFormData } from "@/app/(protected)/checkout/types";
import CampaignBody from "@/components/campaign/CampaignBody";
import { useLogout } from "@/hooks/useLogout";

const noAnswer = () => Promise.reject(new TypeError("Failed to fetch"));

const actions = vi.hoisted(() => ({
  resumeDraftOrder: vi.fn(),
  saveDraftOrder: vi.fn(),
  getCSRFTokenPair: vi.fn(),
  checkEmailAvailability: vi.fn(),
  addAddress: vi.fn(),
  getUserAddresses: vi.fn(),
  getCampaignProducts: vi.fn(),
  getShippingMethods: vi.fn(),
  placeOrder: vi.fn(),
  reUploadOrderReceipt: vi.fn(),
  logoutUserAction: vi.fn(),
  signOut: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
  captureException: vi.fn(),
}));
vi.mock("@/app/actions/draftOrders", () => ({
  resumeDraftOrder: actions.resumeDraftOrder,
  saveDraftOrder: actions.saveDraftOrder,
}));
vi.mock("@/app/actions/csrf", () => ({ getCSRFTokenPair: actions.getCSRFTokenPair }));
vi.mock("@/app/actions/auth", () => ({ checkEmailAvailability: actions.checkEmailAvailability }));
vi.mock("@/app/actions/user", () => ({
  addAddress: actions.addAddress,
  getUserAddresses: actions.getUserAddresses,
}));
vi.mock("@/app/actions/shippingMethods", () => ({
  getShippingMethods: actions.getShippingMethods,
}));
vi.mock("@/app/actions/orders", () => ({ placeOrder: actions.placeOrder }));
vi.mock("@/app/actions/campaigns", () => ({ getCampaignProducts: actions.getCampaignProducts }));
vi.mock("@/app/actions/payment", () => ({ reUploadOrderReceipt: actions.reUploadOrderReceipt }));
vi.mock("@/app/actions/auth-nextauth", () => ({ logoutUserAction: actions.logoutUserAction }));
vi.mock("@/app/(protected)/checkout/components/ReceiptUpload", () => ({
  ReceiptUpload: (props: {
    onUploadSuccess: (token: string, meta: { fileType: string }) => void;
    error?: string | null;
  }) => (
    <>
      <button type="button" onClick={() => props.onUploadSuccess("receipt", { fileType: "png" })}>
        pick a file
      </button>
      <p>{props.error}</p>
    </>
  ),
}));
vi.mock("@/components/ProductGridCard", () => ({ default: () => <div /> }));
vi.mock("next-auth/react", async (original) => ({
  ...(await original<typeof import("next-auth/react")>()),
  useSession: () => ({ data: null, status: "unauthenticated" }),
  signOut: actions.signOut,
}));
vi.mock("sonner", () => ({ toast: { error: actions.toastError, success: actions.toastSuccess } }));
vi.mock("@sentry/nextjs", () => ({ captureException: actions.captureException }));

beforeEach(() => {
  vi.resetAllMocks();
  actions.getUserAddresses.mockResolvedValue({ success: true, data: [] });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => vi.useRealTimers());

describe("checkout", () => {
  const formData = {
    shipping: { email: "buyer@example.com" },
    billing: null,
    useSeparateBilling: false,
    payment: { method: "cod", account: null },
    shippingMethodId: null,
    guest: { honeypot: "" },
  } as unknown as CheckoutFormData;
  const draftProps = (resumeToken: string | null) => ({
    resumeToken,
    step: "shipping" as const,
    formData,
    totals: { subtotal: 0, shippingCost: 0, discount: 0, total: 0 },
    appliedPromoCode: null,
    csrfToken: null,
    csrfSignature: null,
    isAuthenticated: false,
    enabled: true,
  });

  it("a restore with no answer says it failed, rather than showing an empty checkout", async () => {
    actions.resumeDraftOrder.mockImplementation(noAnswer);
    const { result } = renderHook(() => useDraftOrder(draftProps("token")));

    await waitFor(() => expect(result.current.resumeStatus).toBe("failed"));
  });

  it("a guest's token that could not be fetched is fetched again", async () => {
    vi.useFakeTimers();
    actions.getCSRFTokenPair
      .mockImplementationOnce(noAnswer)
      .mockResolvedValue({ token: "t", signature: "s" });
    const { result } = renderHook(() => useGuestCsrfToken(true));

    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current).toEqual({ token: null, signature: null, loading: false });

    await act(() => vi.advanceTimersByTimeAsync(5_000));
    expect(result.current.token).toBe("t");
  });

  it("and at once when the browser says it is back online", async () => {
    actions.getCSRFTokenPair
      .mockImplementationOnce(noAnswer)
      .mockResolvedValue({ token: "t", signature: "s" });
    const { result } = renderHook(() => useGuestCsrfToken(true));
    await waitFor(() => expect(actions.getCSRFTokenPair).toHaveBeenCalledTimes(1));

    act(() => void window.dispatchEvent(new Event("online")));

    await waitFor(() => expect(result.current.token).toBe("t"));
  });

  it("delivery options that failed to load are fetched again when back online", async () => {
    actions.getShippingMethods
      .mockImplementationOnce(noAnswer)
      .mockResolvedValue({ success: true, data: { shippingMethods: [{ id: "m1", name: "Std" }] } });
    const { result } = renderHook(() => useShippingMethods());
    await waitFor(() => expect(result.current.error).not.toBeNull());

    act(() => void window.dispatchEvent(new Event("online")));

    await waitFor(() => expect(result.current.selectedId).toBe("m1"));
    expect(result.current.error).toBeNull();
  });

  const step = (over: Partial<ComponentProps<typeof ShippingStep>>) => (
    <ShippingStep
      data={
        {
          fullName: "A",
          phone: "03001234567",
          email: "buyer@example.com",
          address: "House 1",
          city: "Karachi",
          postalCode: "75000",
          province: "Sindh",
          saveAddress: true,
        } as ComponentProps<typeof ShippingStep>["data"]
      }
      errors={{}}
      regionalDelivery={false}
      isAuthenticated={false}
      guestCreateAccount
      honeypot=""
      setHoneypot={vi.fn()}
      onChange={vi.fn()}
      onNext={vi.fn()}
      useSeparateBilling={false}
      setUseSeparateBilling={vi.fn()}
      billingData={null}
      billingErrors={{}}
      onBillingChange={vi.fn()}
      {...over}
    />
  );

  it("an email check with no answer stops checking", async () => {
    actions.checkEmailAvailability.mockImplementation(noAnswer);
    const { container } = render(step({}));
    const email = container.querySelector("#email") as HTMLInputElement;

    await act(async () => void fireEvent.blur(email));

    expect(actions.checkEmailAvailability).toHaveBeenCalled();
    expect(email.parentElement?.querySelector(".animate-spin")).toBeNull();
  });

  it("an address that could not be saved does not hold up the step", async () => {
    actions.addAddress.mockImplementation(noAnswer);
    const onNext = vi.fn();
    render(step({ isAuthenticated: true, onNext }));

    await act(async () => screen.getByRole("button", { name: /continue/i }).click());

    expect(onNext).toHaveBeenCalled();
    expect(actions.addAddress).toHaveBeenCalled();
    expect(actions.toastSuccess).not.toHaveBeenCalled();
  });
});

describe("placing an order with no answer", () => {
  const form = {
    shipping: {
      fullName: "A",
      email: "buyer@example.com",
      phone: "03001234567",
      address: "House 1",
      city: "Karachi",
      province: "Sindh",
      postalCode: "75000",
      saveAddress: false,
    },
    billing: null,
    useSeparateBilling: false,
    payment: { method: "cod", account: null },
    shippingMethodId: "m1",
    promo: { code: null, applied: false },
    guest: { createAccount: false, password: "", honeypot: "" },
    receipt: null,
  } as unknown as CheckoutFormData;

  it.each([
    ["the browser gets nothing back", () => actions.placeOrder.mockImplementation(noAnswer)],
    [
      "the storefront cannot reach the shop",
      () =>
        actions.placeOrder.mockResolvedValue({
          success: false,
          message: "Network error occurred",
          error: { code: "NETWORK_ERROR", message: "Network error occurred" },
        }),
    ],
  ])("says so in plain words when %s", async (_case, fail) => {
    fail();
    const { result } = renderHook(() => useOrderSubmission("token", "signature"));

    let answer: unknown;
    await act(async () => {
      answer = await result.current.submitOrder(form, { total: 700, promoCode: null });
    });

    expect(answer).toEqual({ success: false, error: ORDER_NO_ANSWER, connectionLost: true });
    expect(result.current.error).toBe(ORDER_NO_ANSWER);
    expect(result.current.isSubmitting).toBe(false);
  });

  it("trying again unchanged sends the same key, so the order cannot be doubled", async () => {
    actions.placeOrder.mockImplementation(noAnswer);
    const { result } = renderHook(() => useOrderSubmission("token", "signature"));

    for (let i = 0; i < 2; i++) {
      await act(
        async () => void (await result.current.submitOrder(form, { total: 700, promoCode: null })),
      );
    }

    const [first, second] = actions.placeOrder.mock.calls;
    expect(first[3]).toEqual(expect.any(String));
    expect(second[3]).toBe(first[3]);
  });

  it("the window gives steps that cannot lead to a second order", () => {
    render(
      <ErrorRecoveryModal
        isOpen
        error={ORDER_NO_ANSWER}
        errorDetails={{ code: "NETWORK_ERROR", retryable: true }}
        onClose={vi.fn()}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: "Connection lost" })).toBeInTheDocument();
    expect(screen.getByText("Press Try Again without changing your order")).toBeInTheDocument();
    expect(screen.queryByText(/clear your cart/i)).not.toBeInTheDocument();
  });
});

describe("elsewhere", () => {
  it("a receipt upload with no answer says so and can be closed", async () => {
    actions.getCSRFTokenPair.mockImplementation(noAnswer);
    const onClose = vi.fn();
    render(<ReceiptReUploadModal orderId="o1" open onClose={onClose} onSuccess={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "pick a file" }));
    fireEvent.click(screen.getByRole("button", { name: /submit/i }));

    expect(await screen.findByText(/could not reach the shop/i)).toBeInTheDocument();
    // The Escape listener is renewed just after the message is drawn: press until it is heard
    await waitFor(() => {
      fireEvent.keyDown(window, { key: "Escape" });
      expect(onClose).toHaveBeenCalled();
    });
  });

  it("'Show more' on an offer page with no answer keeps the page", async () => {
    actions.getCampaignProducts.mockImplementation(noAnswer);
    render(
      <CampaignBody
        campaign={{ slug: "s", name: "S", status: "live", endsAt: null } as never}
        initialProducts={[{ id: "1" } as never]}
        initialPagination={{ total: 5, page: 1, limit: 24, totalPages: 1 }}
        loadFailed={false}
      />,
    );

    await act(async () => screen.getByRole("button", { name: "Show more" }).click());

    expect(screen.getByText("5 products on offer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /show more|try again/i })).toBeInTheDocument();
  });

  it("signing out with no answer says the shopper is still signed in", async () => {
    actions.logoutUserAction.mockImplementation(noAnswer);
    actions.signOut.mockImplementation(noAnswer);
    const { result } = renderHook(() => useLogout());

    await expect(result.current()).resolves.toBe(false);
    expect(actions.toastError).toHaveBeenCalledWith(
      expect.stringContaining("could not sign you out"),
    );
  });

  it("a page that throws offers another try, and is reported", () => {
    const retry = vi.fn();
    const error = new Error("drawn badly");
    render(<PageError error={error} retry={retry} />);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(retry).toHaveBeenCalled();
    expect(actions.captureException).toHaveBeenCalledWith(error);
  });
});
