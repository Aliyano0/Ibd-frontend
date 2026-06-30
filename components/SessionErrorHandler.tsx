"use client";

import { useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";

/**
 * Component that monitors session errors and forces logout when token refresh fails
 */
export function SessionErrorHandler() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated" && session?.error === "RefreshAccessTokenError") {
      console.error("[SessionErrorHandler] Token refresh failed, forcing logout");

      // Sign out and redirect to login
      signOut({ callbackUrl: "/login?error=SessionExpired" });
    }
  }, [session, status, router]);

  return null; // This component doesn't render anything
}
