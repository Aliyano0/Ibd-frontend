/**
 * XPay checkout path (spec 041 §2.1, §6.5, §8.2)
 *
 * The contract this file pins down is the one a customer would notice if it broke:
 *
 *  - an `xpay` submission creates the order and opens the **payment panel** — never the
 *    success screen, because the order is not paid yet;
 *  - the cart and the saved draft survive until the backend says `PAID`;
 *  - switching to COD/Bank Transfer from the panel costs nothing and loses nothing.
 *
 * The panel itself is stubbed: its own state machine is covered elsewhere, and what is
 * under test here is the wiring between it and `CheckoutClient`.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { renderWithProviders, userEvent } from "@/tests/utils";
import CheckoutClient from "@/app/(protected)/checkout/CheckoutClient";
import type { CheckoutFormData } from "@/app/(protected)/checkout/types";
import { resetRecentQuote } from "@/hooks/useCartPricing";

// ── Spies referenced only from inside factories/closures (TDZ-safe) ──────────────
const mockPlaceOrder = vi.fn();
const mockGetXpayConfig = vi.fn();
const mockGetCSRFTokenPair = vi.fn();
const mockPurgeLegacyCsrfSignature = vi.fn();
const mockClearCart = vi.fn();
const mockQuoteBasket = vi.fn();
const mockToastError = vi.fn();

/** What the checkout hands the payment panel, as far as these tests read it. */
type PanelProps = {
  orderId: string;
  orderNumber: string;
  total: number;
  config: unknown;
  guestEmail?: string;
  csrfToken?: string | null;
  onPaid: () => void;
  onSwitchMethod: (method: string) => void;
  [key: string]: unknown;
};

let panelProps: PanelProps | null = null;

const XPAY_ORDER = { id: "order-1", orderNumber: "IBD-1001" };

vi.mock("@/app/actions/orders", () => ({
  placeOrder: (...args: unknown[]) => mockPlaceOrder(...args),
}));

vi.mock("@/app/actions/payment", () => ({
  getXpayConfig: (...args: unknown[]) => mockGetXpayConfig(...args),
  getPaymentAccounts: vi.fn(),
  uploadPaymentReceipt: vi.fn(),
}));

vi.mock("@/app/actions/csrf", () => ({
  getCSRFTokenPair: (...args: unknown[]) => mockGetCSRFTokenPair(...args),
}));

vi.mock("@/lib/csrf", () => ({
  purgeLegacyCsrfSignature: (...args: unknown[]) => mockPurgeLegacyCsrfSignature(...args),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: (...args: unknown[]) => mockToastError(...args) },
}));

// `lib/api-client` imports the NextAuth server config at module scope, which pulls
// `next/server` into a jsdom test. Every action this flow uses is mocked anyway.
// The basket quote (spec 054 FE 4b): every price on the page comes from this answer.
vi.mock("@/app/actions/quote", () => ({
  quoteBasket: (...args: unknown[]) => mockQuoteBasket(...args),
}));

vi.mock("@/lib/api-client", () => ({
  apiClient: vi.fn(),
  ApiClientError: class ApiClientError extends Error {},
}));

// ── Cart store: one item, so the empty-cart redirect cannot fire ─────────────────
vi.mock("@/store/useCartStore", () => ({
  useCartStore: () => ({
    items: [{ id: "prod-1", quantity: 1, price: 1649, name: "Book" }],
    kits: [],
    subtotal: () => 1649,
    isHydrated: true,
    promoValidation: null,
    clearCart: (...args: unknown[]) => mockClearCart(...args),
  }),
}));

// ── Checkout's own hooks ────────────────────────────────────────────────────────
vi.mock("@/app/(protected)/checkout/hooks/useCheckoutForm", async () => {
  const { useState, useCallback } = await import("react");
  const initial = (): CheckoutFormData => ({
    shipping: {
      fullName: "Ayesha Khan",
      email: "ayesha@example.com",
      phone: "03001234567",
      address: "1 Test Street",
      city: "Karachi",
      province: "Sindh",
      postalCode: "75500",
      saveAddress: false,
    },
    billing: null,
    useSeparateBilling: false,
    // The customer picks "Pay Online" on the payment step
    payment: { method: "xpay", account: null },
    shippingMethodId: "std",
    promo: { code: null, applied: false },
    guest: { createAccount: false, password: "", honeypot: "" },
    receipt: null,
  });

  return {
    useCheckoutForm: () => {
      const [formData, setFormData] = useState<CheckoutFormData>(initial);
      const updateField = useCallback(
        (section: keyof CheckoutFormData, field: string, value: unknown) => {
          setFormData((prev) => ({
            ...prev,
            [section]: { ...(prev[section] as object), [field]: value },
          }));
        },
        [],
      );
      return {
        formData,
        errors: {},
        updateField,
        updateSection: useCallback(() => {}, []),
        validateStep: useCallback(async () => true, []),
        clearForm: useCallback(() => setFormData(initial()), []),
        isHydrated: true,
        setShippingMethodId: useCallback(() => {}, []),
        setReceipt: useCallback(() => {}, []),
        applyDraftResume: useCallback(() => {}, []),
      };
    },
  };
});

