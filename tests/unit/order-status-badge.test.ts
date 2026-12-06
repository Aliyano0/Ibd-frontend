/**
 * Spec 058 F5: the badge a customer sees on an order now comes from the shared status lists. It must read and
 * look exactly as it did when the account page kept its own copy of them.
 */
import { describe, it, expect } from "vitest";
import { customerStatusBadge, STATUS_BADGE, STATUS_LABELS } from "@/lib/orderStatus";

/** The account page's own lists and rule as they were before the move. */
const OLD_STYLES: Record<string, string> = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Processing: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Shipped: "bg-blue-50 text-blue-700 border-blue-200",
  Delivered: "bg-green-50 text-green-700 border-green-200",
  Cancelled: "bg-red-50 text-red-700 border-red-200",
  Refunded: "bg-orange-50 text-orange-700 border-orange-200",
};
const OLD_LABELS: Record<string, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  PAYMENT_REJECTED: "Payment Rejected",
};
const oldBadge = (order: { status: string; paymentMethod?: string | null }) => {
  if (order.status === "PENDING" && order.paymentMethod === "BANK_TRANSFER") {
    return {
      label: "Payment Verification Pending",
      cls: "bg-orange-50 text-orange-700 border-orange-200",
    };
  }
  if (order.status === "PAYMENT_REJECTED") {
    return { label: "Payment Rejected", cls: "bg-red-50 text-red-700 border-red-200" };
  }
  const label = OLD_LABELS[order.status] ?? order.status;
  return { label, cls: OLD_STYLES[label] || "bg-gray-50 text-gray-700 border-gray-200" };
};

describe("customerStatusBadge", () => {
  const statuses = [...Object.keys(OLD_LABELS), "SOMETHING_NEW", ""];
  const methods = ["COD", "BANK_TRANSFER", "XPAY", null, undefined];

  it("gives the same words and colours as the account page's own copy, for every status and payment method", () => {
    for (const status of statuses) {
      for (const paymentMethod of methods) {
        expect(customerStatusBadge({ status, paymentMethod })).toEqual(
          oldBadge({ status, paymentMethod }),
        );
      }
    }
  });

  it("a bank transfer that is still pending reads 'Payment Verification Pending' in orange", () => {
    expect(customerStatusBadge({ status: "PENDING", paymentMethod: "BANK_TRANSFER" })).toEqual({
      label: "Payment Verification Pending",
      cls: "bg-orange-50 text-orange-700 border-orange-200",
    });
  });

  it("a cash-on-delivery order that is pending reads 'Pending'", () => {
    expect(customerStatusBadge({ status: "PENDING", paymentMethod: "COD" }).label).toBe("Pending");
  });

  it("a status it does not know shows as it is, in grey", () => {
    expect(customerStatusBadge({ status: "ON_HOLD" })).toEqual({
      label: "ON_HOLD",
      cls: "bg-gray-50 text-gray-700 border-gray-200",
    });
  });

  it("the admin's and the customer's lists agree on every status", () => {
    for (const status of Object.keys(STATUS_LABELS)) {
      expect(STATUS_BADGE[status]).toBeDefined();
    }
  });
});
