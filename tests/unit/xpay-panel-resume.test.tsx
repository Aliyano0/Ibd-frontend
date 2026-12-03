/**
 * XPay panel — resolving state from the **order** (spec 041 §8.3 A5/C1, §8.4)
 *
 * The panel asks the backend what happened to the order every time it opens, because a
 * page refresh loses the PaymentIntent id (it only ever lived in React memory, §7.6).
 * This file pins what that question is allowed to do:
 *
 *   **Only a live attempt may take the payment form away.**
 *
 * The defect it guards against reached a real customer, and the backend's own HTTP log
 * has the whole session. A freshly placed order answers `orderStatus: PENDING`,
 * `paymentStatus: PENDING`, `piStatus: null`, `attempts: 0`, `hasLiveAttempt: false`,
 * `canRetry: true` — that is simply a customer who has not paid yet — and the panel read
 * it as "confirming". The result view hides the element, the poll then spends its full
 * ~60 s budget (§4.5), and the panel lands on `pending`: *"Still confirming your
 * payment … please don't try to pay again, as that could charge you twice."* That view
 * has no Pay Now at all, so the order could never be paid online, and **Check again**
 * only bought another 60 s of the same — two of those clicks are in the log, and
 * `/payments/xpay/intent` was never requested after either one.
 *
 * The counter-cases matter just as much: an attempt that *is* still settling must keep
 * the panel watching, so "always show the form" would be the wrong fix. §8.4's table is
 * the contract under test, and `hasLiveAttempt` is the single field that decides.
 *
 * The second dead end this file pins down is the opposite reading of the same field,
 * and it is what **§Suite M-2's staging run** (2026-09-30) exposed: the backend's
 * `failureCode` was ignored, so a payment that *definitively* failed still never settled.
 * A failed attempt is not a failed order — the backend leaves the order `PENDING` on
 * purpose so the customer can retry (backend §9.1) — so `paymentStatus` (the *order's*
 * field) stays `PENDING` while the **payment** row goes `FAILED` with a curated
 * `failureCode`. Reading only `paymentStatus` meant the poll burned its budget and
 * parked on `pending`: *"please don't try to pay again, as that could charge you
 * twice"*, shown to a customer whose card had just been declined. The verdict was in
 * the payload all along (`failureCode` + `hasLiveAttempt: false`), which is the §6.15
 * pair the panel now settles on.
 *
 * The third thing this file pins is the **retry itself** (§8.4), added after the first
 * supervised staging run of the fixed flow. With the failure view reachable at last,
 * **Try payment again** re-sent the details already sitting in the element's iframe — the
 * element is deliberately never unmounted, so `confirmPayment` re-submitted the very card
 * the issuer had just declined (`05/39`), or the wallet details JazzCash had just
 * rejected, with no way for the customer to review or change anything. The click now
 * reopens the form and sends nothing at all; Pay Now is the only click that reaches XPay.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, screen, fireEvent } from "@testing-library/react";
import { renderWithProviders } from "@/tests/utils";
import { XPayPaymentPanel } from "@/app/(protected)/checkout/components/XPayPaymentPanel";
import {
  XPAY_ELEMENT_CONTAINER_ID,
  XPAY_IFRAME_ORIGIN,
} from "@/app/(protected)/checkout/components/XPayElementMount";
import type { XpayConfigResponse, XpayIntentResponse, XpayStatusResponse } from "@/types/api";

const mockGetOrderPaymentStatus = vi.fn();
/** The submission path (§4.4/§4.5): only the poll tests below touch these. */
const mockCreateXpayIntent = vi.fn();
const mockGetXpayStatus = vi.fn();

/** The panel reaches the backend only through these, and the order-status read is the
 *  subject here (§5.2b). Resolved lazily so the consts above are initialised first. */
vi.mock("@/app/actions/payment", () => ({
  createXpayIntent: (...args: unknown[]) => mockCreateXpayIntent(...args),
  getXpayStatus: (...args: unknown[]) => mockGetXpayStatus(...args),
  getOrderPaymentStatus: (...args: unknown[]) => mockGetOrderPaymentStatus(...args),
}));

/** Stand-in for `window.XPay` (§4.2). `element()` is the call the panel's readiness gate
 *  hangs off, so the fake records its options — including `onReady` — and injects an
 *  iframe into the container the way the real SDK does (same technique as
 *  `xpay-element-mount.test.tsx`). */
