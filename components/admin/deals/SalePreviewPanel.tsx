"use client";

import { formatPrice } from "@/lib/currency";
import { SKIPPED_REASON_LABELS } from "@/lib/deals";
import type { SalePreview } from "@/types/deals";

const SAMPLE_ROWS = 6;

/**
 * What the API says a sale would do, before it is saved (frontend spec 054 FE 1): how many products change,
 * sample old and new prices, items the sale skips, and other live sales that reach the same products.
 * The browser calculates nothing; every number comes from the preview answer.
 */
export function SalePreviewPanel({
  preview,
  ownSaleId,
}: {
  preview: SalePreview;
  /** When editing: this sale is live too and must not be reported as overlapping itself */
  ownSaleId?: string;
}) {
  const { affectedProducts, skippedProducts } = preview;
  const overlaps = preview.overlappingSales.filter((o) => o.saleId !== ownSaleId);
  const overlapSales = new Map<string, { name: string; products: number }>();
  for (const o of overlaps) {
    const entry = overlapSales.get(o.saleId) ?? { name: o.saleName, products: 0 };
    entry.products += 1;
    overlapSales.set(o.saleId, entry);
  }
  const sample = affectedProducts.slice(0, SAMPLE_ROWS);

  return (
    <div
      className="space-y-4 rounded-xl border border-ibd-navy/20 bg-ibd-cream/40 p-4"
      aria-live="polite"
    >
      <p className="font-body text-sm font-bold text-ibd-dark">
        {affectedProducts.length === 0
          ? "This sale would not change the price of any product."
          : `This sale changes the price of ${affectedProducts.length} ${
              affectedProducts.length === 1 ? "product" : "products"
            }.`}
      </p>

      {sample.length > 0 && (
        <div>
          <ul className="divide-y divide-gray-200 rounded-lg bg-white">
            {sample.map((item) => (
              <li
                key={item.productId}
                className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-3 py-2"
              >
                <span className="min-w-0 flex-1 basis-40 truncate font-body text-sm text-gray-800">
                  {item.productName}
                </span>
                <span className="font-body text-sm">
                  <span className="text-gray-500 line-through">{formatPrice(item.oldPrice)}</span>{" "}
                  <span className="font-bold text-ibd-dark">{formatPrice(item.newPrice)}</span>{" "}
                  <span className="text-xs text-green-700">(save {formatPrice(item.savings)})</span>
                </span>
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

      {overlapSales.size > 0 && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
          <p className="font-body text-sm font-bold text-blue-900">
            Other live sales reach the same products
          </p>
          <p className="mt-0.5 font-body text-xs text-blue-900">
            Deals are not added together; each product gets the lowest price.
          </p>
          <ul className="mt-1 space-y-0.5">
            {[...overlapSales.entries()].map(([saleId, entry]) => (
              <li key={saleId} className="font-body text-xs text-blue-900">
                {entry.name}: {entry.products} {entry.products === 1 ? "product" : "products"}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
