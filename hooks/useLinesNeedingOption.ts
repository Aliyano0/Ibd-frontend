"use client";

import { useCallback, useEffect, useState } from "react";
import { checkStock } from "@/app/actions/products";
import type { CartItem } from "@/store/useCartStore";

/**
 * Spec 048: carts saved before an option was required can hold a product with sizes or colours and none chosen.
 * Asks the API about each line without an option (guests and signed-in shoppers alike) and says which lines
 * need one. A check that fails flags nothing: the API refuses such an order anyway.
 */
export function useLinesNeedingOption(items: CartItem[]) {
  const ids = [...new Set(items.filter((item) => !item.variantId).map((item) => item.id))]
    .sort()
    .join(",");
  const [needing, setNeeding] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      const found = new Set<string>();
      // One at a time: server actions are queued anyway
      for (const id of ids ? ids.split(",") : []) {
        const response = await checkStock(id).catch(() => null);
        if (response?.success && response.data?.requiresOption) found.add(id);
      }
      if (!cancelled) setNeeding(found);
    };
    void check();
    return () => {
      cancelled = true;
    };
  }, [ids]);

  return useCallback(
    (line: Pick<CartItem, "id" | "variantId">) => !line.variantId && needing.has(line.id),
    [needing],
  );
}