vi.mock("@/app/(protected)/checkout/hooks/useShippingMethods", () => ({
  useShippingMethods: () => ({
    methods: [],
    selectedMethod: { id: "std", name: "Standard Delivery", duration: "3-5 days" },
    selectedId: "std",
    setSelectedId: vi.fn(),
    shippingCost: 250,
    freeShippingProgress: null,
    loading: false,
    error: null,
  }),
}));

vi.mock("@/app/(protected)/checkout/hooks/useDraftOrder", () => ({
  useDraftOrder: () => ({
    resumeStatus: "idle",
    resumeMessage: null,
    resumePatch: null,
    resumeNotices: [],
    dismissNotices: vi.fn(),
  }),
}));

// ── Step components: thin stubs that expose the handlers under test ─────────────
vi.mock("@/app/(protected)/checkout/components/CheckoutHeader", () => ({
  CheckoutHeader: ({ step }: { step: string }) => <div data-testid="header">{step}</div>,
}));

vi.mock("@/app/(protected)/checkout/components/ShippingStep", () => ({
  ShippingStep: ({ onNext }: { onNext: () => void }) => (
    <button data-testid="shipping-next" onClick={() => void onNext()}>
      to-payment
    </button>
  ),
}));

vi.mock("@/app/(protected)/checkout/components/PaymentStep", () => ({
  PaymentStep: (props: {
    data: { method: string };
    showXpay?: boolean;
    gatewayUnavailable?: boolean;
    onNext: () => void;
  }) => {
    return (
      <>
        <div data-testid="payment-method">{props.data.method}</div>
        <div data-testid="show-xpay">{String(props.showXpay)}</div>
        <div data-testid="gateway-unavailable">{String(props.gatewayUnavailable)}</div>
        <button data-testid="payment-next" onClick={() => props.onNext()}>
          to-review
        </button>
      </>
    );
  },
}));

vi.mock("@/app/(protected)/checkout/components/ReviewStep", () => ({
  ReviewStep: ({
    onSubmit,
    submitBlockedReason,
  }: {
    onSubmit: () => void;
    submitBlockedReason?: string | null;
  }) => (
    <>
      {submitBlockedReason && <p data-testid="blocked-reason">{submitBlockedReason}</p>}
      <button
        data-testid="place-order"
        disabled={!!submitBlockedReason}
        onClick={() => void onSubmit()}
      >
        place-order
      </button>
    </>
  ),
}));

vi.mock("@/app/(protected)/checkout/components/XPayPaymentPanel", () => ({
  XPayPaymentPanel: (props: PanelProps) => {
    panelProps = props;
    return (
      <div data-testid="xpay-panel">
        <button data-testid="panel-paid" onClick={() => props.onPaid()}>
          paid
        </button>
        <button data-testid="panel-switch-cod" onClick={() => props.onSwitchMethod("cod")}>
          switch-to-cod
        </button>
      </div>
    );
  },
}));

vi.mock("@/app/(protected)/checkout/components/OrderSummary", () => ({
  OrderSummary: () => <div data-testid="order-summary" />,
}));

vi.mock("@/app/(protected)/checkout/components/CheckoutGate", () => ({
  CheckoutGate: () => <div data-testid="checkout-gate" />,
}));

vi.mock("@/app/(protected)/checkout/components/ErrorRecoveryModal", () => ({
  ErrorRecoveryModal: () => null,
}));

vi.mock("@/app/(protected)/checkout/components/GuestAccountCreation", () => ({
  GuestAccountCreation: () => null,
}));

vi.mock("@/app/(protected)/checkout/components/ShippingMethodSelect", () => ({
  ShippingMethodSelect: () => null,
}));

vi.mock("@/app/(protected)/checkout/components/FreeShippingProgress", () => ({
  FreeShippingProgress: () => null,
}));

vi.mock("@/app/(protected)/checkout/components/ResumeBanners", () => ({
  ResumeExpiredBanner: () => null,
  ResumeChangesBanner: () => null,
}));

const ENABLED_CONFIG = {
  enabled: true,
  unavailable: false,
  publishableKey: "pk_test_123",
  accountId: "acc-1",
  sdkUrl: "https://cdn.xstak.com/xpay.js",
  mode: "test",
  methods: ["card", "jazzcash"],
  currency: "PKR",
};

