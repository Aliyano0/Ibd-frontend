"use client";

import { formatPrice } from "@/lib/currency";
import type { SpendDealPreview } from "@/types/deals";
import { PreviewNotes } from "./PreviewWarnings";

/**
 * What the API says a spend and save deal would save at 1x, 2x and 5x its minimum, beside the best other live
 * deal at the same total (frontend spec 054 FE 4). Every number comes from the preview answer.
 */
export function SpendDealPreviewPanel({
  preview,
  ownDealId,
}: {
  preview: SpendDealPreview;
  /** When editing: this deal is live too and must not be reported as overlapping itself */
  ownDealId?: string;
}) {
  const overlaps = preview.overlappingDeals
    .filter((o) => o.dealId !== ownDealId)
    .map((o) => ({ id: o.dealId, name: o.dealName }));

  return (
    <div
      className="space-y-4 rounded-xl border border-ibd-navy/20 bg-ibd-cream/40 p-4"
      aria-live="polite"
    >
      <p className="font-body text-sm font-bold text-ibd-dark">
        What a shopper would save on full-price goods
      </p>
      <div className="overflow-x-auto rounded-lg bg-white">
        <table className="w-full min-w-[20rem] text-left font-body text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
              <th className="px-3 py-2 font-bold">Basket</th>
              <th className="px-3 py-2 font-bold">This deal</th>
              <th className="px-3 py-2 font-bold">Best other</th>
              <th className="px-3 py-2 font-bold">Result</th>
            </tr>
          </thead>
          <tbody>
            {preview.examples.map((row) => (
              <tr key={row.fullPriceTotal} className="border-b border-gray-100 last:border-0">
                <td className="px-3 py-2">{formatPrice(row.fullPriceTotal)}</td>
                <td className="px-3 py-2 font-bold text-ibd-dark">{formatPrice(row.saving)}</td>
                <td className="px-3 py-2 text-gray-700">
                  {row.bestOtherName
                    ? `${formatPrice(row.bestOtherSaving)} (${row.bestOtherName})`
                    : "none"}
                </td>
                <td className="px-3 py-2">
                  {row.wins ? (
                    <span className="font-bold text-green-700">Applies</span>
                  ) : (
                    <span className="text-gray-500">Loses</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <PreviewNotes
        warnings={preview.warnings}
        overlaps={overlaps}
        overlapHint="Deals are not added together; the biggest saving applies."
      />
    </div>
  );
}