const elementCalls: Array<{ selector: string; options?: Record<string, unknown> }> = [];

class FakeXPay {
  element(selector: string, options?: Record<string, unknown>) {
    elementCalls.push({ selector, options });
    const container = document.querySelector(selector);
    if (container) {
      // The iframe the real SDK creates, with the `contentWindow` the readiness message's
      // provenance check compares against (same technique as `xpay-element-mount.test.tsx`).
      const frame = document.createElement("iframe");
      frame.setAttribute("data-testid", "xpay-iframe");
      frame.setAttribute("src", "https://js.xstak.com/v5/core-stage/index.html");
      if (!frame.contentWindow) {
        Object.defineProperty(frame, "contentWindow", { value: {}, configurable: true });
      }
      container.innerHTML = "";
      container.append(frame);
    }
    return this;
  }

  confirmPayment() {
    return Promise.resolve({ error: false, message: "ok" });
  }
}

/**
 * Report the element as usable the way the SDK does — the iframe's `xpay-ready` message.
 *
 * The old helper called `options.onReady(...)`, which the v5 artefact never calls *and*
 * could never receive: element options are structured-cloned into the message the SDK posts
 * into its iframe, so a function in them throws `DataCloneError` and the element never
 * initialises at all.
 */
const reportElementReady = () => {
  const frame = document.querySelector('[data-testid="xpay-iframe"]') as HTMLIFrameElement | null;
  window.dispatchEvent(
    new MessageEvent("message", {
      origin: XPAY_IFRAME_ORIGIN,
      source: (frame?.contentWindow ?? null) as MessageEventSource | null,
      data: { event: "xpay-ready", domNode: `#${XPAY_ELEMENT_CONTAINER_ID}` },
    }),
  );
};

const CONFIG: XpayConfigResponse = {
  enabled: true,
  unavailable: false,
  publishableKey: "pk_test_publishable",
  accountId: "acct_1",
  // Must be HTTPS on js.xstak.com, or the loader rejects it on purpose (S8).
  sdkUrl: "https://js.xstak.com/sdk/v5.js",
  mode: "test",
  methods: ["card"],
  currency: "PKR",
};

/** The order id and email from the live checkout that hit this defect. */
const ORDER_ID = "cmuklmy45000192zpoxwuommq";
const GUEST_EMAIL = "iqbalbookdepot06@gmail.com";

/**
 * The order view the backend returned for a freshly placed, unpaid order — copied from
 * `GET /payments/xpay/order/<id>/status` in the backend's HTTP log. Nothing here says a
 * payment is in progress; it says the customer has not paid yet.
 */
const freshOrder = (overrides: Partial<XpayStatusResponse> = {}): XpayStatusResponse => ({
  orderId: ORDER_ID,
  orderNumber: "IBD-1001",
  orderStatus: "PENDING",
  paymentStatus: "PENDING",
  piStatus: null,
  paidAt: null,
  failureCode: null,
  failureMessage: null,
  attempts: 0,
  hasLiveAttempt: false,
  canRetry: true,
  attemptsRemaining: 5,
  ...overrides,
});

const statusOk = (data: XpayStatusResponse) => ({ success: true, message: "Success", data });

const renderPanel = () =>
  renderWithProviders(
    <XPayPaymentPanel
      config={CONFIG}
      orderId={ORDER_ID}
      orderNumber="IBD-1001"
      total={1649}
      guestEmail={GUEST_EMAIL}
      csrfToken="csrf-token"
      csrfSignature="csrf-signature"
      onPaid={vi.fn()}
      onSwitchMethod={vi.fn()}
    />,
  );

const elementContainer = () => document.getElementById(XPAY_ELEMENT_CONTAINER_ID);

/** Flush the mount-time status read (a resolved server action) inside `act`. */
const settle = async () => {
  for (let i = 0; i < 3; i += 1) {
    await act(async () => {
      await Promise.resolve();
    });
  }
};

/**
 * Flush a *chain* of resolved actions — `createXpayIntent` → `confirmPayment` →
 * `getXpayStatus` — where each step starts the next (§4.4/§4.5).
 */
const settleDeep = async () => {
  for (let i = 0; i < 8; i += 1) {
    await settle();
  }
};