/** Walk shipping → payment → review and press the place-order button */
const placeOrderThroughFlow = async () => {
  await userEvent.click(await screen.findByTestId("shipping-next"));
  await userEvent.click(await screen.findByTestId("payment-next"));
  // Place order stays off until the server has priced the basket
  await waitFor(() => expect(screen.getByTestId("place-order")).toBeEnabled());
  await userEvent.click(screen.getByTestId("place-order"));
};

const quoteOf = (over: Record<string, unknown> = {}, totals: Record<string, unknown> = {}) => ({
  success: true,
  data: {
    quote: {
      lines: [],
      unavailable: [],
      kits: [],
      totals: {
        subtotal: 1649,
        discountAmount: 0,
        discountSource: null,
        shippingCost: 250,
        giftWrapTotal: 0,
        total: 1899,
        ...totals,
      },
      itemSavings: { amount: 0, name: null },
      spend: { applied: null, hint: null },
      promo: { status: "none" },
      shipping: { methodId: "std", cost: 250 },
      ...over,
    },
  },
});

beforeEach(() => {
  vi.clearAllMocks();
  panelProps = null;

  resetRecentQuote();
  mockQuoteBasket.mockResolvedValue(quoteOf());
  mockGetCSRFTokenPair.mockResolvedValue({ token: "csrf-token", signature: "csrf-signature" });
  mockGetXpayConfig.mockResolvedValue({ success: true, data: ENABLED_CONFIG });
  mockPlaceOrder.mockResolvedValue({
    success: true,
    data: { ...XPAY_ORDER, orderNumber: XPAY_ORDER.orderNumber },
    message: "Order created",
  });
});

describe("CheckoutClient — XPay path", () => {
  it("offers the online option only when the config call succeeded (§8.2)", async () => {
    renderWithProviders(<CheckoutClient />);
    await userEvent.click(await screen.findByTestId("shipping-next"));

    await waitFor(() => expect(screen.getByTestId("show-xpay")).toHaveTextContent("true"));
    expect(screen.getByTestId("gateway-unavailable")).toHaveTextContent("false");
    expect(mockGetXpayConfig).toHaveBeenCalled();
  });

  it("hides the online option when the config call fails, instead of breaking later", async () => {
    mockGetXpayConfig.mockRejectedValue(new Error("gateway config unavailable"));

    renderWithProviders(<CheckoutClient />);
    await userEvent.click(await screen.findByTestId("shipping-next"));

    await waitFor(() => expect(screen.getByTestId("show-xpay")).toHaveTextContent("false"));
    expect(screen.getByTestId("gateway-unavailable")).toHaveTextContent("false");
  });

  it("opens the payment panel for an unpaid order — never the success screen", async () => {
    renderWithProviders(<CheckoutClient />);
    await placeOrderThroughFlow();

    const panel = await screen.findByTestId("xpay-panel");

    // The order is created, so the panel gets its real context: id, number and total
    expect(panelProps!.orderId).toBe(XPAY_ORDER.id);
    expect(panelProps!.orderNumber).toBe(XPAY_ORDER.orderNumber);
    expect(panelProps!.total).toBe(1649 + 250);
    expect(panelProps!.config).toEqual(ENABLED_CONFIG);
    expect(panelProps!.guestEmail).toBe("ayesha@example.com");
    expect(panelProps!.csrfToken).toBe("csrf-token");

    // "Order created" must not read as "paid" (the success screen would claim it)
    expect(screen.queryByText("Order Placed Successfully!")).not.toBeInTheDocument();
    expect(screen.queryByTestId("header")).toBeInTheDocument();
    expect(panel).toBeInTheDocument();
  });

  it("keeps the cart until the backend confirms PAID (§6.5)", async () => {
    renderWithProviders(<CheckoutClient />);
    await placeOrderThroughFlow();
    await screen.findByTestId("xpay-panel");

    expect(mockClearCart).not.toHaveBeenCalled();
  });

  it("clears the cart and shows the success screen once PAID arrives", async () => {
    renderWithProviders(<CheckoutClient />);
    await placeOrderThroughFlow();
    await screen.findByTestId("xpay-panel");

    await userEvent.click(screen.getByTestId("panel-paid"));

    await waitFor(() => expect(mockClearCart).toHaveBeenCalledTimes(1));
    expect(await screen.findByText("Order Placed Successfully!")).toBeInTheDocument();
    expect(screen.getByText(XPAY_ORDER.orderNumber)).toBeInTheDocument();
    expect(screen.queryByTestId("xpay-panel")).not.toBeInTheDocument();
  });

  it("switching to COD from the panel returns to the payment step with the cart intact", async () => {
    renderWithProviders(<CheckoutClient />);
    await placeOrderThroughFlow();
    await screen.findByTestId("xpay-panel");

    await userEvent.click(screen.getByTestId("panel-switch-cod"));

    await waitFor(() => expect(screen.getByTestId("payment-method")).toHaveTextContent("cod"));
    expect(screen.queryByTestId("xpay-panel")).not.toBeInTheDocument();
    expect(screen.queryByText("Order Placed Successfully!")).not.toBeInTheDocument();
    // The unpaid order is left to the backend's sweeps; nothing local is thrown away
    expect(mockClearCart).not.toHaveBeenCalled();
  });
});

