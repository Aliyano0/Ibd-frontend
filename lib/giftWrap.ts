/**
 * Gift wrap helpers (spec 045 Phase 5, backend spec 047). The fee and the on/off switch come from the server
 * (`GET /store-settings`); the browser only shows them — the server applies the fee when the order is placed.
 */
export const GIFT_MESSAGE_MAX = 120;

/** Same rules as the server: control characters and line breaks become spaces, runs of spaces collapse, capped at 120. */
export function cleanGiftMessage(raw: string | null | undefined): string {
  if (!raw) return "";
  // eslint-disable-next-line no-control-regex
  return raw
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, GIFT_MESSAGE_MAX);
}

/** One fee per wrapped product line, whatever the quantity (owner decision). */
export function giftWrapTotalFor(
  items: ReadonlyArray<{ giftWrap?: boolean }>,
  fee: number,
): number {
  return items.reduce((sum, item) => sum + (item.giftWrap ? fee : 0), 0);
}

/** Shown wherever a customer chooses gift wrap — before they pay (owner decision, spec 045 §7). */
export const GIFT_WRAP_NOTE = "Wrapped gifts can't be returned. Standard packaging is free.";

/**
 * Does this cart line really get wrapped? Only while the owner has the feature on and the product allows it —
 * a choice saved earlier is ignored (not deleted) otherwise, exactly as the server treats it.
 */
export function isLineWrapped(
  item: { giftWrap?: boolean; giftWrapAvailable?: boolean },
  featureEnabled: boolean,
): boolean {
  return featureEnabled && item.giftWrap === true && item.giftWrapAvailable !== false;
}

export type WrapProgress = "none" | "done" | "todo" | "waiting" | "missed";

/**
 * Where an order stands on gift wrap, for the admin order list (spec 045 Phase 7b):
 * `done` every wrapped line is wrapped · `todo` waiting for staff (confirmed / processing) · `waiting` not paid or
 * confirmed yet · `missed` went out, was cancelled or refunded without being wrapped · `none` no gift wrap.
 */
export function wrapProgress(order: {
  status: string;
  items?: ReadonlyArray<{ giftWrap?: boolean; wrappedAt?: string | null }>;
}): WrapProgress {
  const lines = (order.items ?? []).filter((i) => i.giftWrap);
  if (lines.length === 0) return "none";
  if (lines.every((i) => i.wrappedAt)) return "done";
  if (order.status === "CONFIRMED" || order.status === "PROCESSING") return "todo";
  if (order.status === "PENDING") return "waiting";
  return "missed";
}
