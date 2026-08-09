"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useUserStore } from "@/store/userStore";
import { useCartStore } from "@/store/useCartStore";
import { getCart } from "@/app/actions/cart";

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
  const { items: localItems, clearCart, addItem } = useCartStore();

  useEffect(() => {
    // Mark as hydrated once NextAuth status is known (happens immediately)
    if (status !== "loading") {
      setHydrated();
    }

    // Sync store with NextAuth session
    if (status === "authenticated" && session?.user) {
      // Convert NextAuth user to store format
      // Note: phoneNumber not available in session, will be null
      updateFromApiUser({
        id: session.user.id,
        email: session.user.email!,
        fullName: session.user.name || session.user.email!,
        phoneNumber: null, // Not in NextAuth session
        role: session.user.role as "USER" | "ADMIN",
        isEmailVerified: true,
        isActive: true, // Assume active if logged in
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      login();

      // Sync backend cart to frontend for authenticated users
      syncBackendCart();
    } else if (status === "unauthenticated") {
      logout();
    }
  }, [session, status, login, logout, updateFromApiUser, setHydrated]);

  const syncBackendCart = async () => {
    try {
      const response = await getCart();
      if (response.success && response.data) {
        const backendItems = response.data.items;

        // Merge strategy: keep higher quantity, preserve both item sets
        const mergeCartItems = (localItems: any[], backendItems: any[]) => {
          const merged = new Map();

          // Add local items first
          localItems.forEach(item => {
            merged.set(item.id, {
              ...item,
              source: 'local',
              needsBackendSync: true
            });
          });

          // Merge backend items (keep higher quantity)
          backendItems.forEach(backendItem => {
            const productId = backendItem.product.id;
            const existing = merged.get(productId);

            const backendCartItem = {
              id: productId,
              slug: backendItem.product.slug,
              name: backendItem.product.name,
              price: `Rs. ${backendItem.product.price}`,
              priceValue: typeof backendItem.product.price === 'number'
                ? backendItem.product.price
                : parseFloat(String(backendItem.product.price)),
              image: backendItem.product.images?.[0]?.url || '/placeholder-product.svg',
              category: backendItem.product.categories?.[0]?.category.name || 'Uncategorized',
              cartItemId: backendItem.id,
              quantity: backendItem.quantity,
            };

            if (existing) {
              // Item exists in both - keep higher quantity
              const mergedQuantity = Math.max(existing.quantity, backendItem.quantity);
              merged.set(productId, {
                ...backendCartItem,
                quantity: mergedQuantity,
                source: 'merged',
                needsBackendSync: mergedQuantity !== backendItem.quantity,
              });
            } else {
              // Item only in backend
              merged.set(productId, {
                ...backendCartItem,
                source: 'backend',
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
          addItem({
            id: item.id,
            slug: item.slug,
            name: item.name,
            price: item.price,
            priceValue: item.priceValue,
            image: item.image,
            category: item.category,
            cartItemId: item.cartItemId,
          }, item.quantity);
        });

        // Sync items that need backend update (merged or local-only)
        const itemsNeedingSync = mergedItems.filter(item => item.needsBackendSync);
        if (itemsNeedingSync.length > 0) {
          console.log('[AuthSync] Syncing merged cart to backend:', itemsNeedingSync.length, 'items');

          // Import cart actions dynamically
          const { addToCart, updateCartItem } = await import('@/app/actions/cart');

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
              console.error('[AuthSync] Failed to sync item to backend:', item.name, error);
            }
          }
        }
      }
    } catch (error) {
      console.error('[AuthSync] Failed to sync backend cart:', error);
    }
  };

  return null;
}
