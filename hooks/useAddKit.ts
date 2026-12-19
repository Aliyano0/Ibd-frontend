"use client";

import { useCallback, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { addKitToCart } from "@/app/actions/cart";
import { useCartStore } from "@/store/useCartStore";
import { MAX_KITS_PER_LINE, cartKitFrom, cartKitKey, fromServerKit } from "@/lib/cartKits";
import type { KitChoices, PublicKit } from "@/types/kits";
import { trackAddToCart } from "@/lib/metaPixel";

/**
 * Add kits to the cart (frontend spec 054 FE 5b). A guest's cart lives in the browser; a signed-in shopper's goes to
 * the account first (the server's answer is the truth, so a stock or availability refusal reaches the shopper at once
 * and the line carries its account id). Never adds more than the stock allows or {@link MAX_KITS_PER_LINE} on a line.
 */
export function useAddKit() {
  const { data: session } = useSession();
  const signedIn = !!session?.user;
  const [adding, setAdding] = useState(false);

  const add = useCallback(
    async (kit: PublicKit, choices: KitChoices, quantity: number): Promise<boolean> => {
      const line = cartKitFrom(kit, choices);
      const key = cartKitKey(line);
      const inCart = useCartStore.getState().kits.find((k) => cartKitKey(k) === key)?.quantity ?? 0;

      if (inCart + quantity > MAX_KITS_PER_LINE) {
        toast.error(
          `You can have at most ${MAX_KITS_PER_LINE} of this kit in one line (${inCart} already in your cart). Choose other options to add it as a separate line.`,
        );
        return false;
      }
      if (inCart + quantity > kit.availableQuantity) {
        toast.error(
          kit.availableQuantity - inCart <= 0
            ? `You already have all ${inCart} available in your cart.`
            : `Only ${kit.availableQuantity} available. You have ${inCart} in your cart.`,
        );
        return false;
      }

      setAdding(true);
      try {
        if (signedIn) {
          const response = await addKitToCart({ kitId: kit.id, quantity, choices });
          if (!response.success || !response.data) {
            toast.error(response.message || "Could not add the kit. Please try again.");
            return false;
          }
          // The account's cart is the truth: take its kit lines (with their ids) as they are.
          if (response.data.kits) {
            useCartStore.getState().setCartKits(response.data.kits.map(fromServerKit));
          } else {
            useCartStore.getState().addKit(line, quantity);
          }
        } else {
          useCartStore.getState().addKit(line, quantity);
        }
        toast.success(`${quantity > 1 ? `${quantity}x ` : ""}${kit.name} added to cart`);
        trackAddToCart({ id: kit.id, name: kit.name, category: "Kits" }, quantity, line.price);
        return true;
      } catch (error) {
        console.error("[Kits] Add to cart failed:", error);
        toast.error("Could not add the kit. Please try again.");
        return false;
      } finally {
        setAdding(false);
      }
    },
    [signedIn],
  );

  return { add, adding };
}
