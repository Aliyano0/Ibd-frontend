/**
 * `?order=` on the admin order list: where the links in the shop's own emails land (spec 059).
 * The value goes into a request path, so only the characters of an order id or number are accepted.
 */
export const linkedOrderRef = (value: string | null): string | null => {
  const ref = value?.trim() ?? "";
  return /^[A-Za-z0-9-]{1,64}$/.test(ref) ? ref : null;
};

export const findLinkedOrder = <
  T extends { id: string; orderNumber: string; displayNumber?: string | null },
>(
  orders: readonly T[],
  ref: string,
): T | undefined =>
  orders.find(
    (order) => order.id === ref || order.displayNumber === ref || order.orderNumber === ref,
  );
