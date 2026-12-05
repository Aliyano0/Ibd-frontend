"use client";

import { signOut } from "next-auth/react";

/**
 * Spec 050 §1 — one clean sign-out when the backend ends a session.
 *
 * The backend revokes a session on log-out-everywhere, password reset, password
 * change, role change and deactivation (backend spec 053 §3). The storefront must
 * not retry such a request as a guest, and must not loop: it shows one message on
 * the login page and asks for a new sign-in.
 */

export const SESSION_ENDED_MESSAGE = "Your session has ended. Please sign in again to continue.";

export const SIGN_OUT_FAILED = "We could not sign you out. Check your connection and try again.";

/** Login URL that shows the session-ended banner and remembers where to return. */
export function sessionEndedLoginUrl(returnTo?: string): string {
  const params = new URLSearchParams({ error: "SessionExpired" });
  if (returnTo && !returnTo.startsWith("/login")) params.set("callbackUrl", returnTo);
  return `/login?${params.toString()}`;
}

/** Sign out through Auth.js, then land on the login page with the message. */
export function signOutSessionEnded(returnTo?: string): void {
  signOut({ callbackUrl: sessionEndedLoginUrl(returnTo) }).catch((error: unknown) => {
    console.error("Sign out failed:", error); // the caller has already said the session ended
  });
}
