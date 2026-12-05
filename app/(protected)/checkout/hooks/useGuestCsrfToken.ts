"use client";

import { useEffect, useState } from "react";
import { getCSRFTokenPair } from "@/app/actions/csrf";
import { logger } from "../utils/logger";

const REFRESH_MS = 50 * 60 * 1000; // before the 60-minute expiry
const FIRST_RETRY_MS = 5_000;
const LAST_RETRY_MS = 60_000;

/**
 * The CSRF pair a guest's order and saved checkout need. Fetched through a server action: the storefront does not call
 * the backend from the browser (see lib/csrf.ts). A fetch that fails is tried again, sooner at first and as soon as
 * the browser says it is back online, so a short outage while checkout opens does not leave the order unplaceable.
 */
export function useGuestCsrfToken(needed: boolean) {
  const [pair, setPair] = useState<{ token: string; signature: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!needed) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let retryIn = FIRST_RETRY_MS;

    const load = async () => {
      const result = await getCSRFTokenPair().catch(() => null);
      if (stopped) return;
      setLoading(false);
      clearTimeout(timer);
      if (result) {
        setPair(result);
        retryIn = FIRST_RETRY_MS;
        timer = setTimeout(load, REFRESH_MS);
        logger.debug("CSRF token and signature fetched for guest checkout");
      } else {
        logger.warn("Failed to fetch CSRF token");
        timer = setTimeout(load, retryIn);
        retryIn = Math.min(retryIn * 2, LAST_RETRY_MS);
      }
    };

    const onOnline = () => void load();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- starts the token request; the flag belongs to it
    setLoading(true);
    void load();
    window.addEventListener("online", onOnline);

    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("online", onOnline);
    };
  }, [needed]);

  return { token: pair?.token ?? null, signature: pair?.signature ?? null, loading };
}
