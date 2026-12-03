"use client";

import { formatPrice } from "@/lib/currency";
import { SKIPPED_REASON_LABELS } from "@/lib/deals";
import type { QuantityDealPreview } from "@/types/deals";
import { PreviewNotes } from "./PreviewWarnings";

const SAMPLE_ROWS = 6;

/**
 * What the API says a quantity deal would do before it is saved (frontend spec 054 FE 4): for sample products,
 * the price at each tier. Every number comes from the preview answer.
 */
export function QuantityDealPreviewPanel({
  preview,
  ownDealId,
}: {
  preview: QuantityDealPreview;
  /** When editing: this deal is live too and must not be reported as overlapping itself */
  ownDealId?: string;
}) {
  const { affectedProducts, skippedProducts } = preview;
  const overlaps = preview.overlappingDeals
    .filter((o) => o.dealId !== ownDealId)
    .map((o) => ({ id: o.dealId, name: o.dealName }));
  const sample = affectedProducts.slice(0, SAMPLE_ROWS);
  const tiers = preview.deal.tiers.length;

  return (
    <div
      className="space-y-4 rounded-xl border border-ibd-navy/20 bg-ibd-cream/40 p-4"
      aria-live="polite"
    >
      <p className="font-body text-sm font-bold text-ibd-dark">
        {affectedProducts.length === 0
          ? "This deal would not lower the price of any product."
          : `This deal reaches ${affectedProducts.length} ${
              affectedProducts.length === 1 ? "product" : "products"
            }, in ${tiers} ${tiers === 1 ? "tier" : "tiers"}.`}
      </p>

      {sample.length > 0 && (
        <div>
          <ul className="divide-y divide-gray-200 rounded-lg bg-white">
            {sample.map((item) => (
              <li key={item.productId} className="space-y-1 px-3 py-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="min-w-0 flex-1 basis-40 truncate font-body text-sm text-gray-800">
                    {item.productName}
                  </span>
                  <span className="font-body text-sm text-gray-500">
                    {formatPrice(item.regularPrice)} each
                  </span>
                </div>
                <p className="font-body text-xs text-gray-700">
                  {item.tierPrices
                    .map((t) =>
                      t.unitPrice === null
                        ? `${t.minQuantity}+: skipped`
                        : `${t.minQuantity}+: ${formatPrice(t.unitPrice)}`,
                    )
                    .join(" · ")}
                </p>
                {item.saleIsLower && (
                  <p className="font-body text-xs text-amber-800">
                    A live sale is already as low or lower, so the sale price wins.
                  </p>
                )}
              </li>
            ))}
          </ul>
          {affectedProducts.length > sample.length && (
            <p className="mt-2 font-body text-xs text-gray-500">
              and {affectedProducts.length - sample.length} more
            </p>
          )}
        </div>
      )}

      {skippedProducts.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
          <p className="font-body text-sm font-bold text-amber-900">
            {skippedProducts.length} {skippedProducts.length === 1 ? "product is" : "products are"}{" "}
            skipped
          </p>
          <ul className="mt-1 space-y-0.5">
            {skippedProducts.slice(0, 5).map((item) => (
              <li key={item.productId} className="font-body text-xs text-amber-900">
                {item.productName}: {SKIPPED_REASON_LABELS[item.reason] ?? item.reason}
              </li>
            ))}
          </ul>
          {skippedProducts.length > 5 && (
            <p className="mt-1 font-body text-xs text-amber-900">
              and {skippedProducts.length - 5} more
            </p>
          )}
        </div>
      )}

      <PreviewNotes
        warnings={preview.warnings}
        overlaps={overlaps}
        overlapHint="Deals are not added together; each item gets its lowest price."
      />
    </div>
  );
}
