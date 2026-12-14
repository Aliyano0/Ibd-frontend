import { STATUS_LABELS } from "@/lib/orderStatus";
import type { OrderStatus, PaymentMethod } from "@/types/api";

/**
 * The order filters of the dashboard, the order list and the sales report (spec 062). The backend applies the same
 * rules (`order-filters.ts`): "not collected" means the money is still to come, so cancelled, refunded and rejected
 * orders are not in it.
 */
export interface OrderFilterValues {
  status?: OrderStatus;
  paymentMethod?: PaymentMethod;
  payment?: "collected" | "uncollected";
}

export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
  "PAYMENT_REJECTED",
] as const satisfies readonly OrderStatus[];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  COD: "Cash on delivery",
  BANK_TRANSFER: "Bank transfer",
  XPAY_ONLINE: "Online payment",
};

export const PAYMENT_LABELS = {
  collected: "Payment collected",
  uncollected: "Payment not collected",
} as const;

const CLOSED: readonly string[] = ["CANCELLED", "REFUNDED", "PAYMENT_REJECTED"];

/** "Collected", "Not collected", or null for an order that closed without being paid */
export function paymentNote(order: {
  status: string;
  paymentStatus?: string | null;
}): { label: string; collected: boolean } | null {
  if (order.paymentStatus === "PAID") return { label: "Collected", collected: true };
  if (order.paymentStatus === "REFUNDED") return { label: "Refunded", collected: false };
  if (CLOSED.includes(order.status) || !order.paymentStatus) return null;
  return { label: "Not collected", collected: false };
}

export function matchesOrderFilter(
  order: { status: string; paymentMethod: string; paymentStatus?: string | null },
  { status, paymentMethod, payment }: OrderFilterValues,
): boolean {
  if (status && order.status !== status) return false;
  if (paymentMethod && order.paymentMethod !== paymentMethod) return false;
  if (payment === "collected") return order.paymentStatus === "PAID";
  if (payment === "uncollected")
    return (
      (order.paymentStatus === "PENDING" || order.paymentStatus === "FAILED") &&
      !CLOSED.includes(order.status)
    );
  return true;
}

export const hasOrderFilter = (filter: OrderFilterValues): boolean =>
  Boolean(filter.status || filter.paymentMethod || filter.payment);

/** `?payment=…&status=…` of the order list, with only the filters that are set */
export function orderFilterQuery(filter: OrderFilterValues): string {
  const params = new URLSearchParams();
  if (filter.payment) params.set("payment", filter.payment);
  if (filter.status) params.set("status", filter.status);
  if (filter.paymentMethod) params.set("paymentMethod", filter.paymentMethod);
  return params.toString();
}

/** The filters in an address; anything else written there is ignored */
export function readOrderFilter(params: {
  get: (name: string) => string | null;
}): OrderFilterValues {
  const status = params.get("status");
  const method = params.get("paymentMethod");
  const payment = params.get("payment");
  return {
    ...(status && (ORDER_STATUSES as readonly string[]).includes(status)
      ? { status: status as OrderStatus }
      : {}),
    ...(method && Object.hasOwn(PAYMENT_METHOD_LABELS, method)
      ? { paymentMethod: method as PaymentMethod }
      : {}),
    ...(payment === "collected" || payment === "uncollected" ? { payment } : {}),
  };
}

export const statusLabel = (status: string): string => STATUS_LABELS[status] ?? status;
