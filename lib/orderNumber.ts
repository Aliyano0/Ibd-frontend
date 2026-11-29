/**
 * Orders have two numbers (spec 046). `displayNumber` ("IBD-QK418") is the short one people read, type and say aloud.
 * `orderNumber` is the long unguessable reference kept for links and payment proof — never shown when a short one exists.
 */
export function humanOrderNumber(order: {
  displayNumber?: string | null;
  orderNumber?: string | null;
}): string {
  return order.displayNumber || order.orderNumber || "";
}
