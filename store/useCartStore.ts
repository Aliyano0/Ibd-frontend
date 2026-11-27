import { Product, PromoCodeValidationResult } from "@/types/api";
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
  promoValidation: PromoCodeValidationResult | null;
  setPromoValidation: (validation: PromoCodeValidationResult | null) => void;
  clearPromoValidation: () => void;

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

      clearCart: () => set({ items: [], promoValidation: null }),

      setCartItems: (items) => set({ items }),

      setHydrated: () => set({ isHydrated: true }),

      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),

      subtotal: () => get().items.reduce((sum, i) => sum + i.priceValue * i.quantity, 0),

      // ── Promo code state ──────────────────────────
      promoValidation: null,

      setPromoValidation: (validation) => set({ promoValidation: validation }),

      clearPromoValidation: () => set({ promoValidation: null }),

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
        wishlist: state.wishlist,
        promoValidation: state.promoValidation,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    },
  ),
);
