"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { quoteBasket } from "@/app/actions/quote";
import { useCartStore } from "@/store/useCartStore";
import { usePricedSubtotal } from "@/store/usePricedSubtotal";
import { buildQuoteRequest, itemsKey } from "@/lib/basketQuote";

/** Same wait as the cart's quote: a burst of changes is one call. */
const DEBOUNCE_MS = 450;

/** Pages that quote the cart themselves and fill the shared price. */
const PRICED_PAGES = /^\/(cart|checkout)(\/|$)/;

/**
 * The cart total to show in places that are not the cart or checkout (the site header, the checkout gate): the
 * server's price for the goods, so it agrees with the cart page (frontend spec 054 FE 4b follow-up).
 *
 * Calls the server only when it must: the caller shows the number (`enabled`), the cart has items, nobody has priced these exact lines yet, and the page is not
 * one that quotes by itself. The answer is shared (`usePricedSubtotal`), so moving between pages costs nothing, and the
 * cart page's own quote fills it too. If the call fails, or before it answers, the figure is the stored prices
 * (what the header always showed), so the header is never blank or wrong in a way the cart would not also be.
 */
export function usePricedCartSubtotal({ enabled = true }: { enabled?: boolean } = {}): number {
  const { items, kits, subtotal, isHydrated } = useCartStore();
  const pathname = usePathname();
  const priced = usePricedSubtotal();
  const sequence = useRef(0);

  const key = itemsKey(items, kits);
  const onPricedPage = PRICED_PAGES.test(pathname ?? "");
  const known = priced.key === key && priced.subtotal !== null;

  useEffect(() => {
    if (
      !enabled ||
      !isHydrated ||
      (items.length === 0 && kits.length === 0) ||
      onPricedPage ||
      known
    )
      return;
    const timer = setTimeout(async () => {
      const id = ++sequence.current;
      try {
        const response = await quoteBasket(
          buildQuoteRequest(items, { giftWrapEnabled: false, kits }),
        );
        const quote = response.success ? response.data?.quote : undefined;
        // A newer change started meanwhile, or the call failed: keep the stored-price figure
        if (id !== sequence.current || !quote) return;
        usePricedSubtotal.getState().set(key, quote.totals.subtotal);
      } catch {
        // The stored-price figure stays
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // `items` identity is covered by `key`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, isHydrated, key, onPricedPage, known]);

  return known ? (priced.subtotal as number) : subtotal();
}
