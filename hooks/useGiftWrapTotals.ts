'use client';

import { useCartStore } from '@/store/useCartStore';
import { isLineWrapped } from '@/lib/giftWrap';
import { useStoreSettings } from '@/hooks/useStoreSettings';

/**
 * Gift-wrap amount for the cart as it stands: one fee per wrapped line, kept apart from the goods subtotal
 * (promo discount and the free-delivery threshold look at goods only — owner decision). The server re-computes
 * this when the order is placed; this is what the customer is shown and what `expectedTotal` is checked against.
 */
export function useGiftWrapTotals() {
  const { items } = useCartStore();
  const { features, giftWrapFee, loaded } = useStoreSettings();
  const enabled = features.giftWrap;
  const wrappedCount = items.filter((i) => isLineWrapped(i, enabled)).length;
  return {
    enabled,
    loaded,
    fee: giftWrapFee,
    wrappedCount,
    giftWrapTotal: wrappedCount * giftWrapFee,
  };
}
