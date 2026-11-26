"use client";

import { formatRs } from "@/lib/shipping";
import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { useUserStore } from "@/store/userStore";
import { useCartStore } from "@/store/useCartStore";
import { getCart } from "@/app/actions/cart";
import { getUserProfile, getWishlist, mergeWishlist } from "@/app/actions/user";
import type { Product, User } from "@/types/api";

/**
 * AuthSync - High-performance authentication state synchronization
 *
 * Syncs Zustand store with NextAuth session instantly without extra API calls.
 * Also syncs backend cart with frontend cart for authenticated users.
 *
 * Performance optimizations:
 * - Uses NextAuth's cached useSession hook (no network requests)
 * - Updates store only when session changes
 * - Instant sync on login/logout (no delay)
 * - Zero extra API calls for auth
 */
export function AuthSync() {
  const { data: session, status } = useSession();
  const { login, logout, updateFromApiUser, setHydrated } = useUserStore();
  const {
    items: localItems,
    clearCart,
    addItem,
    wishlist: localWishlist,
    clearWishlist,
    addToWishlist,
  } = useCartStore();

  // Runs the profile fetch once per signed-in user rather than on every session
  // object change (useSession hands back a new object on focus/refetch).
  const profileSyncedFor = useRef<string | null>(null);

  useEffect(() => {
    // Mark as hydrated once NextAuth status is known (happens immediately)
    if (status !== "loading") {
      setHydrated();
    }

    // Sync store with NextAuth session
    if (status === "authenticated" && session?.user) {
      // The session carries only the name from the JWT minted at login and no
      // phone number, so it is a placeholder — not the saved record.
      const sessionUser: User = {
        id: session.user.id,
        email: session.user.email!,
        fullName: session.user.name || session.user.email!,
        phoneNumber: null, // Not in NextAuth session
        role: session.user.role as "USER" | "ADMIN" | "MODERATOR",
        isEmailVerified: true,
        isActive: true, // Assume active if logged in
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      // Paint from the session only when there is nothing better on screen. The
      // persisted store profile survives reloads, so re-painting the session's
      // stale JWT name on every focus would undo what the API just loaded.
      const existingProfile = useUserStore.getState().profile;
      const alreadySynced = profileSyncedFor.current === session.user.id;
      if (!alreadySynced && existingProfile?.email !== session.user.email) {
        updateFromApiUser(sessionUser);
      }
      login();

      // The API is the source of truth for the saved profile (Spec 040 §6).
      // Without this the store keeps the JWT's stale name and a null phone after
      // every reload, which made saved profile edits look like they never stuck.
      if (!alreadySynced) {
        profileSyncedFor.current = session.user.id;
        void syncProfile(sessionUser);
      }

      // Sync backend cart to frontend for authenticated users
      syncBackendCart();

      // Merge the guest's local wishlist into the account, then adopt the server
      // list as the source of truth (Spec 040 §7)
      void syncWishlist();
    } else if (status === "unauthenticated") {
      profileSyncedFor.current = null;
      logout();
      // A signed-out browser must not keep the previous user's wishlist
      clearWishlist();
    }
  }, [session, status, login, logout, updateFromApiUser, setHydrated]);

  /**
   * Load the saved profile from the API (Spec 040 §6).
   *
   * Hydrating from the NextAuth session alone was why a saved name/phone looked
   * like it "only saved in memory": the JWT keeps the name from login time and
   * carries no phone number at all, while this sync runs on every mount. Falls
   * back to the session values so the header still renders if the API is down.
   */
  const syncProfile = async (fallback: User) => {
    try {
      const response = await getUserProfile();
      if (response.success && response.data) {
        updateFromApiUser(response.data);
        return;
      }
    } catch (error) {
      console.error("[AuthSync] Profile load failed:", error);
    }
    updateFromApiUser(fallback);
  };

  /**
   * Wishlist merge on login (Spec 040 §7): the guest's locally-stored list is
   * pushed to the account first (idempotent, skips unknown/inactive products),
   * then the server list is adopted as the source of truth. On failure the local
   * list is left untouched, so nothing is lost.
   */
  const syncWishlist = async () => {
    try {
      const localIds = localWishlist.map((item) => item.id);

      if (localIds.length > 0) {
        await mergeWishlist(localIds);
      }

      const response = await getWishlist();
      if (response.success && response.data) {
        clearWishlist();
        response.data.items.forEach((item) => {
          // The wishlist consumers (WishListButton, AddToCartButton) only use
          // id/name/slug/price/image, so this partial projection is sufficient.
          addToWishlist({
            id: item.productId,
            name: item.name,
            slug: item.slug,
            price: formatRs(item.price),
            priceValue: item.price,
            image: item.image ?? "/placeholder-product.svg",
            // Wishlist cards render `images[0].url`, so the hydrated projection must
            // carry the array shape too — otherwise every server-backed item shows
            // the placeholder image (the flat `image` field is not read anywhere).
            images: [
              {
                id: item.productId,
                productId: item.productId,
                url: item.image ?? "/placeholder-product.svg",
              },
            ],
          } as unknown as Product);
        });
      }
    } catch (error) {
      console.error("[AuthSync] Wishlist sync failed:", error);
    }
  };

  const syncBackendCart = async () => {
    try {
      const response = await getCart();
      if (response.success && response.data) {
        const backendItems = response.data.items;

        // Merge strategy: keep higher quantity, preserve both item sets
        const mergeCartItems = (localItems: any[], backendItems: any[]) => {
          const merged = new Map();

          // Add local items first
          localItems.forEach((item) => {
            merged.set(item.id, {
              ...item,
              source: "local",
              needsBackendSync: true,
            });
          });

          // Merge backend items (keep higher quantity)
          backendItems.forEach((backendItem) => {
            const productId = backendItem.product.id;
            const existing = merged.get(productId);

            // Use variant price if available, otherwise product price
            const effectivePrice = backendItem.variant?.price ?? backendItem.product.price;
            const priceValue =
              typeof effectivePrice === "number"
                ? effectivePrice
                : parseFloat(String(effectivePrice));

            // Build variant label if variant exists
            let variantLabel: string | undefined;
            if (backendItem.variant) {
              // Parse attributes if they exist
              let attributes: Record<string, string> = {};
              if (backendItem.variant.attributes) {
                try {
                  attributes =
                    typeof backendItem.variant.attributes === "string"
                      ? JSON.parse(backendItem.variant.attributes)
                      : backendItem.variant.attributes;
                } catch (e) {
                  console.error("[AuthSync] Failed to parse variant attributes:", e);
                }
              }

              // Create label from attributes or use variant name
              if (Object.keys(attributes).length > 0) {
                variantLabel = Object.entries(attributes)
                  .map(([key, value]) => `${key}: ${value}`)
                  .join(", ");
              } else if (backendItem.variant.name) {
                variantLabel = backendItem.variant.name;
              }
            }

            const backendCartItem = {
              id: productId,
              slug: backendItem.product.slug,
              name: backendItem.product.name,
              price: formatRs(priceValue),
              priceValue,
              image: backendItem.product.images?.[0]?.url || "/placeholder-product.svg",
              category: backendItem.product.categories?.[0]?.category.name || "Uncategorized",
              cartItemId: backendItem.id,
              quantity: backendItem.quantity,
              variantId: backendItem.variantId,
              variantLabel,
              giftWrap: backendItem.giftWrap === true,
              giftMessage: backendItem.giftMessage ?? undefined,
              giftWrapAvailable: backendItem.product.giftWrapAvailable !== false,
            };

            if (existing) {
              // Item exists in both - keep higher quantity
              const mergedQuantity = Math.max(existing.quantity, backendItem.quantity);
              merged.set(productId, {
                ...backendCartItem,
                quantity: mergedQuantity,
                source: "merged",
                needsBackendSync: mergedQuantity !== backendItem.quantity,
              });
            } else {
              // Item only in backend
              merged.set(productId, {
                ...backendCartItem,
                source: "backend",
                needsBackendSync: false,
              });
            }
          });

          return Array.from(merged.values());
        };

        const mergedItems = mergeCartItems(localItems, backendItems);

        // Clear and repopulate with merged items
        clearCart();
        mergedItems.forEach((item) => {
          addItem(
            {
              id: item.id,
              slug: item.slug,
              name: item.name,
              price: item.price,
              priceValue: item.priceValue,
              image: item.image,
              category: item.category,
              cartItemId: item.cartItemId,
              variantId: item.variantId,
              variantLabel: item.variantLabel,
              giftWrap: item.giftWrap,
              giftMessage: item.giftMessage,
              giftWrapAvailable: item.giftWrapAvailable,
            },
            item.quantity,
          );
        });

        // Sync items that need backend update (merged or local-only)
        const itemsNeedingSync = mergedItems.filter((item) => item.needsBackendSync);
        if (itemsNeedingSync.length > 0) {
          // Import cart actions dynamically
          const { addToCart, updateCartItem } = await import("@/app/actions/cart");

          for (const item of itemsNeedingSync) {
            try {
              if (item.cartItemId) {
                // Update existing backend item with merged quantity
                await updateCartItem(item.cartItemId, { quantity: item.quantity });
              } else {
                // Add local-only item to backend
                await addToCart({
                  productId: item.id,
                  quantity: item.quantity,
                });
              }
            } catch (error) {
              console.error("[AuthSync] Failed to sync item to backend:", item.name, error);
            }
          }
        }
      }
    } catch (error) {
      console.error("[AuthSync] Failed to sync backend cart:", error);
    }
  };

  return null;
}
