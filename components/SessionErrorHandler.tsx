"use client";

import { useEffect, useRef } from "react";
import { useSession, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import { isRevokedSession } from "@/lib/errors";
import { sessionEndedLoginUrl } from "@/lib/session-signout";

/**
 * Component that monitors session errors and forces logout when token refresh fails
 * or the backend has revoked the session (spec 050 §1).
 */
export function SessionErrorHandler() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;

    const ended = isRevokedSession(session?.error);
    // Already on the login page: the banner there is the message. Calling
    // signOut again would redirect to itself and loop.
    if (status !== "authenticated" || !ended || pathname.startsWith("/login")) return;

    handled.current = true;
    console.error("[SessionErrorHandler] Session ended, signing out");

    // `sessionEndedLoginUrl` keeps the current page as the return address, so a
    // customer who was checking out lands back there after signing in.
    signOut({ callbackUrl: sessionEndedLoginUrl(pathname) }).catch((error: unknown) => {
      console.error("[SessionErrorHandler] Sign out failed:", error);
      handled.current = false; // tried again when the session is next read
    });
  }, [session, status, pathname]);

  return null; // This component doesn't render anything
}
