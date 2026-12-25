"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { __NEXTAUTH, SessionProvider as NextAuthSessionProvider } from "next-auth/react";

/** Less than the 10 minutes after which an access token is renewed */
const RENEW_MS = 4 * 60_000;

/**
 * next-auth's provider, asking the server for the session once instead of twice (spec 072 §4.5).
 *
 * After each check next-auth tells the other tabs, on a new `BroadcastChannel`, so this tab hears its own message and
 * checks again. A second session object also makes `AuthSync` load the cart and wishlist twice. A check sends exactly
 * one message, so one message is skipped per check made here; a sign-in or sign-out in another tab still counts.
 *
 * Somebody working in the admin area for long stays on one page, and nothing saved a renewed access token there: every
 * call to the backend fetched its own. A click or key press now does, at most every 4 minutes (spec 072 §4.15). A
 * forgotten tab asks nothing, so it does not keep the database awake.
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

  const inAdmin = usePathname().startsWith("/admin");
  useEffect(() => {
    if (!inAdmin) return;
    let last = Date.now();
    const renew = () => {
      if (Date.now() - last < RENEW_MS) return;
      last = Date.now();
      void __NEXTAUTH._getSession({ event: "poll" });
    };
    const events = ["pointerdown", "keydown"] as const;
    for (const event of events) window.addEventListener(event, renew, { passive: true });
    return () => {
      for (const event of events) window.removeEventListener(event, renew);
    };
  }, [inAdmin]);

  return <NextAuthSessionProvider>{children}</NextAuthSessionProvider>;
}
