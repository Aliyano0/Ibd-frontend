/**
 * Payment method selection tests (spec 041 §2.2, §8.2, §9)
 *
 * Covers the third ("Pay Online") option that the embedded gateway adds, the
 * breaker-open degradation, and — just as important — that COD and Bank Transfer
 * behave exactly as they did before the gateway existed (§10.1 regression row).
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { renderWithProviders, userEvent } from "@/tests/utils";
import { PaymentStep } from "@/app/(protected)/checkout/components/PaymentStep";
import { XPAY_MESSAGES } from "@/app/(protected)/checkout/utils/xpayMessages";
import type { PaymentFormData, ReceiptState } from "@/app/(protected)/checkout/types";

// The account list and the receipt drop zone are other features' surfaces; this test
// is about which option is offered and how it degrades.
const mockGetPaymentAccounts = vi.fn();

vi.mock("@/app/actions/payment", () => ({
  getPaymentAccounts: (...args: unknown[]) => mockGetPaymentAccounts(...args),
  uploadPaymentReceipt: vi.fn(),
}));

vi.mock("@/app/(protected)/checkout/components/ReceiptUpload", () => ({
  ReceiptUpload: ({ receiptToken }: { receiptToken: string | null }) => (
    <div data-testid="receipt-upload">receipt:{receiptToken ?? "none"}</div>
  ),
}));

const baseData = (overrides: Partial<PaymentFormData> = {}): PaymentFormData => ({
  method: "cod",
  account: null,
  ...overrides,
});

const uploadReceipt = (): ReceiptState => ({
  token: "receipt-token",
  fileType: "image/png",
  fileName: "",
  uploadedAt: new Date().toISOString(),
});

const renderStep = (
  props: Partial<Parameters<typeof PaymentStep>[0]> = {},
  receipt: ReceiptState | null = null,
) =>
  renderWithProviders(
    <PaymentStep
      data={baseData()}
      receipt={receipt}
      total={1649}
      onChange={vi.fn()}
      onAccountChange={vi.fn()}
      onReceiptUpload={vi.fn()}
      onReceiptRemove={vi.fn()}
      onBack={vi.fn()}
      onNext={vi.fn()}
      {...props}
    />,
  );

beforeEach(() => {
  mockGetPaymentAccounts.mockReset();
  mockGetPaymentAccounts.mockResolvedValue({
    success: true,
    data: {
      bank: { name: "Meezan Bank", title: "IBD", accountNumber: "PK36MEZN0001", branch: "Karachi" },
      wallets: { easypaisa: "03001234567", jazzcash: "03007654321", nayapay: "03009999999" },
    },
  });
});

describe("PaymentStep — online payment option", () => {
  it("offers all three methods when the gateway config allows it", () => {
    renderStep({ showXpay: true });

    expect(screen.getByText("Cash on Delivery")).toBeInTheDocument();
    expect(screen.getByText("Bank Transfer (Bank / Mobile Wallet)")).toBeInTheDocument();
    expect(screen.getByText("Pay Online (Card / Wallet)")).toBeInTheDocument();
    expect(screen.getByText("Recommended")).toBeInTheDocument();
  });

  it("hides the online option entirely when the config call did not confirm it (§8.2)", () => {
    renderStep({ showXpay: false });

    expect(screen.queryByText("Pay Online (Card / Wallet)")).not.toBeInTheDocument();
    // COD and Bank Transfer must never depend on the gateway endpoint being up
    expect(screen.getByText("Cash on Delivery")).toBeInTheDocument();
    expect(screen.getByText("Bank Transfer (Bank / Mobile Wallet)")).toBeInTheDocument();
  });

  it("keeps the option visible but disabled while the breaker is open, with the reason", async () => {
    const onChange = vi.fn();
    renderStep({ showXpay: true, gatewayUnavailable: true, onChange });

    const radio = screen.getByRole("radio", { name: /Pay Online/i });
    expect(radio).toHaveAttribute("aria-disabled", "true");
    // The reason is linked, not merely adjacent (§9): focus announces why
    const reason = screen.getByRole("alert");
    expect(reason).toHaveTextContent(XPAY_MESSAGES.GATEWAY_UNAVAILABLE);
    expect(radio).toHaveAttribute("aria-describedby", reason.id);
    expect(screen.getByText("Temporarily unavailable")).toBeInTheDocument();

    // Clicking the dead option must not select it
    await userEvent.click(screen.getByText("Pay Online (Card / Wallet)"));
    expect(onChange).not.toHaveBeenCalledWith("xpay");
  });

  it("selects the online method from the keyboard, not only the mouse (§9)", async () => {
    const onChange = vi.fn();
    renderStep({ showXpay: true, onChange });

    const radio = screen.getByRole("radio", { name: /Pay Online/i });
    radio.focus();
    expect(radio).toHaveFocus();

    await userEvent.keyboard("[Space]");
    expect(onChange).toHaveBeenCalledWith("xpay");
  });

  it("selecting it hides the account/receipt UI and explains the next step", () => {
    renderStep({ data: baseData({ method: "xpay" }), showXpay: true }, uploadReceipt());

    expect(screen.queryByText("Select Account")).not.toBeInTheDocument();
    expect(screen.queryByTestId("receipt-upload")).not.toBeInTheDocument();
    expect(screen.getByText(/Nothing is charged until you confirm/i)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Pay Online/i })).toBeChecked();
  });

  it("lets the customer continue without any local validation (the element owns it)", () => {
    renderStep({ data: baseData({ method: "xpay" }), showXpay: true });

    expect(screen.getByRole("button", { name: /Review Order/i })).toBeEnabled();
  });
});

describe("PaymentStep — COD and Bank Transfer regression", () => {
  it("COD still shows its delivery notice and needs nothing else", () => {
    renderStep();

    expect(screen.getByText("Payment on Delivery")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Review Order/i })).toBeEnabled();
  });

  it("Bank Transfer still gates on an account AND an uploaded receipt", async () => {
    // No account chosen yet: the receipt area is not even offered
    const { unmount } = renderStep({ data: baseData({ method: "bank_transfer" }) });

    expect(screen.getByText("Select Account")).toBeInTheDocument();
    expect(screen.getByText("Select an account first")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Review Order/i })).toBeDisabled();
    // Accounts are fetched lazily, only once the method is selected
    await waitFor(() => expect(mockGetPaymentAccounts).toHaveBeenCalled());
    unmount();

    // Account chosen, receipt missing: still gated
    const withAccount = renderStep({
      data: baseData({ method: "bank_transfer", account: "bank" }),
    });
    await waitFor(() => expect(screen.getByTestId("receipt-upload")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: /Review Order/i })).toBeDisabled();
    withAccount.unmount();

    // Both present: the customer may continue, exactly as before XPay existed
    renderStep({ data: baseData({ method: "bank_transfer", account: "bank" }) }, uploadReceipt());
    expect(screen.getByRole("button", { name: /Review Order/i })).toBeEnabled();
  });
});
