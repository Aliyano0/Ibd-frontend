"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { quoteManualOrder } from "@/app/actions/manualOrders";
import { getRateLimitMessage } from "@/lib/errors";
import { quoteKey } from "@/lib/basketQuote";
import type { BasketQuote, QuoteRequest } from "@/types/quote";

/**
 * The staff quote for the manual-order form (frontend spec 054 FE 5c). The same rules as the cart's hook
 * (`useCartPricing`): a change waits {@link MANUAL_QUOTE_DEBOUNCE_MS} for the next one (each call costs server time and
 * counts against the quote rate limit), an answer to an older form never replaces a newer one, and a failure leaves
 * `status` at "error" so the form cannot save until a quote succeeds.
 */
export const MANUAL_QUOTE_DEBOUNCE_MS = 450;
export const MANUAL_QUOTE_FAILED = "Could not price the order. Check the connection and retry.";

export type ManualQuoteStatus = "idle" | "loading" | "ready" | "error";

export interface ManualQuote {
  status: ManualQuoteStatus;
  /** Why the last quote failed; null otherwise */
  error: string | null;
  /** The server's answer for the form as it stands; null while a new one is on the way, or on failure */
  quote: BasketQuote | null;
  retry: () => void;
  /** Quote again at once (after the server said the total changed). Resolves to null on failure. */
  refreshNow: () => Promise<BasketQuote | null>;
}

export function useManualQuote(request: QuoteRequest | null): ManualQuote {
  const key = request ? quoteKey(request) : null;
  const [result, setResult] = useState<{ key: string; quote: BasketQuote } | null>(null);
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const sequence = useRef(0);

  // The request to send when the timer fires; the effect depends on the key, not the object, so a form that builds
  // a new request object on every render cannot restart the timer forever.
  const latest = useRef(request);
  useEffect(() => {
    latest.current = request;
  });

  const run = useCallback(async (sent: QuoteRequest, sentKey: string) => {
    const id = ++sequence.current;
    let response: Awaited<ReturnType<typeof quoteManualOrder>>;
    try {
      response = await quoteManualOrder(sent);
    } catch {
      if (id === sequence.current) setFailure({ key: sentKey, message: MANUAL_QUOTE_FAILED });
      return null;
    }
    if (id !== sequence.current) return null;
    const quote = response.success ? response.data?.quote : undefined;
    if (!quote) {
      setFailure({
        key: sentKey,
        message:
          response.error?.code === "RATE_LIMIT_EXCEEDED"
            ? getRateLimitMessage(response.error.details)
            : response.message || MANUAL_QUOTE_FAILED,
      });
      return null;
    }
    setResult({ key: sentKey, quote });
    setFailure(null);
    return quote;
  }, []);

  useEffect(() => {
    if (!key || !latest.current) return;
    const timer = setTimeout(() => {
      if (latest.current) void run(latest.current, key);
    }, MANUAL_QUOTE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [key, attempt, run]);

  const isCurrent = key !== null && result?.key === key;
  const failed = key !== null && !isCurrent && failure?.key === key ? failure : null;
  const status: ManualQuoteStatus =
    key === null ? "idle" : isCurrent ? "ready" : failed ? "error" : "loading";

  const retry = useCallback(() => {
    setFailure(null);
    setAttempt((n) => n + 1);
  }, []);

  const refreshNow = useCallback(async () => {
    if (!key || !latest.current) return null;
    return run(latest.current, key);
  }, [key, run]);

  return {
    status,
    error: failed?.message ?? null,
    quote: isCurrent ? (result?.quote ?? null) : null,
    retry,
    refreshNow,
  };
}
