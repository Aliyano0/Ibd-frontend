/** Human-readable order status labels (admin orders list, dashboard). */
export const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  PAYMENT_REJECTED: "Payment Rejected",
};

/**
 * Status → badge classes.
 *
 * Every foreground/background pair must clear WCAG AA — 4.5:1, since the badges
 * are 12px bold (normal text, spec 039 · TC-088). `red-600` on `red-50` only
 * reaches 4.36:1, so red badges and red panels use `red-700` (5.88:1).
 */
export const STATUS_BADGE: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  CONFIRMED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PROCESSING: "bg-indigo-50 text-indigo-700 border-indigo-200",
  SHIPPED: "bg-blue-50 text-blue-700 border-blue-200",
  DELIVERED: "bg-green-50 text-green-700 border-green-200",
  CANCELLED: "bg-red-50 text-red-700 border-red-200",
  REFUNDED: "bg-orange-50 text-orange-700 border-orange-200",
  PAYMENT_REJECTED: "bg-red-50 text-red-700 border-red-200",
};

/** Grey, for a status this list does not know. */
export const UNKNOWN_STATUS_BADGE = "bg-gray-50 text-gray-700 border-gray-200";

/**
 * The status badge a customer sees on an order (spec 039 F6, spec 058 F5): the plain status, except that a bank
 * transfer still waiting to be checked reads "Payment Verification Pending" in orange. Colours and words for the
 * plain statuses are the admin's, so a status looks the same on both sides.
 */
export function customerStatusBadge(order: { status: string; paymentMethod?: string | null }): {
  label: string;
  cls: string;
} {
  if (order.status === "PENDING" && order.paymentMethod === "BANK_TRANSFER") {
    return {
      label: "Payment Verification Pending",
      cls: "bg-orange-50 text-orange-700 border-orange-200",
    };
  }
  return {
    label: STATUS_LABELS[order.status] ?? order.status,
    cls: STATUS_BADGE[order.status] ?? UNKNOWN_STATUS_BADGE,
  };
}
