"use client";

import { mergeCarts, wishlistProduct } from "@/lib/cartLines";
import { fromServerKit, mergeCartKits } from "@/lib/cartKits";
import { toast } from "sonner";
import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { useUserStore } from "@/store/userStore";
import { useCartStore } from "@/store/useCartStore";
import { addKitToCart, getCart, updateCartKit } from "@/app/actions/cart";
import { getUserProfile, getWishlist, mergeWishlist } from "@/app/actions/user";
import type { User } from "@/types/api";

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
          addToWishlist(wishlistProduct(item));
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

        // Merge strategy: keep higher quantity, preserve both item sets. Lines are product plus option.
        const mergedItems = mergeCarts(localItems, backendItems);
        // Kits the browser holds, read before the cart is cleared below (spec 054 FE 5b)
        const mergedKits = mergeCartKits(useCartStore.getState().kits, response.data.kits ?? []);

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
                // The chosen size or colour goes with it (spec 048)
                await addToCart({
                  productId: item.id,
                  variantId: item.variantId,
                  quantity: item.quantity,
                });
              }
            } catch (error) {
              console.error("[AuthSync] Failed to sync item to backend:", item.name, error);
            }
          }
        }

        await syncKits(mergedKits);
      }
    } catch (error) {
      console.error("[AuthSync] Failed to sync backend cart:", error);
    }
  };

  /**
   * Kits at sign-in (spec 054 FE 5b): the browser's kits and the account's become one list, the larger quantity of a
   * line both have. What the account does not hold yet is sent to it; a kit the account refuses (gone, short of
   * stock) is dropped with a message, because the order of a signed-in shopper is built from the account's cart and
   * a kit that only the browser knows would show a total the order cannot honour.
   */
  const syncKits = async (merged: ReturnType<typeof mergeCartKits>) => {
    const { setCartKits } = useCartStore.getState();
    // Show the merged list at once; ids and refusals follow
    setCartKits(merged.map(({ needsBackendSync: _sync, ...kit }) => kit));

    let latest: Awaited<ReturnType<typeof addKitToCart>>["data"];
    const refused = new Set<string>();
    for (const kit of merged.filter((k) => k.needsBackendSync)) {
      try {
        const res = kit.cartKitId
          ? await updateCartKit(kit.cartKitId, kit.quantity)
          : await addKitToCart({ kitId: kit.kitId, quantity: kit.quantity, choices: kit.choices });
        if (res.success && res.data) {
          latest = res.data;
        } else {
          refused.add(kit.name);
          if (!kit.cartKitId)
            toast.error(`${kit.name} is no longer available and was removed from your cart.`);
        }
      } catch (error) {
        console.error("[AuthSync] Failed to sync kit to backend:", kit.name, error);
      }
    }

    // The account's answer is the truth (it carries each line's id); without one, what was shown stays.
    const state = useCartStore.getState();
    if (latest?.kits) {
      setCartKits(latest.kits.map(fromServerKit));
    } else if (refused.size > 0) {
      setCartKits(state.kits.filter((k) => !refused.has(k.name) || k.cartKitId));
    }
  };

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
        emailVerified: true,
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the sync functions are new on every render; listing them would sync each time
  }, [session, status, login, logout, updateFromApiUser, setHydrated]);

  return null;
}
