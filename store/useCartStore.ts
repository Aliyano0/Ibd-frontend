import { Product, PromoCodeValidationResult } from "@/types/api";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { removeFromCart as removeFromCartAPI, updateCartItem, clearCart as clearCartAPI } from "@/app/actions/cart";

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
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  setHydrated: () => void;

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
          const existing = state.items.find((i) => i.id === item.id);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.id === item.id ? { ...i, quantity: i.quantity + quantity } : i
              ),
            };
          }
          return { items: [...state.items, { ...item, quantity }] };
        });
      },

      removeItem: (id) =>
        set((state) => ({
          items: state.items.filter((i) => i.id !== id),
        })),

      updateQuantity: (id, quantity) => {
        if (quantity < 1) {
          get().removeItem(id);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.id === id ? { ...i, quantity } : i
          ),
        }));
      },

      clearCart: () => set({ items: [], promoValidation: null }),

      setHydrated: () => set({ isHydrated: true }),

      totalItems: () =>
        get().items.reduce((sum, i) => sum + i.quantity, 0),

      subtotal: () =>
        get().items.reduce((sum, i) => sum + i.priceValue * i.quantity, 0),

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
    }
  )
);