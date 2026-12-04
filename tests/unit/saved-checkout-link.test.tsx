/**
 * Spec 055: signing in from the checkout gate must come back to the checkout (to the saved one, when the shopper
 * came from its link), and "Email me my link" must be reachable from an empty cart while the gate is on.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useSession } from "next-auth/react";
import { CheckoutGate } from "@/app/(protected)/checkout/components/CheckoutGate";
import CartPage from "@/app/(protected)/cart/page";
import { safeCallbackPath } from "@/lib/safeRedirect";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => "/checkout",
  useSearchParams: () => new URLSearchParams(),
}));

const mockSendLink = vi.fn();
vi.mock("@/app/actions/draftOrders", () => ({
  sendDraftLink: (...args: unknown[]) => mockSendLink(...args),
}));

vi.mock("@/store/useCartStore", () => ({
  useCartStore: () => ({ items: [], kits: [], isHydrated: true }),
}));
vi.mock("@/hooks/usePricedCartSubtotal", () => ({ usePricedCartSubtotal: () => 0 }));

const flags = vi.hoisted(() => ({ checkoutGate: true }));
vi.mock("@/lib/features", () => ({ features: flags }));

const signedAs = (status: "authenticated" | "unauthenticated" | "loading") =>
  vi.mocked(useSession).mockReturnValue({
    data: status === "authenticated" ? { user: { id: "u1" } } : null,
    status,
  } as never);

beforeEach(() => {
  push.mockReset();
  mockSendLink.mockReset();
  flags.checkoutGate = true;
  signedAs("unauthenticated");
});

describe("signing in from the checkout gate", () => {
  it.each(["/checkout", "/checkout?resume=abc-123_x"])("comes back to %s", async (returnTo) => {
    render(<CheckoutGate returnTo={returnTo} onGuestSelected={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /login to checkout/i }));

    const address = new URL(push.mock.calls[0]![0] as string, "http://shop.test");
    expect(address.pathname).toBe("/login");
    // what the login page will actually follow
    expect(safeCallbackPath(address.searchParams.get("callbackUrl"))).toBe(returnTo);
  });
});

describe("asking for the saved checkout from an empty cart", () => {
  it("sends the typed address and shows the answer", async () => {
    mockSendLink.mockResolvedValue({ success: true, message: "Check your email." });
    render(<CartPage />);

    await userEvent.type(screen.getByLabelText("Email for your saved checkout"), " a@b.test ");
    await userEvent.click(screen.getByRole("button", { name: /email me my link/i }));

    expect(mockSendLink).toHaveBeenCalledWith("a@b.test");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Check your email."));
  });

  it.each([
    ["the gate is off", false, "unauthenticated"],
    ["the shopper is signed in", true, "authenticated"],
    ["the session is still loading", true, "loading"],
  ] as const)("is not offered when %s", (_why, gate, status) => {
    flags.checkoutGate = gate;
    signedAs(status);
    render(<CartPage />);

    expect(screen.getByText("Your cart is empty")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /email me my link/i })).not.toBeInTheDocument();
  });
});
