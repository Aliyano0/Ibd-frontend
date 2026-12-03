import { Product } from "@/types/api";
import type { KitChoices } from "@/types/kits";
import { MAX_KITS_PER_LINE, cartKitKey } from "@/lib/cartKits";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  removeFromCart as removeFromCartAPI,
  updateCartItem,
  clearCart as clearCartAPI,
} from "@/app/actions/cart";

export interface CartItem {
  id: string;
  slug: string;
  name: string;
  price: string;
  priceValue: number;
  image: string;
  category: string;
  quantity: number;
  cartItemId?: string; // Backend cart item ID for authenticated users
  variantId?: string; // Selected variant ID (undefined for base product)
  variantLabel?: string; // Human-readable variant info, e.g. "Color: Red"
  /** Gift wrap on this line — one fee per line whatever the quantity (spec 045 Phase 5). The fee itself comes from the server. */
  giftWrap?: boolean;
  giftMessage?: string;
  /** Whether the product allows gift wrap (kept so the cart can offer the option without another request) */
  giftWrapAvailable?: boolean;
}

/**
 * A kit in the cart (spec 054 FE 5b): a kit plus the options the shopper chose, with `quantity` kits. Identified by
 * `cartKitKey` (kit + choices). `price` is the set price of one kit when it was added; the quote gives the real one.
 */
export interface CartKit {
  kitId: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
  /** Part id → option id, for the parts the shopper chose */
  choices?: KitChoices;
  /** "Notebook: Ruled" for each chosen option, so the cart can say what was picked without another request */
  choiceLabels?: string[];
  /** Backend cart line id for signed-in shoppers */
  cartKitId?: string;
}

// export interface WishlistItem {
//   id: number;
//   name: string;
//   price: string;
//   priceValue: number;
//   image: string;
//   category: string;
// }

interface CartStore {
  // ── Cart ──────────────────────────────────────────
  items: CartItem[];
  /** Kit lines (spec 054 FE 5b) */
  kits: CartKit[];
  isHydrated: boolean;

  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (id: string, variantId?: string) => void;
  updateQuantity: (id: string, quantity: number, variantId?: string) => void;
  /** Turn gift wrap on/off for a line (turning it off also clears the message) */
  setGiftWrap: (
    id: string,
    variantId: string | undefined,
    giftWrap: boolean,
    giftMessage?: string,
  ) => void;
  /** Add kits; the same kit with the same choices is one line (at most {@link MAX_KITS_PER_LINE} per line) */
  addKit: (kit: Omit<CartKit, "quantity">, quantity?: number) => void;
  /** Remove one kit line, by `cartKitKey` */
  removeKit: (key: string) => void;
  updateKitQuantity: (key: string, quantity: number) => void;
  /** Record the account's id for a kit line once the server has it */
  setCartKitId: (key: string, cartKitId: string | undefined) => void;
  /** Replace every kit line at once (sign-in merge, checkout resume) */
  setCartKits: (kits: CartKit[]) => void;
  clearCart: () => void;
  setHydrated: () => void;
  /**
   * Replace every cart line at once (Spec 039 — draft resume).
   * Used to mirror the server-revalidated snapshot exactly.
   */
  setCartItems: (items: CartItem[]) => void;

  totalItems: () => number;
  subtotal: () => number;

  // ── Promo Code ────────────────────────────────────
  /**
   * The code the shopper typed. Only the code is kept: whether it works, and what it is worth, is the quote's answer
   * (spec 054 FE 4b), so a code can never show a stale saving.
   */
  promoCode: string | null;
  setPromoCode: (code: string | null) => void;
  clearPromoCode: () => void;

  // ── Wishlist ──────────────────────────────────────
  wishlist: Product[];

  addToWishlist: (item: Product) => void;
  removeFromWishlist: (id: string) => void;
  toggleWishlist: (item: Product) => void;
  isWishlisted: (id: string) => boolean;
  clearWishlist: () => void;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      // ── Cart state ────────────────────────────────
      items: [],
      kits: [],
      isHydrated: false,

