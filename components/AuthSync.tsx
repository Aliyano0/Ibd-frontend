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

        // Clear local cart and sync with backend cart
        clearCart();
        backendItems.forEach((item) => {
          addItem({
            id: item.product.id,
            slug: item.product.slug,
            name: item.product.name,
            price: `Rs. ${item.product.price}`,
            priceValue: typeof item.product.price === 'number'
              ? item.product.price
              : parseFloat(String(item.product.price)),
            image: item.product.images?.[0]?.url || '/placeholder-product.svg',
            category: item.product.categories?.[0]?.category.name || 'Uncategorized',
            cartItemId: item.id, // Store backend cart item ID
          }, item.quantity);
        });
      }
    } catch (error) {
      console.error('[AuthSync] Failed to sync backend cart:', error);
    }
  };

  return null;
}
