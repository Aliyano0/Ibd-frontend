import type { Metadata } from "next";
import AccountShell from "../_tabs/AccountShell";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

export const metadata: Metadata = {
  title: "My Orders — IBD Stationery",
  description: "Track your orders, payment verification status, and receipts.",
};

/**
 * Spec 039 — Feature 6: the customer's orders live at their own route.
 * This URL is also what the backend's pending / approved / payment-rejected
 * emails link registered customers to (spec 023), so it must stay stable.
 */
export default function UserOrdersPage() {
  return <AccountShell />;
}
