"use client";

import { cartLineKey, mergeCarts, wishlistProduct } from "@/lib/cartLines";
import { cartKitKey, fromServerKit, mergeCartKits } from "@/lib/cartKits";
import { pendingAdds, settleAdd } from "@/lib/pendingAdds";
import { cartTurn } from "@/lib/accountCart";
import { purgeSavedGuestPassword } from "@/lib/savedCheckoutForm";
import { toast } from "sonner";
import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { useUserStore } from "@/store/userStore";
import { useCartStore } from "@/store/useCartStore";
import {
  addKitToCart,
  addToCart,
  getCart,
  removeCartKit,
  updateCartItem,
  updateCartKit,
} from "@/app/actions/cart";
import { getUserProfile, getWishlist, mergeWishlist } from "@/app/actions/user";
import type { CartItem } from "@/store/useCartStore";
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
  const { wishlist: localWishlist, clearWishlist, addToWishlist } = useCartStore();

  // Runs the profile fetch once per signed-in user rather than on every session
  // object change (useSession hands back a new object on focus/refetch).
  const profileSyncedFor = useRef<string | null>(null);

  useEffect(purgeSavedGuestPassword, []);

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

  /**
   * A line only the browser has goes to the account, with its gift wrap. The shopper may delete or change it while it
   * is on its way, so what the browser holds afterwards decides.
   */
  const sendLine = async (line: CartItem) => {
    const plain = { productId: line.id, variantId: line.variantId, quantity: line.quantity };
    let response = await addToCart(
      line.giftWrap ? { ...plain, giftWrap: true, giftMessage: line.giftMessage || null } : plain,
    );
    // The wrap may no longer be offered: the goods still go in
    const wrapRefused = !response.success && line.giftWrap === true;
    if (wrapRefused) response = await addToCart(plain);

    const held = response.data?.items.find(
      (item) =>
        cartLineKey({ id: item.product.id, variantId: item.variantId }) === cartLineKey(line),
    );
    if (!response.success || !held) return;

    const { items, setCartItems } = useCartStore.getState();
    const current = items.find((item) => cartLineKey(item) === cartLineKey(line));
    await settleAdd(held, line.quantity, current?.quantity ?? 0);
    if (!current) return;
    setCartItems(
      useCartStore.getState().items.map((item) =>
        cartLineKey(item) === cartLineKey(line)
          ? {
              ...item,
              cartItemId: held.id,
              ...(wrapRefused ? { giftWrap: false, giftMessage: undefined } : {}),
            }
          : item,
      ),
    );
    if (wrapRefused) toast.error(`Gift wrap is not available for ${line.name} and was removed.`);
  };

  const syncBackendCart = async () => {
    try {
      const asked = useCartStore.getState();
      const response = await getCart();
      if (response.success && response.data) {
        // Read the browser's cart now: the shopper may have changed it while we were asking
        const now = useCartStore.getState();

        // Merge strategy: keep higher quantity, preserve both item sets. Lines are product plus option.
        const mergedItems = mergeCarts(now.items, response.data.items, asked.items, pendingAdds);
        const mergedKits = mergeCartKits(now.kits, response.data.kits ?? [], asked.kits);

        // Replace the lines only: the promo code stays
        now.setCartItems(mergedItems.map(({ needsBackendSync: _sync, ...item }) => item));
        now.setCartKits(mergedKits.map(({ needsBackendSync: _sync, ...kit }) => kit));

        for (const item of mergedItems.filter((line) => line.needsBackendSync)) {
          try {
            if (item.cartItemId) {
              // Update existing backend item with merged quantity
              await updateCartItem(item.cartItemId, { quantity: item.quantity });
            } else {
              const { needsBackendSync: _sync, ...line } = item;
              await sendLine(line);
            }
          } catch (error) {
            console.error("[AuthSync] Failed to sync item to backend:", item.name, error);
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
    const held = (kit: { kitId: string; choices?: Record<string, string> }) =>
      useCartStore.getState().kits.some((k) => cartKitKey(k) === cartKitKey(kit));

    let latest: Awaited<ReturnType<typeof addKitToCart>>["data"];
    const refused = new Set<string>();
    for (const kit of merged.filter((k) => k.needsBackendSync)) {
      try {
        const res = kit.cartKitId
          ? await updateCartKit(kit.cartKitId, kit.quantity)
          : await addKitToCart({ kitId: kit.kitId, quantity: kit.quantity, choices: kit.choices });
        if (res.success && res.data) {
          latest = res.data;
          // Deleted while it was being sent: take it off the account too
          const added = res.data.kits
            ?.map(fromServerKit)
            .find((k) => cartKitKey(k) === cartKitKey(kit));
          if (added?.cartKitId && !held(kit)) {
            const removed = await removeCartKit(added.cartKitId);
            if (removed.success) latest = removed.data ?? latest;
          }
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
      // A kit deleted during the sync stays deleted
      setCartKits(latest.kits.map(fromServerKit).filter(held));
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

      // Sync backend cart to frontend for authenticated users, taking turns with a checkout restore
      void cartTurn(syncBackendCart);

      // Merge the guest's local wishlist into the account, then adopt the server
      // list as the source of truth (Spec 040 §7)
      void syncWishlist();
    } else if (status === "unauthenticated") {
      profileSyncedFor.current = null;
      // A signed-out browser must not keep the previous user's wishlist. This also runs on every page load of a guest,
      // whose own list stays on the device and joins the account at sign-in (specs 040 §7, 072 §4.13).
      if (useUserStore.getState().isLoggedIn) {
        // Logged out in another tab: take the cart as that tab left it, or this one would write its old copy back
        void useCartStore.persist.rehydrate();
        clearWishlist();
      }
      logout();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the sync functions are new on every render; listing them would sync each time
  }, [session, status, login, logout, updateFromApiUser, setHydrated]);

  return null;
}