describe("CheckoutClient — prices come from the basket quote (spec 054 FE 4b)", () => {
  it("sends the quote's total as expectedTotal and the order carries no code when none applied", async () => {
    mockQuoteBasket.mockResolvedValue(quoteOf({}, { subtotal: 1500, total: 1750 }));
    renderWithProviders(<CheckoutClient />);
    await placeOrderThroughFlow();
    await screen.findByTestId("xpay-panel");

    const body = mockPlaceOrder.mock.calls[0]![0];
    expect(body.expectedTotal).toBe(1750);
    expect(body.promoCode).toBeUndefined();
    // The request the server priced: the cart lines and the chosen delivery method
    expect(mockQuoteBasket.mock.calls[0]![0]).toMatchObject({
      items: [{ productId: "prod-1", quantity: 1 }],
      shippingMethodId: "std",
    });
  });

  it("asks again right before placing the order, and stops when the total changed", async () => {
    renderWithProviders(<CheckoutClient />);
    await userEvent.click(await screen.findByTestId("shipping-next"));
    await userEvent.click(await screen.findByTestId("payment-next"));
    await waitFor(() => expect(screen.getByTestId("place-order")).toBeEnabled());

    // A deal ended since the shopper looked: the fresh answer is dearer
    mockQuoteBasket.mockResolvedValue(quoteOf({}, { subtotal: 1800, total: 2050 }));
    await userEvent.click(screen.getByTestId("place-order"));

    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith(expect.stringMatching(/Prices changed.*2,050/)),
    );
    expect(mockPlaceOrder).not.toHaveBeenCalled();
  });

  it("sends a code only when the server applied it", async () => {
    mockQuoteBasket.mockResolvedValue(
      quoteOf(
        {
          promo: {
            status: "applied",
            code: "EID10",
            discountType: "PERCENTAGE",
            discountValue: 10,
            discountAmount: 165,
          },
        },
        { discountAmount: 165, discountSource: "PROMO", total: 1734 },
      ),
    );
    renderWithProviders(<CheckoutClient />);
    await placeOrderThroughFlow();
    await screen.findByTestId("xpay-panel");

    const body = mockPlaceOrder.mock.calls[0]![0];
    expect(body.promoCode).toBe("EID10");
    expect(body.expectedTotal).toBe(1734);
  });

  it("does not send a code that spend and save beat", async () => {
    mockQuoteBasket.mockResolvedValue(
      quoteOf(
        {
          promo: {
            status: "beaten",
            code: "EID10",
            wouldSave: 100,
            message: "Spend and save saves more.",
          },
          spend: {
            applied: {
              dealId: "sd",
              dealName: "Rs. 200 off",
              minimum: 1000,
              saving: 200,
              dealEndsAt: null,
            },
            hint: null,
          },
        },
        { discountAmount: 200, discountSource: "SPEND_AND_SAVE", total: 1699 },
      ),
    );
    renderWithProviders(<CheckoutClient />);
    await placeOrderThroughFlow();
    await screen.findByTestId("xpay-panel");

    const body = mockPlaceOrder.mock.calls[0]![0];
    expect(body.promoCode).toBeUndefined();
    expect(body.expectedTotal).toBe(1699);
  });

  it("cannot place the order while the quote has failed", async () => {
    mockQuoteBasket.mockResolvedValue({ success: false, message: "boom", data: undefined });
    renderWithProviders(<CheckoutClient />);
    await userEvent.click(await screen.findByTestId("shipping-next"));
    await userEvent.click(await screen.findByTestId("payment-next"));

    await waitFor(() =>
      expect(screen.getByTestId("blocked-reason")).toHaveTextContent(/could not be refreshed/i),
    );
    expect(screen.getByTestId("place-order")).toBeDisabled();
    // The page says so, with a retry
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(mockPlaceOrder).not.toHaveBeenCalled();

    // Retry succeeds: the order can be placed
    mockQuoteBasket.mockResolvedValue(quoteOf());
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByTestId("place-order")).toBeEnabled());
  });
});
