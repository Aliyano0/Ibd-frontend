"use client";

import { formatRs } from "@/lib/shipping";
import type { ManualPricing } from "@/lib/manualOrder";
import type { ManualQuoteStatus } from "@/hooks/useManualQuote";

/**
 * The order summary (spec 051 §1, 054 FE 5c): goods, gift wrap, delivery, discount and the total sent as
 * `expectedTotal`. The goods the server prices come from its quote; while that answer is on the way, or has failed,
 * the figures shown are stand-ins and the form cannot save.
 */
export default function ManualOrderSummary({
  pricing,
  giftWrapEnabled,
  quote,
}: {
  pricing: ManualPricing;
  giftWrapEnabled: boolean;
  quote: {
    /** The form has something for the server to price */
    needed: boolean;
    status: ManualQuoteStatus;
    error: string | null;
    /** A line the server could not price or sell (a kit short of stock, a product gone) */
    problem: string | null;
    retry: () => void;
  };
}) {
  const waiting = quote.needed && (quote.status === "loading" || quote.status === "error");
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="font-heading text-lg text-ibd-dark">Summary</h2>
      <dl className="mt-3 space-y-2 font-body text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-gray-500">Goods</dt>
          <dd className="font-semibold text-ibd-dark">{formatRs(pricing.goods)}</dd>
        </div>
        {pricing.itemSavings > 0 && !waiting && (
          <div className="text-xs font-semibold text-green-700">
            Includes {formatRs(pricing.itemSavings)} off with sale and quantity prices
          </div>
        )}
        {giftWrapEnabled && pricing.giftWrap > 0 && (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-gray-500">Gift wrap</dt>
            <dd className="font-semibold text-ibd-dark">{formatRs(pricing.giftWrap)}</dd>
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <dt className="text-gray-500">Delivery</dt>
          <dd className="font-semibold text-ibd-dark">
            {pricing.delivery === 0 ? "Free" : formatRs(pricing.delivery)}
          </dd>
        </div>
        {pricing.discount > 0 && (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-gray-500">
              {pricing.spendDealName ? `Spend and save: ${pricing.spendDealName}` : "Discount"}
            </dt>
            <dd className="shrink-0 font-semibold text-green-700">−{formatRs(pricing.discount)}</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between gap-3 border-t border-gray-100 pt-3">
          <dt className="font-bold text-ibd-dark">Total</dt>
          <dd
            className={`font-heading text-2xl ${waiting ? "text-gray-400" : "text-ibd-navy"}`}
            aria-busy={waiting}
          >
            {formatRs(pricing.total)}
          </dd>
        </div>
      </dl>

      {quote.needed && quote.status === "loading" && (
        <p role="status" className="mt-3 font-body text-xs text-gray-500">
          Pricing the order…
        </p>
      )}
      {quote.status === "error" && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 font-body text-xs text-red-700"
        >
          <p>{quote.error ?? "Could not price the order."}</p>
          <button
            type="button"
            onClick={quote.retry}
            className="mt-2 min-h-9 rounded-lg border border-red-300 bg-white px-3 font-bold text-red-700 hover:bg-red-50"
          >
            Retry
          </button>
        </div>
      )}
      {quote.problem && (
        <p role="alert" className="mt-3 font-body text-xs font-semibold text-amber-800">
          {quote.problem}
        </p>
      )}

      <p className="mt-3 font-body text-[11px] leading-relaxed text-gray-400">
        The server prices every line, including sales, quantity deals, spend and save and kits. If a
        price or delivery rule changed while this form was open, nothing is saved and the new total
        is shown for review.
      </p>
    </div>
  );
}
