import type { ReactNode } from "react";
import { formatRs } from "@/lib/shipping";
import {
  autoSavedNote,
  lineDealNote,
  type KitBlock,
  type OrderSummaryRows,
  type PricedOrderLine,
} from "@/lib/orderPricing";
import { orderItemVariantLabel } from "@/lib/orderItem";

/**
 * How an order says what its deals did (frontend spec 054, FE 4c). Shared by the account's order view, the guest
 * tracking page and the admin order view, so the three always agree. Every number was stored by the server when the
 * order was placed; nothing is calculated here.
 */

/** Under a normal line: "Pen bulk price · was Rs. 350 each · saved Rs. 150". Nothing when no deal set the price. */
export function OrderLineDealNote({ item }: { item: PricedOrderLine }) {
  const note = lineDealNote(item);
  if (!note) return null;
  return (
    <p className="mt-0.5 font-body text-[11px] font-semibold text-green-700 wrap-break-word">
      {note.name}
      <span className="font-normal text-gray-500">
        {" · "}
        <span className="whitespace-nowrap">
          was <span className="line-through">{formatRs(note.regularUnitPrice)}</span> each
        </span>
        {" · "}
      </span>
      <span className="whitespace-nowrap">saved {formatRs(note.saved)}</span>
    </p>
  );
}

/**
 * A kit as one block: "2 × Back to School Kit", its parts, and one price. The parts' own prices are not shown (a
 * part's price is a share of the kit price, not something the shopper paid for it).
 */
export function OrderKitBlock({
  group,
  audience,
}: {
  group: KitBlock<PricedOrderLine>;
  audience: "customer" | "admin";
}) {
  return (
    <div
      className="rounded-xl border border-ibd-navy/15 bg-ibd-navy/5 p-3"
      data-testid="order-kit-block"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-body text-sm font-bold text-ibd-dark wrap-break-word">
            {group.quantity > 1 ? `${group.quantity} × ` : ""}
            {group.name}
          </p>
          <p className="font-body text-[11px] font-semibold uppercase tracking-widest text-ibd-navy">
            Kit
          </p>
        </div>
        <p className="shrink-0 font-body text-sm font-bold text-ibd-navy">
          {formatRs(group.total)}
        </p>
      </div>
      <ul className="mt-2 space-y-1 border-t border-ibd-navy/10 pt-2">
        {group.parts.map(({ item, perKit }, index) => {
          const variant = orderItemVariantLabel(item);
          return (
            <li
              key={item.id ?? `${group.groupId}-${index}`}
              className="font-body text-xs text-gray-600 wrap-break-word"
            >
              {item.productName}
              {variant ? ` (${variant})` : ""}
              <span className="text-gray-500"> × {perKit}</span>
              {audience === "admin" && item.sku ? (
                <span className="text-gray-400"> · {item.sku}</span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * The price rows, in the order the server added them: goods, gift wrap, delivery, tax (only when there is some),
 * discount, total. The note under "Subtotal" says what sales and quantity prices already took off (it is inside
 * the subtotal, so it is never a minus row).
 */
export function OrderSummaryRowsView({
  rows,
  skin,
  shippingNote,
  discountNote,
}: {
  rows: OrderSummaryRows;
  skin: "account" | "tracking" | "admin";
  /** Admin only: "Fee changed for this order …". */
  shippingNote?: ReactNode;
  /** Admin only: "Reason: …". */
  discountNote?: ReactNode;
}) {
  const colon = skin === "admin" ? ":" : "";
  const label = "font-body text-sm " + (skin === "admin" ? "text-gray-500" : "text-gray-600");
  const value = "font-body text-sm text-ibd-dark";
  const saved = autoSavedNote(rows.autoSaved, formatRs);

  return (
    <div className="space-y-2" data-testid="order-summary-rows">
      <div className="flex items-center justify-between gap-3">
        <span className={label}>{`Subtotal${colon}`}</span>
        <span className={value}>{formatRs(rows.subtotal)}</span>
      </div>
      {saved && (
        <p
          className="text-right font-body text-[11px] text-green-700"
          data-testid="order-auto-saved"
        >
          {saved}
        </p>
      )}
      {rows.giftWrap > 0 && (
        <div className="flex items-center justify-between gap-3">
          <span className={label}>{`Gift wrap${colon}`}</span>
          <span className={value}>{formatRs(rows.giftWrap)}</span>
        </div>
      )}
      <div className="flex items-center justify-between gap-3">
        <span className={label}>{skin === "tracking" ? "Delivery" : `Shipping Fee${colon}`}</span>
        <span className={value}>
          {rows.shipping === 0 ? (
            <span className="font-bold text-green-600">FREE</span>
          ) : (
            formatRs(rows.shipping)
          )}
        </span>
      </div>
      {shippingNote}
      {rows.tax > 0 && (
        <div className="flex items-center justify-between gap-3">
          <span className={label}>{`Tax${colon}`}</span>
          <span className={value}>{formatRs(rows.tax)}</span>
        </div>
      )}
      {rows.discount > 0 && (
        <>
          <div className="flex items-center justify-between gap-3" data-testid="order-discount-row">
            <span className={label + " wrap-break-word"}>{`${rows.discountLabel}${colon}`}</span>
            <span className="shrink-0 font-body text-sm font-semibold text-green-700">
              −{formatRs(rows.discount)}
            </span>
          </div>
          {discountNote}
        </>
      )}
      <div
        className={`flex items-center justify-between gap-3 border-t pt-2 ${skin === "tracking" ? "border-gray-100" : "border-gray-200"}`}
      >
        <span className="font-body text-base font-bold text-ibd-dark">{`Total${colon}`}</span>
        <span
          className={`font-body font-bold text-ibd-navy ${skin === "admin" ? "font-heading text-xl" : "text-lg"}`}
        >
          {formatRs(rows.total)}
        </span>
      </div>
    </div>
  );
}