beforeEach(() => {
  elementCalls.length = 0;
  mockGetOrderPaymentStatus.mockReset();
  mockCreateXpayIntent.mockReset();
  mockGetXpayStatus.mockReset();
  // `window.XPay` already present means `useXPaySdk` starts at `ready` (§4.1) with no
  // script tag to drive — jsdom never fetches external scripts.
  (window as unknown as { XPay: unknown }).XPay = FakeXPay;
});

afterEach(() => {
  vi.useRealTimers();
  delete (window as unknown as { XPay?: unknown }).XPay;
});

describe("XPayPaymentPanel — resolving from the order (§8.3 A5/C1)", () => {
  it("shows the payment form for a freshly placed order — nothing is in flight", async () => {
    mockGetOrderPaymentStatus.mockResolvedValue(statusOk(freshOrder()));

    renderPanel();
    await settle();
    act(() => reportElementReady());

    // The card form is mounted and visible, and Pay Now is live once the element reports
    // that the form can be submitted (§4.3).
    expect(elementContainer()).not.toBeNull();
    expect(screen.getByTestId("xpay-iframe")).toBeInTheDocument();
    // Not inside the `hidden` wrapper the result views use: in the bug, that wrapper is
    // what hid the form behind "confirming".
    expect(elementContainer()?.closest(".hidden")).toBeNull();
    expect(screen.getByRole("button", { name: /pay now/i })).toBeEnabled();

    // …and none of the "we are still working on it" views is what the customer sees.
    expect(screen.queryByText(/^Confirming your payment/)).not.toBeInTheDocument();
    expect(screen.queryByText(/still confirming your payment/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/haven't had confirmation from your bank/i)).not.toBeInTheDocument();

    // One question, asked once: the panel is watching nothing.
    expect(mockGetOrderPaymentStatus).toHaveBeenCalledTimes(1);
  });

  it("does not start a poll loop when there is nothing to watch", async () => {
    mockGetOrderPaymentStatus.mockResolvedValue(statusOk(freshOrder()));

    vi.useFakeTimers();
    renderPanel();
    await settle();
    act(() => reportElementReady());

    expect(mockGetOrderPaymentStatus).toHaveBeenCalledTimes(1);

    // Two minutes of wall clock. A poll loop would have burned its whole 24-attempt
    // budget (§4.5) and parked the panel on `pending` long before this returned — which
    // is the dead end the customer was actually left in.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(120_000);
    });

    expect(mockGetOrderPaymentStatus).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/still confirming your payment/i)).not.toBeInTheDocument();
    expect(elementContainer()).not.toBeNull();
    expect(elementContainer()?.closest(".hidden")).toBeNull();
  });

  it("keeps watching when an attempt may still settle (§8.4, second row)", async () => {
    mockGetOrderPaymentStatus.mockResolvedValue(
      statusOk(freshOrder({ piStatus: "requires_action", attempts: 1, hasLiveAttempt: true })),
    );

    renderPanel();
    await settle();

    // The customer is told what is actually happening, and is *not* offered a second
    // payment while the first one may still land — this is the case the view exists for.
    expect(screen.getByText(/^Confirming your payment/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /pay now/i })).not.toBeInTheDocument();
    // …and it is not the terminal-sounding copy either: an attempt in flight is not the
    // same as "still nothing from your bank".
    expect(screen.queryByText(/still confirming your payment/i)).not.toBeInTheDocument();

    // The mount read plus the first poll: the loop is running (§4.5).
    expect(mockGetOrderPaymentStatus.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('treats an unreadable order as unknown, never as "nothing in flight" (§8.3)', async () => {
    // The read itself fails (403/404/5xx/network), so we cannot see whether an attempt
    // is settling. §8.3's rule is that unknown is never a failure — and, just as
    // important, never an invitation to start a second payment.
    mockGetOrderPaymentStatus.mockResolvedValue({ success: false, message: "Network error" });

    renderPanel();
    await settle();

    expect(screen.getByText(/^Confirming your payment/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /pay now/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/still confirming your payment/i)).not.toBeInTheDocument();
  });

  it('"Check again" resolves the panel instead of re-polling the same answer (§8.4)', async () => {
    // A live attempt gets the panel to the `pending` view the real customer was stuck
    // on…
    mockGetOrderPaymentStatus.mockResolvedValue(
      statusOk(freshOrder({ piStatus: "requires_action", attempts: 1, hasLiveAttempt: true })),
    );

    vi.useFakeTimers();
    renderPanel();
    await settle();

    // …by spending the whole poll budget: 24 attempts, 2.5 s apart (§4.5).
    await act(async () => {
      await vi.advanceTimersByTimeAsync(24 * 2_500 + 1_000);
    });
    expect(screen.getByText(/still confirming your payment/i)).toBeInTheDocument();

    // By now nothing is in flight and the order is retryable again — exactly what the
    // click asks about, and the answer is allowed to change the panel.
    mockGetOrderPaymentStatus.mockResolvedValue(statusOk(freshOrder()));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /check again/i }));
    });
    await settle();

    // `refresh: true`: this is the customer explicitly asking now, so the backend
    // retrieves the live resource from XPay before deciding (§5.2).
    expect(mockGetOrderPaymentStatus).toHaveBeenLastCalledWith(
      expect.objectContaining({ refresh: true }),
    );

    // The form is back — the only state that has Pay Now, and therefore the only state
    // in which the retry §8.4 promises is actually possible.
    expect(screen.queryByText(/still confirming your payment/i)).not.toBeInTheDocument();
    expect(elementContainer()?.closest(".hidden")).toBeNull();
    expect(screen.getByRole("button", { name: /pay now/i })).toBeInTheDocument();
  });

  /**
   * The **failed** half of the same rule (§6.15 / backend §9.1).
   *
   * A failed attempt is not a failed order: the backend leaves the order `PENDING` so
   * the customer can retry, and only the **payment** row moves to `FAILED`. The order's
   * own `paymentStatus` therefore *cannot* express this outcome — the attempt's
   * `failureCode`, beside `hasLiveAttempt: false`, is the whole description of it.
   */
  it("reports a failed attempt as failed, even though the order stays PENDING (§6.15)", async () => {
    mockGetOrderPaymentStatus.mockResolvedValue(
      statusOk(
        freshOrder({
          // Exactly what the live JazzCash failure left behind: the PI string still
          // reads "live" (§6.15), the verdict is on the attempt, the order is payable.
          piStatus: "requires_payment_method",
          attempts: 1,
          hasLiveAttempt: false,
          canRetry: true,
          attemptsRemaining: 4,
          failureCode: "JAZZCASH_DETAILS_MISMATCH",
        }),
      ),
    );

    renderPanel();
    await settle();

    // The customer is told what the backend recorded, in our own wording…
    expect(screen.getByText(/Payment not completed/)).toBeInTheDocument();
    expect(screen.getByText(/couldn't match your wallet details/)).toBeInTheDocument();
    // …and the way forward is offered, because this is a failed *attempt*, not a spent
    // order (§8.4).
    expect(screen.getByRole("button", { name: /try payment again/i })).toBeInTheDocument();

    // None of the "we are still working on it" views — the dead end was `pending`, whose
    // copy tells the customer not to retry a payment that definitively did not happen.
    expect(screen.queryByText(/^Confirming your payment/)).not.toBeInTheDocument();
    expect(screen.queryByText(/still confirming your payment/i)).not.toBeInTheDocument();
    // One question, asked once: the recorded verdict settled the panel (§5.2b).
    expect(mockGetOrderPaymentStatus).toHaveBeenCalledTimes(1);
  });

  /**
   * The reported defect itself, on the path a paying customer actually takes: the
   * submission resolves `error: false` — *submitted*, not paid (§4.4) — so the outcome
   * arrives on the poll, keyed by the PaymentIntent id the panel still holds.
   */
  it('settles on the failure view mid-poll, never parking on "still confirming" (§4.5)', async () => {
    const intent: XpayIntentResponse = {
      paymentIntentId: "pi_1",
      clientSecret: "pi_1_secret",
      encryptionKey: "ek_1",
      piStatus: "requires_payment_method",
      paymentMethod: "card",
      amount: 1649,
      currency: "PKR",
      attempt: 1,
    };
    // Nothing is in flight when the panel opens; the attempt is the one we are about to
    // submit, and it comes back declined.
    mockGetOrderPaymentStatus.mockResolvedValue(statusOk(freshOrder()));
    mockCreateXpayIntent.mockResolvedValue({ success: true, message: "Success", data: intent });
    mockGetXpayStatus.mockResolvedValue(
      statusOk(
        freshOrder({
          piStatus: "requires_payment_method",
          attempts: 1,
          hasLiveAttempt: false,
          canRetry: true,
          attemptsRemaining: 4,
          failureCode: "DECLINED",
        }),
      ),
    );

    vi.useFakeTimers();
    renderPanel();
    await settle();
    act(() => reportElementReady());

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /pay now/i }));
    });
    await settleDeep();

    // The poll asked by intent id — the id is in memory only, never persisted (§7.6).
    expect(mockGetXpayStatus).toHaveBeenCalledWith(
      expect.objectContaining({ paymentIntentId: "pi_1" }),
    );

    // It settled on the decline: the curated copy, and the retry §8.4 promises.
    expect(screen.getByText(/Your payment was declined/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try payment again/i })).toBeInTheDocument();
    expect(screen.queryByText(/^Confirming your payment/)).not.toBeInTheDocument();
    expect(screen.queryByText(/still confirming your payment/i)).not.toBeInTheDocument();

    // Two minutes of wall clock: a *finished* loop, not one between polls. Before this,
    // it spent its full 24-attempt budget and parked the customer on `pending`, which
    // tells them not to pay again for a payment their bank never honoured.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(120_000);
    });
    expect(mockGetXpayStatus).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/still confirming your payment/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Your payment was declined/)).toBeInTheDocument();
  });
});

