/** Spec 072 §4.9: the dashboard lists only work the signed-in person can open */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import NeedsAttention from "@/components/admin/NeedsAttention";
import type { DashboardOverview } from "@/types/api";

const attention = {
  receiptsToVerify: 2,
  newOrders: 1,
  giftWrapsToDo: 1,
  reviewsPending: 3,
  outOfStock: 1,
  lowStock: 1,
} as DashboardOverview["attention"];
const links = () => screen.getAllByRole("link").map((a) => a.getAttribute("href"));

describe("needs your attention", () => {
  it("shows an admin everything", () => {
    render(<NeedsAttention attention={attention} role="ADMIN" />);
    expect(links()).toContain("/admin/reviews");
    expect(links()).toHaveLength(6);
  });

  it("leaves out the reviews for a moderator, who cannot open that page", () => {
    render(<NeedsAttention attention={attention} role="MODERATOR" />);
    expect(links()).not.toContain("/admin/reviews");
    expect(links()).toContain("/admin/orders?giftWrap=pending");
    expect(links()).toHaveLength(5);
  });

  it("says so when the reviews were the only thing waiting", () => {
    const only = { ...attention, receiptsToVerify: 0, newOrders: 0, giftWrapsToDo: 0 };
    render(<NeedsAttention attention={{ ...only, outOfStock: 0, lowStock: 0 }} role="MODERATOR" />);
    expect(screen.getByText(/Nothing needs your attention/)).toBeInTheDocument();
  });
});
