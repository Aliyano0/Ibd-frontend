"use client";

import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import { logoutUserAction } from "@/app/actions/auth-nextauth";
import { SIGN_OUT_FAILED } from "@/lib/session-signout";

/**
 * Custom hook for handling logout with NextAuth
 * Clears NextAuth session and backend cookies
 */
export function useLogout() {
  const router = useRouter();

  /** False when the shopper is still signed in */
  async function handleLogout(): Promise<boolean> {
    try {
      // Call backend logout to invalidate refresh token
      await logoutUserAction();
    } catch (error) {
      console.error("Logout error:", error); // the session is cleared below all the same
    }

    try {
      // Sign out from NextAuth (clears session)
      await signOut({ redirect: false });
    } catch (error) {
      console.error("Sign out failed:", error);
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
