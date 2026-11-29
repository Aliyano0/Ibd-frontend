/**
 * Curated failure view (spec 041 §8.3b, D2, D4)
 *
 * This view is only ever rendered for a **definitive** failure — the screen a
 * customer sees when we know nothing was charged. Three properties carry the weight,
 * and each is about *honesty* rather than layout:
 *
 *  - **It shows our copy, never the gateway's** (S6). The machine code it receives is
 *    rendered in development only, because a shopper cannot act on `INVALID_SIGNATURE`
 *    and a provider message names internal causes.
 *  - **D2 — a reference is shown whenever the backend supplies one.** That single
 *    line turns "it didn't work" into a support lookup; the backend added
 *    `error.reference` for exactly this, so the view must not drop it.
 *  - **D4 — a live countdown instead of a dead button.** The backend rate-limits
 *    intent creation, so "Try again" can be premature; showing the remaining seconds
 *    stops the customer hammering a disabled control wondering whether it is broken.
 *    Every failure also keeps a way forward: the COD / Bank Transfer switch.
 */

import { describe, it, expect, vi, afterEach } from "vitest";
import { act } from "@testing-library/react";
import { renderWithProviders, screen, fireEvent, userEvent } from "@/tests/utils";
import { XPayFailureView } from "@/app/(protected)/checkout/components/XPayFailureView";
import { XPAY_MESSAGES } from "@/app/(protected)/checkout/utils/xpayMessages";

const renderView = (overrides: Partial<Parameters<typeof XPayFailureView>[0]> = {}) => {
  const onRetry = vi.fn();
  const onChooseAnother = vi.fn();

  renderWithProviders(
    <XPayFailureView
      failureCode="DECLINED"
      message={XPAY_MESSAGES.DECLINED}
      canRetry
      onRetry={onRetry}
      onChooseAnother={onChooseAnother}
      {...overrides}
    />,
  );

  return { onRetry, onChooseAnother };
};

afterEach(() => {
  vi.useRealTimers();
});

describe("XPayFailureView — what the customer is told", () => {
  it("announces itself and shows the curated copy, not the provider text (S6)", () => {
    renderView({
      failureCode: "PROVIDER_RESPONSE_MALFORMED",
      message: XPAY_MESSAGES.GATEWAY_UNAVAILABLE,
    });

    const alert = screen.getByRole("alert");
    expect(alert).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText(XPAY_MESSAGES.GATEWAY_UNAVAILABLE)).toBeInTheDocument();
    // The gateway's own wording is never rendered — the view only knows our message.
    expect(alert.textContent).not.toContain("malformed");
  });

  it("shows the backend reference when it is supplied, and nothing when it is not (D2)", () => {
    const { unmount } = renderWithProviders(
      <XPayFailureView
        failureCode="DECLINED"
        message={XPAY_MESSAGES.DECLINED}
        reference="req_9f2c41"
        canRetry
        onRetry={vi.fn()}
        onChooseAnother={vi.fn()}
      />,
    );
    expect(screen.getByText(/Reference:/)).toBeInTheDocument();
    expect(screen.getByText("req_9f2c41")).toBeInTheDocument();
    expect(screen.getByText(/quote this to support/i)).toBeInTheDocument();

    unmount();

    renderView();
    expect(screen.queryByText(/Reference:/)).not.toBeInTheDocument();
  });

  it("reassures about the saved order when an order number is known", () => {
    renderView({ orderNumber: "IBD-1001" });
    expect(screen.getByText(/IBD-1001/)).toBeInTheDocument();
    expect(screen.getByText(/is still saved/i)).toBeInTheDocument();
  });

  it("keeps the machine code out of the customer-facing message", () => {
    renderView({ failureCode: "SOME_INTERNAL_CODE" });
    // Rendered for triage in a non-production build, but as a separate, muted line.
    expect(screen.getByText("SOME_INTERNAL_CODE")).toBeInTheDocument();
    expect(screen.queryByText(XPAY_MESSAGES.DECLINED)).toBeInTheDocument();
  });
});
describe("XPayFailureView — the retry budget (D4)", () => {
  it("counts the retry delay down instead of showing a dead button", () => {
    vi.useFakeTimers();
    renderView({ retryAfter: 3 });

    const button = screen.getByRole("button", { name: /try again in 3s/i });
    expect(button).toBeDisabled();
    expect(screen.getByText(/please wait a moment/i)).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole("button", { name: /try again in 2s/i })).toBeDisabled();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    const settled = screen.getByRole("button", { name: /try payment again/i });
    expect(settled).toBeEnabled();
    expect(screen.getByText(/payment not completed/i)).toBeInTheDocument();
  });

  it("never counts below zero", () => {
    vi.useFakeTimers();
    renderView({ retryAfter: 2 });

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(screen.getByRole("button", { name: /^try payment again$/i })).toBeEnabled();
  });

  it("offers an immediately usable retry when the backend sets no delay", () => {
    const { onRetry } = renderView();

    const button = screen.getByRole("button", { name: /try payment again/i });
    expect(button).toBeEnabled();

    fireEvent.click(button);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("hides the retry entirely when another attempt cannot succeed", () => {
    renderView({ canRetry: false });

    expect(screen.queryByRole("button", { name: /try payment again/i })).not.toBeInTheDocument();
    // …but the way forward is always there.
    expect(
      screen.getByRole("button", { name: /cash on delivery or bank transfer/i }),
    ).toBeInTheDocument();
  });

  it("switches the customer to COD / Bank Transfer on one tap", async () => {
    const user = userEvent.setup();
    const { onChooseAnother } = renderView({ canRetry: false });

    await user.click(screen.getByRole("button", { name: /cash on delivery or bank transfer/i }));

    expect(onChooseAnother).toHaveBeenCalledTimes(1);
  });
});