/**
 * **Retry is a review, not a resend** (§8.4).
 *
 * The staging run that confirmed the §6.18 fix (M7's `05/39` decline, M10's JazzCash
 * failure) surfaced the next thing immediately: **Try payment again** submitted by itself,
 * and what it submitted was the details already in the element's iframe — the same card,
 * the same decline, with no chance to correct anything. The element is never unmounted
 * (§4.2), which is what makes the details survive; nothing about that says they should be
 * sent again without the customer's say-so.
 *
 * These two cases pin the whole sequence: nothing on the retry click, then a real payment
 * on the same order when — and only when — Pay Now is pressed.
 */
describe('XPayPaymentPanel — "Try payment again" reopens the form (§8.4)', () => {
  /** Exactly what the declined attempt left behind: verdict on the attempt, order payable. */
  const declined = () =>
    statusOk(
      freshOrder({
        piStatus: "requires_payment_method",
        attempts: 1,
        hasLiveAttempt: false,
        canRetry: true,
        attemptsRemaining: 4,
        failureCode: "DECLINED",
      }),
    );

  it("sends nothing on the retry click — the form comes back with the details still in it", async () => {
    mockGetOrderPaymentStatus.mockResolvedValue(declined());

    renderPanel();
    await settle();
    act(() => reportElementReady());

    // The failure view, as the staging run saw it.
    expect(screen.getByText(/Your payment was declined/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /try payment again/i }));

    // The form is back — and it is the *same* element instance, never re-mounted, so the
    // card the customer needs to correct is still in front of them (§4.2).
    expect(elementCalls).toHaveLength(1);
    expect(elementContainer()?.closest(".hidden")).toBeNull();
    expect(screen.getByRole("button", { name: /pay now/i })).toBeInTheDocument();
    // …and the form says why it is back, rather than silently replacing the failure view.
    expect(screen.getByText(/Your last attempt didn't go through/)).toBeInTheDocument();
    expect(screen.queryByText(/Your payment was declined/)).not.toBeInTheDocument();

    // Nothing was sent: no intent, no `confirmPayment`, no poll. Before the fix this click
    // went straight to `createXpayIntent` and re-submitted the stored card.
    expect(mockCreateXpayIntent).not.toHaveBeenCalled();
    expect(mockGetXpayStatus).not.toHaveBeenCalled();
  });

  it("then pays the same order when — and only when — Pay Now is pressed", async () => {
    const intent: XpayIntentResponse = {
      paymentIntentId: "pi_1",
      clientSecret: "pi_1_secret",
      encryptionKey: "ek_1",
      piStatus: "requires_payment_method",
      paymentMethod: "card",
      amount: 1649,
      currency: "PKR",
      attempt: 2,
    };
    mockGetOrderPaymentStatus.mockResolvedValue(declined());
    mockCreateXpayIntent.mockResolvedValue({ success: true, message: "Success", data: intent });
    mockGetXpayStatus.mockResolvedValue(
      statusOk(
        freshOrder({
          orderStatus: "COMPLETED",
          paymentStatus: "PAID",
          piStatus: "succeeded",
          paidAt: "2026-09-30T10:00:00.000Z",
          attempts: 2,
          hasLiveAttempt: false,
          failureCode: null,
        }),
      ),
    );

    renderPanel();
    await settle();
    act(() => reportElementReady());

    fireEvent.click(screen.getByRole("button", { name: /try payment again/i }));
    expect(mockCreateXpayIntent).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /pay now/i }));
    });
    await settleDeep();

    // A new intent for the **same** order — a retry never creates a second order (§2.3) …
    expect(mockCreateXpayIntent).toHaveBeenCalledTimes(1);
    expect(mockCreateXpayIntent).toHaveBeenCalledWith(
      expect.objectContaining({ orderId: ORDER_ID, paymentMethod: "card" }),
    );
    // … submitted through the element instance that was already mounted, so nothing the
    // customer typed had to be entered twice …
    expect(elementCalls).toHaveLength(1);
    // … and settled by the order's own status, the only authority on the outcome (§4.5).
    expect(mockGetXpayStatus).toHaveBeenCalledWith(
      expect.objectContaining({ paymentIntentId: "pi_1" }),
    );
  });

  /**
   * **The form comes back *payable*** (§6.20) — the defect the same sitting reported one click
   * after §6.19 landed, and the reason this case starts on the form instead of on a verdict.
   *
   * `startAttempt` used to clear readiness on the way into `preparing` — *"the new
   * element/attempt must report readiness again before Pay Now re-enables"* — but an attempt
   * never re-mounts the element (§4.2, §6.19), so nothing would ever report it back: the flag
   * stayed `false` for the life of the panel, and **Pay Now** returned greyed out in front of
   * the very details the customer had come back to correct.
   *
   * That is also why the two cases above could not see it. They reach the failure view from a
   * **recorded** verdict (`getOrderPaymentStatus` answering with `failureCode`), so Pay Now was
   * never pressed and the reset never ran — the live run pressed it, because that is how a
   * customer pays. A bug can hide in the difference between how a test arrives somewhere and
   * how a customer does.
   */
  it("hands the form back with Pay Now usable — an attempt never disables the element", async () => {
    const firstIntent: XpayIntentResponse = {
      paymentIntentId: "pi_1",
      clientSecret: "pi_1_secret",
      encryptionKey: "ek_1",
      piStatus: "requires_payment_method",
      paymentMethod: "card",
      amount: 1649,
      currency: "PKR",
      attempt: 1,
    };
    const secondIntent: XpayIntentResponse = {
      ...firstIntent,
      paymentIntentId: "pi_2",
      clientSecret: "pi_2_secret",
      attempt: 2,
    };

    // Open on the form — nothing is in flight — so the failure view is reached the way the
    // customer reaches it: through an attempt *they* started, not through a verdict we found.
    mockGetOrderPaymentStatus.mockResolvedValue(statusOk(freshOrder()));
    mockCreateXpayIntent
      .mockResolvedValueOnce({ success: true, message: "Success", data: firstIntent })
      .mockResolvedValueOnce({ success: true, message: "Success", data: secondIntent });
    mockGetXpayStatus.mockResolvedValue(declined());

    renderPanel();
    await settle();
    act(() => reportElementReady());

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /pay now/i }));
    });
    await settleDeep();

    // Declined, in our own copy, with the retry §8.4 promises.
    expect(screen.getByText(/Your payment was declined/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /try payment again/i }));

    // The form is back, its explanation is attached to it … and Pay Now is **live**. Nothing
    // re-mounts the element and nothing re-reports readiness, so a button we disabled
    // ourselves would stay disabled for good: this assertion is the whole defect.
    expect(elementContainer()?.closest(".hidden")).toBeNull();
    const payNow = screen.getByRole("button", { name: /pay now/i });
    expect(payNow).toBeEnabled();

    await act(async () => {
      fireEvent.click(payNow);
    });
    await settleDeep();

    // …so the click the customer came back to make actually happens: a second intent for the
    // **same** order, submitted through the element instance that was already mounted.
    expect(mockCreateXpayIntent).toHaveBeenCalledTimes(2);
    expect(mockCreateXpayIntent).toHaveBeenLastCalledWith(
      expect.objectContaining({ orderId: ORDER_ID, paymentMethod: "card" }),
    );
    expect(elementCalls).toHaveLength(1);
  });
});
