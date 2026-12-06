import { cardPriceView } from "@/lib/saleDisplay";
import { useNow } from "@/hooks/useNow";

/**
 * What a product card shows for the price (spec 058 F1): with sizes or colours the lowest of their prices (spec 048),
 * a live sale with its old price and end day (spec 054). `useNow` is null on the server and while hydrating, so the
 * card first shows what the page was built with and then checks the clock.
 */
export function useCardPriceView(product: Parameters<typeof cardPriceView>[0]) {
  const now = useNow();
  return cardPriceView(product, now);
}

export type CardPriceViewOf = ReturnType<typeof useCardPriceView>;
