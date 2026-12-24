"use client";

import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import { logoutUserAction } from "@/app/actions/auth-nextauth";
import { saveCartBeforeLogout } from "@/lib/accountCart";
import { SIGN_OUT_FAILED } from "@/lib/session-signout";
import { useCartStore } from "@/store/useCartStore";

/**
 * Custom hook for handling logout with NextAuth
 * Clears NextAuth session, backend cookies and this device's copy of the cart
 */
export function useLogout() {
  const router = useRouter();

  /** False when the shopper is still signed in */
  async function handleLogout(): Promise<boolean> {
    try {
      await saveCartBeforeLogout();
    } catch (error) {
      console.error("Saving the cart before logout failed:", error);
    }

    try {
      // Call backend logout to invalidate refresh token
      await logoutUserAction();
    } catch (error) {
      console.error("Logout error:", error); // the session is cleared below all the same
    }

    // The account keeps its cart; this device may be shared. Emptied before the sign-out is announced, so that other
    // open tabs find it empty (spec 072 §4.14).
    const { items, kits, promoCode, clearCart } = useCartStore.getState();
    clearCart();

    try {
      // Sign out from NextAuth (clears session)
      await signOut({ redirect: false });
    } catch (error) {
      console.error("Sign out failed:", error);
      useCartStore.setState({ items, kits, promoCode }); // still signed in: the cart stays
      toast.error(SIGN_OUT_FAILED);
      return false;
    }

    // Redirect to home
    router.push("/");
    router.refresh();
    return true;
  }

  return handleLogout;
}
