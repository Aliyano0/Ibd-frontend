"use client";

import { formatRs } from "@/lib/shipping";
import type { ManualTotals } from "@/lib/manualOrder";

/** The order summary (spec 051 §1): goods, gift wrap, delivery, discount and the total sent as `expectedTotal`. */
export default function ManualOrderSummary({
  totals,
  giftWrapEnabled,
}: {
  totals: ManualTotals;
  giftWrapEnabled: boolean;
}) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="font-heading text-lg text-ibd-dark">Summary</h2>
      <dl className="mt-3 space-y-2 font-body text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-gray-500">Goods</dt>
          <dd className="font-semibold text-ibd-dark">{formatRs(totals.goods)}</dd>
        </div>
        {giftWrapEnabled && totals.giftWrap > 0 && (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-gray-500">Gift wrap</dt>
            <dd className="font-semibold text-ibd-dark">{formatRs(totals.giftWrap)}</dd>
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <dt className="text-gray-500">Delivery</dt>
          <dd className="font-semibold text-ibd-dark">
            {totals.delivery === 0 ? "Free" : formatRs(totals.delivery)}
          </dd>
        </div>
        {totals.discount > 0 && (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-gray-500">Discount</dt>
            <dd className="font-semibold text-green-700">−{formatRs(totals.discount)}</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between gap-3 border-t border-gray-100 pt-3">
          <dt className="font-bold text-ibd-dark">Total</dt>
          <dd className="font-heading text-2xl text-ibd-navy">{formatRs(totals.total)}</dd>
        </div>
      </dl>
      <p className="mt-3 font-body text-[11px] leading-relaxed text-gray-400">
        The server recalculates every price. If a catalogue price or delivery rule changed while
        this form was open, nothing is saved and the new total is shown for review.
      </p>
    </div>
  );
}
