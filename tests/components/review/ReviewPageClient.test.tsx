/**
 * Spec 053 §3 — token-page states. Customer copy never mentions moderation/approval.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const actions = vi.hoisted(() => ({
  lookupReviewInvite: vi.fn(),
  submitInviteReview: vi.fn(),
}));
vi.mock("@/app/actions/reviews", () => actions);

import ReviewPageClient from "@/app/review/[token]/ReviewPageClient";

const lookup = {
  firstName: "Sara",
  suggestedDisplayName: "Sara K.",
  expiresAt: "2026-12-09T00:00:00.000Z",
  products: [
    { id: "p1", name: "Good Book", image: null, option: null, reviewed: false },
    { id: "p2", name: "Done Book", image: null, option: null, reviewed: true },
  ],
};

describe("ReviewPageClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.lookupReviewInvite.mockResolvedValue({ success: true, data: lookup });
    actions.submitInviteReview.mockResolvedValue({ success: true, data: {} });
  });

  it("shows the order's active products, reviewed ones as sent, and never mentions approval", async () => {
    render(<ReviewPageClient token="secret-token" />);
    expect(await screen.findByText("Good Book")).toBeDefined();
    expect(screen.getByText("Done Book")).toBeDefined();
    expect(screen.getByText(/Review submitted for this item/)).toBeDefined();
    const html = document.body.innerHTML;
    expect(html).not.toContain("secret-token");
    expect(html.toLowerCase()).not.toContain("approval");
  });

  it("shows a kind invalid-link message with a way back", async () => {
    actions.lookupReviewInvite.mockResolvedValue({
      success: false,
      message: "nope",
      data: undefined,
    });
    render(<ReviewPageClient token="bad" />);
    expect(await screen.findByText(/review link is no longer valid/i)).toBeDefined();
    expect(screen.getByRole("link", { name: /back to the shop/i })).toBeDefined();
  });

  it("submits one review with keyboard-friendly stars and does not mention approval", async () => {
    render(<ReviewPageClient token="secret-token" />);
    await screen.findByText("Good Book");

    const star = screen.getAllByRole("radio", { name: "4 out of 5 stars" })[0]!;
    await userEvent.click(star);
    await userEvent.click(screen.getByRole("button", { name: /submit review/i }));

    await waitFor(() => expect(actions.submitInviteReview).toHaveBeenCalled());
    expect(actions.submitInviteReview).toHaveBeenCalledWith(
      expect.objectContaining({
        token: "secret-token",
        productId: "p1",
        rating: 4,
        displayName: "Sara K.",
      }),
    );
    expect((await screen.findAllByText(/Review submitted for this item/)).length).toBeGreaterThan(
      0,
    );
    expect(document.body.innerHTML.toLowerCase()).not.toContain("approval");
  });

  it("chooses no star for the customer, and asks for one before sending (spec 074 §6)", async () => {
    render(<ReviewPageClient token="t" />);
    await screen.findByText("Good Book");
    for (const star of screen.getAllByRole("radio")) expect(star).not.toBeChecked();

    await userEvent.click(screen.getByRole("button", { name: /submit review/i }));
    expect(screen.getByRole("alert")).toHaveTextContent("Please choose a star rating.");
    expect(document.activeElement).toBe(screen.getAllByRole("radio")[0]);
    expect(actions.submitInviteReview).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("radio", { name: "2 out of 5 stars" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("explains a comment that is too short instead of sending it", async () => {
    render(<ReviewPageClient token="t" />);
    await screen.findByText("Good Book");
    await userEvent.click(screen.getByRole("radio", { name: "5 out of 5 stars" }));
    await userEvent.type(screen.getByLabelText(/comment/i), "Good");
    await userEvent.click(screen.getByRole("button", { name: /submit review/i }));
    expect(screen.getByRole("alert")).toHaveTextContent("at least 10 characters");
    expect(actions.submitInviteReview).not.toHaveBeenCalled();
  });

  it("speaks of a purchase for a quick link, and works without a name", async () => {
    actions.lookupReviewInvite.mockResolvedValue({
      success: true,
      data: { ...lookup, kind: "QUICK", firstName: "" },
    });
    render(<ReviewPageClient token="t" />);
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent(
      /^How was your purchase\?$/,
    );
  });
});
