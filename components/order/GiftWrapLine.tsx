import { formatRs } from "@/lib/shipping";
import type { OrderItem } from "@/types/api";

/**
 * Gift wrap details under an order line (spec 045 Phase 5): the fee, the printed message, and — so nobody is
 * surprised — whether it is already wrapped (then it can't be returned or have its fee refunded).
 * Renders nothing for an unwrapped line.
 */
export default function GiftWrapLine({
  item,
  audience,
  children,
}: {
  item: Pick<OrderItem, "giftWrap" | "giftWrapFee" | "giftMessage" | "wrappedAt">;
  audience: "customer" | "admin";
  /** Admin action (e.g. the "Mark as wrapped" button) */
  children?: React.ReactNode;
}) {
  if (!item.giftWrap) return null;
  const wrapped = Boolean(item.wrappedAt);

  return (
    <div className="mt-2 rounded-lg bg-amber-50 px-3 py-2 font-body text-xs text-amber-900">
      <p className="font-semibold">
        🎁 Gift wrap · {formatRs(item.giftWrapFee ?? 0)}
        <span
          className={`ml-2 rounded-full px-2 py-0.5 font-semibold ${wrapped ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-900"}`}
        >
          {wrapped ? "Wrapped" : "Not wrapped yet"}
        </span>
      </p>
      {item.giftMessage && (
        <p className="mt-1 wrap-break-word">
          {audience === "admin" ? "Print on the tag: " : "Your message: "}
          <span className="font-semibold">“{item.giftMessage}”</span>
        </p>
      )}
      {audience === "customer" && (
        <p className="mt-1 text-amber-800">
          {wrapped
            ? "This item has been wrapped, so it can't be returned."
            : "If you cancel before we wrap it, the gift wrap fee is refunded."}
        </p>
      )}
      {children}
    </div>
  );
}
