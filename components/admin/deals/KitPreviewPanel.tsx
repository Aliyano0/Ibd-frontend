"use client";

import { formatPrice } from "@/lib/currency";
import type { KitPreview } from "@/types/deals";
import { PreviewNotes } from "./PreviewWarnings";

/**
 * What the API says a proposed kit looks like: each part with today's prices and stock, what the parts cost
 * on their own, the saving and how many kits the stock allows (frontend spec 054 FE 5).
 * Every number comes from the preview answer; the browser adds nothing up.
 */
export function KitPreviewPanel({ preview }: { preview: KitPreview }) {
  return (
    <div
      className="space-y-4 rounded-xl border border-ibd-navy/20 bg-ibd-cream/40 p-4"
      aria-live="polite"
    >
      <p className="font-body text-sm font-bold text-ibd-dark">What this kit looks like today</p>

      <div className="overflow-x-auto rounded-lg bg-white">
        <table className="w-full text-left font-body text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
              <th className="px-2 py-2 sm:px-3 font-bold">Part</th>
              <th className="px-2 py-2 sm:px-3 font-bold">Qty</th>
              <th className="px-2 py-2 sm:px-3 font-bold">Price each</th>
              <th className="px-2 py-2 sm:px-3 font-bold">Stock</th>
            </tr>
          </thead>
          <tbody>
            {preview.parts.map((part) => (
              <tr
                key={`${part.productId}-${part.variantId ?? ""}-${part.shopperChoosesOption}`}
                className="border-b border-gray-100 last:border-0"
              >
                <td className="px-2 py-2 sm:px-3">
                  <span className="font-bold text-ibd-dark">{part.productName}</span>
                  <span className="block text-xs text-gray-500">
                    {part.shopperChoosesOption
                      ? `Shopper chooses (${part.options.length} ${part.options.length === 1 ? "option" : "options"})`
                      : part.variantName
                        ? part.variantName
                        : "Plain product"}
                  </span>
                </td>
                <td className="px-2 py-2 sm:px-3">{part.quantity}</td>
                <td className="px-2 py-2 sm:px-3">
                  {part.bestUnitPrice < part.regularUnitPrice ? (
                    <>
                      <span className="font-bold text-ibd-dark">
                        {formatPrice(part.bestUnitPrice)}
                      </span>{" "}
                      <span className="text-xs text-gray-500 line-through">
                        {formatPrice(part.regularUnitPrice)}
                      </span>
                    </>
                  ) : (
                    formatPrice(part.regularUnitPrice)
                  )}
                  {part.shopperChoosesOption && part.optionsDiffer && (
                    <span className="block text-xs text-amber-800">cheapest option shown</span>
                  )}
                </td>
                <td className="px-2 py-2 sm:px-3">
                  {part.available ? (
                    <span className="text-gray-700">{part.stock}</span>
                  ) : (
                    <span className="font-bold text-red-600">
                      {part.productActive ? `${part.stock} (short)` : "Product off"}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <dl className="grid gap-x-6 gap-y-2 font-body text-sm sm:grid-cols-2">
        <div className="flex justify-between gap-3 sm:block">
          <dt className="text-gray-500">Parts at regular price</dt>
          <dd className="font-bold text-ibd-dark">{formatPrice(preview.regularTotal)}</dd>
        </div>
        <div className="flex justify-between gap-3 sm:block">
          <dt className="text-gray-500">Parts at today&apos;s best single price</dt>
          <dd className="font-bold text-ibd-dark">{formatPrice(preview.singleUnitTotal)}</dd>
        </div>
        <div className="flex justify-between gap-3 sm:block">
          <dt className="text-gray-500">Kit price</dt>
          <dd className="font-bold text-ibd-dark">{formatPrice(preview.kit.price)}</dd>
        </div>
        <div className="flex justify-between gap-3 sm:block">
          <dt className="text-gray-500">Shown to shoppers as &ldquo;You save&rdquo;</dt>
          <dd
            className={`font-bold ${preview.saving !== null ? "text-green-700" : "text-amber-800"}`}
          >
            {preview.saving !== null ? formatPrice(preview.saving) : "Nothing (no saving)"}
          </dd>
        </div>
        <div className="flex justify-between gap-3 sm:block">
          <dt className="text-gray-500">Kits the stock allows</dt>
          <dd className={`font-bold ${preview.available ? "text-ibd-dark" : "text-red-600"}`}>
            {preview.availableQuantity}
            {preview.available ? "" : " (not available)"}
          </dd>
        </div>
      </dl>

      <PreviewNotes warnings={preview.warnings} overlaps={[]} overlapHint="" />
    </div>
  );
}
