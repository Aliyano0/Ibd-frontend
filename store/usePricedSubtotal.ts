import { create } from "zustand";

/**
 * The server's price for the goods in the cart (`quote.totals.subtotal`: after sales and quantity deals), for one
 * exact set of cart lines (frontend spec 054 FE 4b follow-up).
 *
 * The cart and checkout pages fill it from their own quote; the site header and the checkout gate read it, so every
 * number on screen agrees without each of them asking the server. Not persisted: a full page load starts empty.
 * `key` says which cart lines the subtotal is for (`itemsKey`), so a changed cart never shows an old figure.
 */
interface PricedSubtotalStore {
  key: string | null;
  subtotal: number | null;
  set: (key: string, subtotal: number) => void;
  clear: () => void;
}

export const usePricedSubtotal = create<PricedSubtotalStore>()((set) => ({
  key: null,
  subtotal: null,
  set: (key, subtotal) => set({ key, subtotal }),
  clear: () => set({ key: null, subtotal: null }),
}));
