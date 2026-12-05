/**
 * Spec 061 §7: with the guest/login fork on, a saved checkout link whose restore got no answer says so on the fork,
 * not only after a choice has been made.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders, userEvent } from "@/tests/utils";
import CheckoutClient from "@/app/(protected)/checkout/CheckoutClient";

const draft = vi.hoisted(() => ({ status: "failed" }));

vi.mock("@/lib/features", async (original) => {
  const actual = await original<typeof import("@/lib/features")>();
  return { ...actual, features: { ...actual.features, checkoutGate: true } };
});
vi.mock("@/app/(protected)/checkout/hooks/useDraftOrder", () => ({
  useDraftOrder: () => ({
    resumeStatus: draft.status,
    resumeMessage: null,
    resumePatch: null,
    resumeNotices: [],
    dismissNotices: vi.fn(),
  }),
}));
vi.mock("@/app/actions/orders", () => ({ placeOrder: vi.fn() }));
vi.mock("@/app/actions/payment", () => ({
  getXpayConfig: vi.fn(async () => ({ success: false })),
  getPaymentAccounts: vi.fn(),
  uploadPaymentReceipt: vi.fn(),
}));
vi.mock("@/app/actions/csrf", () => ({
  getCSRFTokenPair: vi.fn(async () => ({ token: "t", signature: "s" })),
}));
vi.mock("@/app/actions/quote", () => ({ quoteBasket: vi.fn(async () => ({ success: false })) }));
vi.mock("@/app/actions/shipping", () => ({
  getShippingMethods: vi.fn(async () => ({ success: false })),
}));
vi.mock("@/lib/api-client", () => ({
  apiClient: vi.fn(),
  ApiClientError: class ApiClientError extends Error {},
}));

beforeEach(() => {
  draft.status = "failed";
});

const title = "We could not restore your checkout";

describe("the guest/login fork and a restore with no answer", () => {
  it("says so above the choice, with a retry", async () => {
    renderWithProviders(<CheckoutClient />);

    expect(await screen.findByText(title)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.getByText("Have an Account?")).toBeInTheDocument();
  });

  it("keeps saying so after the shopper chooses guest", async () => {
    renderWithProviders(<CheckoutClient />);

    await userEvent.click(await screen.findByRole("button", { name: "Continue as Guest" }));

    expect(screen.queryByText("Have an Account?")).not.toBeInTheDocument();
    expect(screen.getByText(title)).toBeInTheDocument();
  });

  it("says nothing of the kind otherwise", async () => {
    draft.status = "idle";
    renderWithProviders(<CheckoutClient />);

    expect(await screen.findByText("Have an Account?")).toBeInTheDocument();
    expect(screen.queryByText(title)).not.toBeInTheDocument();
  });
});