      addItem: (item, quantity = 1) => {
        set((state) => {
          // A cart line is identified by (product id, variant id) so different
          // variants of the same product stay on separate lines
          const existing = state.items.find(
            (i) => i.id === item.id && (i.variantId ?? undefined) === (item.variantId ?? undefined),
          );
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.id === item.id && (i.variantId ?? undefined) === (item.variantId ?? undefined)
                  ? {
                      ...i,
                      quantity: i.quantity + quantity,
                      // Asking for wrap on a line that already exists wraps the line (still one fee)
                      ...(item.giftWrap ? { giftWrap: true, giftMessage: item.giftMessage } : {}),
                    }
                  : i,
              ),
            };
          }
          return { items: [...state.items, { ...item, quantity }] };
        });
      },

      // Exactly one line: product plus option. `undefined` means the line with no option, never "all options".
      removeItem: (id, variantId) =>
        set((state) => ({
          items: state.items.filter(
            (i) => !(i.id === id && (i.variantId ?? undefined) === (variantId ?? undefined)),
          ),
        })),

      updateQuantity: (id, quantity, variantId) => {
        if (quantity < 1) {
          get().removeItem(id, variantId);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.id === id && (i.variantId ?? undefined) === (variantId ?? undefined)
              ? { ...i, quantity }
              : i,
          ),
        }));
      },

      setGiftWrap: (id, variantId, giftWrap, giftMessage) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.id === id && (i.variantId ?? undefined) === (variantId ?? undefined)
              ? giftWrap
                ? { ...i, giftWrap: true, giftMessage: giftMessage ?? i.giftMessage }
                : { ...i, giftWrap: false, giftMessage: undefined }
              : i,
          ),
        })),

      addKit: (kit, quantity = 1) =>
        set((state) => {
          const key = cartKitKey(kit);
          const existing = state.kits.find((k) => cartKitKey(k) === key);
          if (existing) {
            return {
              kits: state.kits.map((k) =>
                cartKitKey(k) === key
                  ? { ...k, quantity: Math.min(MAX_KITS_PER_LINE, k.quantity + quantity) }
                  : k,
              ),
            };
          }
          return {
            kits: [...state.kits, { ...kit, quantity: Math.min(MAX_KITS_PER_LINE, quantity) }],
          };
        }),

      removeKit: (key) =>
        set((state) => ({ kits: state.kits.filter((k) => cartKitKey(k) !== key) })),

      updateKitQuantity: (key, quantity) => {
        if (quantity < 1) {
          get().removeKit(key);
          return;
        }
        set((state) => ({
          kits: state.kits.map((k) =>
            cartKitKey(k) === key ? { ...k, quantity: Math.min(MAX_KITS_PER_LINE, quantity) } : k,
          ),
        }));
      },

      setCartKitId: (key, cartKitId) =>
        set((state) => ({
          kits: state.kits.map((k) => (cartKitKey(k) === key ? { ...k, cartKitId } : k)),
        })),

      setCartKits: (kits) => set({ kits }),

      clearCart: () => set({ items: [], kits: [], promoCode: null }),

      setCartItems: (items) => set({ items }),

      setHydrated: () => set({ isHydrated: true }),

      totalItems: () =>
        get().items.reduce((sum, i) => sum + i.quantity, 0) +
        get().kits.reduce((sum, k) => sum + k.quantity, 0),

      subtotal: () =>
        get().items.reduce((sum, i) => sum + i.priceValue * i.quantity, 0) +
        get().kits.reduce((sum, k) => sum + k.price * k.quantity, 0),

      // ── Promo code state ──────────────────────────
      promoCode: null,

      setPromoCode: (code) => set({ promoCode: code?.trim() ? code.trim().toUpperCase() : null }),

      clearPromoCode: () => set({ promoCode: null }),

      // ── Wishlist state ────────────────────────────
      wishlist: [],

      addToWishlist: (item) => {
        set((state) => {
          const exists = state.wishlist.some((w) => w.id === item.id);
          if (exists) return state;
          return { wishlist: [...state.wishlist, item] };
        });
      },

      removeFromWishlist: (id) =>
        set((state) => ({
          wishlist: state.wishlist.filter((w) => w.id !== id),
        })),

      toggleWishlist: (item) => {
        const wishlisted = get().wishlist.some((w) => w.id === item.id);
        if (wishlisted) {
          get().removeFromWishlist(item.id);
        } else {
          get().addToWishlist(item);
        }
      },

      isWishlisted: (id) => get().wishlist.some((w) => w.id === id),

      clearWishlist: () => set({ wishlist: [] }),
    }),
    {
      name: "ibd-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        kits: state.kits,
        wishlist: state.wishlist,
        promoCode: state.promoCode,
      }),
      // Version 1 (spec 054 FE 4b): the saved promo answer became just the code. Carry a code that was applied.
      // Version 2 (FE 5b): kit lines; an older cart has none.
      version: 2,
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Record<string, unknown>;
        if (version < 1) {
          const old = state.promoValidation as
            { valid?: boolean; code?: string } | null | undefined;
          state.promoCode = old?.valid && old.code ? old.code : null;
          delete state.promoValidation;
        }
        if (version < 2 && !Array.isArray(state.kits)) state.kits = [];
        return state as never;
      },
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    },
  ),
);
