"use client";

import { useEffect, useRef } from "react";
import { __NEXTAUTH, SessionProvider as NextAuthSessionProvider } from "next-auth/react";

/**
 * next-auth's provider, asking the server for the session once instead of twice (spec 072 §4.5).
 *
 * After each check next-auth tells the other tabs, on a new `BroadcastChannel`, so this tab hears its own message and
 * checks again. A second session object also makes `AuthSync` load the cart and wishlist twice. A check sends exactly
 * one message, so one message is skipped per check made here; a sign-in or sign-out in another tab still counts.
 */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const ownMessages = useRef(0);

  // Runs after the effects of next-auth's provider below, which has set `_getSession` and started the first check
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const check = __NEXTAUTH._getSession;
    ownMessages.current += 1;

    __NEXTAUTH._getSession = (params) => {
      if (params?.event === "storage") {
        if (ownMessages.current > 0) {
          ownMessages.current -= 1;
          return;
        }
      } else if (__NEXTAUTH._session !== null) {
        // Back to the tab: next-auth asks the server, unless it knows nobody is signed in
        ownMessages.current += 1;
      }
      return check(params);
    };
  }, []);

  return <NextAuthSessionProvider>{children}</NextAuthSessionProvider>;
}
