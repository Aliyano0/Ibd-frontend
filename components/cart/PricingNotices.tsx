"use client";

import { useNow } from "@/hooks/useNow";
import { formatRs } from "@/lib/shipping";
import { saleEndsLabel } from "@/lib/saleDisplay";
import { lineDealName, nextTierText, spendHintText } from "@/lib/basketQuote";
import type { PricingStatus } from "@/hooks/useCartPricing";
import type { QuotePromo, QuoteLine, QuoteSpendHint, QuoteUnavailable } from "@/types/quote";

/**
 * Small notices the cart and checkout show from the server's quote (frontend spec 054 FE 4b). Each one only words
 * what the quote says: no price is calculated here.
 */

/** Quote failed: regular prices are showing. Offers a retry. */
export function PricingFailedBanner({
  status,
  error,
  onRetry,
  blocksOrder = false,
}: {
  status: PricingStatus;
  error: string | null;
  onRetry: () => void;
  /** Checkout: say that the order cannot be placed until prices refresh */
  blocksOrder?: boolean;
}) {
  if (status !== "error") return null;
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 font-body text-xs text-amber-900"
    >
      <span>
        {error ?? "Could not refresh prices."}
        {blocksOrder ? " You can place your order once prices are refreshed." : ""}
      </span>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 font-bold text-amber-900 transition-colors hover:bg-amber-100"
      >
        Retry
      </button>
    </div>
  );
}

/** "Add Rs. 2,300 of full-price items to save Rs. 500" */
export function SpendHintNote({ hint }: { hint: QuoteSpendHint | null | undefined }) {
  if (!hint) return null;
  return (
    <p className="rounded-xl border border-green-200 bg-green-50 px-3 py-2 font-body text-xs text-green-800">
      <span className="font-bold">{spendHintText(hint)}.</span>
      <span className="block text-green-700">{hint.dealName}</span>
    </p>
  );
}

/** A code the server accepted but did not use because spend and save saves at least as much. */
export function PromoBeatenNote({
  promo,
  onRemove,
}: {
  promo: QuotePromo | undefined;
  onRemove: () => void;
}) {
  if (promo?.status !== "beaten") return null;
  return (
    <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 font-body text-xs text-amber-900">
      <p>
        <span className="font-bold">{promo.code} not used.</span> {promo.message}
      </p>
      <button type="button" onClick={onRemove} className="mt-1 font-bold underline">
        Remove code
      </button>
    </div>
  );
}

/** Under a cart line: the deal that priced it, when it ends, the next tier, and stock. */
export function LineDealNote({ line }: { line: QuoteLine | undefined }) {
  const now = useNow();
  if (!line) return null;

  const deal = lineDealName(line);
  const ends = deal ? saleEndsLabel(line.dealEndsAt, now) : null;
  const stockNote = !line.inStock
    ? line.availableQuantity && line.availableQuantity > 0
      ? `Only ${line.availableQuantity} in stock`
      : "Out of stock"
    : null;

  if (!deal && !line.nextTier && !stockNote) return null;

  return (
    <div className="mt-1.5 space-y-1 font-body text-xs">
      {deal && (
        <p className="text-green-700">
          <span className="font-bold">{deal}</span>
          {ends ? <span className="text-green-600"> · {ends}</span> : null}
          {line.savingsPerUnit > 0 ? (
            <span className="text-green-600">
              {" "}
              · you save {formatRs(line.savingsPerUnit * line.quantity)}
            </span>
          ) : null}
        </p>
      )}
      {line.nextTier && <p className="text-ibd-navy">{nextTierText(line.nextTier)}</p>}
      {stockNote && <p className="font-bold text-amber-800">{stockNote}</p>}
    </div>
  );
}

/** The product or option is gone: the line is left out of the total and the order would be refused. */
export function LineUnavailableNote({
  unavailable,
}: {
  unavailable: QuoteUnavailable | undefined;
}) {
  if (!unavailable || unavailable.reason === "OPTION_REQUIRED") return null;
  return (
    <p
      role="alert"
      className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 font-body text-xs text-red-800"
    >
      {unavailable.message}. Remove it from your cart to continue.
    </p>
  );
}
