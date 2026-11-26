"use client";

import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { logoutUserAction } from "@/app/actions/auth-nextauth";

/**
 * Custom hook for handling logout with NextAuth
 * Clears NextAuth session and backend cookies
 */
export function useLogout() {
  const router = useRouter();

  async function handleLogout() {
    try {
      // Call backend logout to invalidate refresh token
      await logoutUserAction();

      // Sign out from NextAuth (clears session)
      await signOut({ redirect: false });

      // Redirect to home
      router.push("/");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      // Even on error, clear NextAuth session
      await signOut({ redirect: false });
      router.push("/");
      router.refresh();
    }
  }

  return handleLogout;
}
