import { formatRs } from "@/lib/shipping";
import type { QuantityDealView } from "@/lib/saleDisplay";

/**
 * "Buy more, pay less": the tiers of each live quantity deal on this product (frontend spec 054 FE 4).
 * Prices come from the API; the cart and checkout read the same prices from the quote.
 */
export function QuantityDealTable({
  views,
  needsOption,
}: {
  views: QuantityDealView[];
  /** The product has options and none is chosen: tiers show their discount until one is */
  needsOption: boolean;
}) {
  if (views.length === 0) return null;
  return (
    <section
      aria-label="Buy more and save"
      className="rounded-xl border border-ibd-navy/15 bg-ibd-cream/50 p-4"
    >
      {views.map((view, index) => (
        <div key={view.id} className={index > 0 ? "mt-4 border-t border-ibd-navy/10 pt-4" : ""}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 className="font-body text-sm font-bold text-ibd-navy">{view.name}</h3>
            {view.endsLabel && (
              <span className="font-body text-xs font-bold text-ibd-clay-dark">
                {view.endsLabel}
              </span>
            )}
          </div>
          <table className="mt-2 w-full text-left font-body text-sm">
            <caption className="sr-only">Price per unit by quantity bought</caption>
            <tbody>
              {view.rows.map((row) => (
                <tr key={row.minQuantity} className="border-t border-ibd-navy/10 first:border-t-0">
                  <th scope="row" className="py-1.5 pr-3 font-normal text-gray-700">
                    {row.minQuantity} or more
                  </th>
                  <td className="py-1.5 text-right font-bold text-ibd-dark">
                    {row.unitPrice !== null ? (
                      <>
                        {formatRs(row.unitPrice)} <span className="font-normal">each</span>
                      </>
                    ) : (
                      row.discountText
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {view.mixed && (
            <p className="mt-1 font-body text-xs text-gray-500">
              Counts together with the other items in this offer.
            </p>
          )}
        </div>
      ))}
      {needsOption && (
        <p className="mt-3 font-body text-xs text-gray-500">Choose an option to see prices.</p>
      )}
    </section>
  );
}
