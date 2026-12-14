"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { quoteBasket } from "@/app/actions/quote";
import { useCartStore, type CartItem, type CartKit } from "@/store/useCartStore";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { usePricedSubtotal } from "@/store/usePricedSubtotal";
import { useGiftWrapTotals } from "@/hooks/useGiftWrapTotals";
import { getRateLimitMessage } from "@/lib/errors";
import { cartKitKey } from "@/lib/cartKits";
import { quoteDestination, type DeliveryRegion } from "@/lib/deliveryRegions";
import {
  QUOTE_FAILED_MESSAGE,
  appliedPromoCode,
  buildQuoteRequest,
  itemsKey,
  quoteKey,
  resolveTotals,
  type PricingView,
} from "@/lib/basketQuote";
import type { ShippingMethod } from "@/types/api";
import type { BasketQuote, QuoteLine, QuoteRequest, QuoteUnavailable } from "@/types/quote";
import type { QuoteKit } from "@/types/kits";

/**
 * The cart's prices, from the server's quote (frontend spec 054 FE 4b).
 *
 * Cart and checkout use this instead of adding up the prices stored on each line, so a sale, a quantity deal,
 * spend and save and a promo code are always the ones the order will charge. Rules:
 * - **Debounced.** Every call costs Vercel CPU time and counts against the quote rate limit, so a change waits
 *   {@link DEBOUNCE_MS} for the next one. Applying a code is answered at once.
 * - **One answer at a time.** A slow answer to an old cart never overwrites a newer one.
 * - **Reused for {@link REUSE_MS}.** Cart then checkout, with nothing changed, asks the server once.
 * - **Failure** (owner decision, 2026-12-03): the summary shows regular prices and `status` is "error"; checkout
 *   must not place the order until a quote succeeds (`status === "ready"`).
 * - A code the server says is invalid is dropped from the cart (so it is not asked again and again) and its
 *   message is kept in `promoMessage`. A code that loses to spend and save stays (`quote.promo.status === "beaten"`).
 */

export const DEBOUNCE_MS = 450;
export const REUSE_MS = 20_000;

export type PricingStatus = "idle" | "loading" | "ready" | "error";

/** The last good answer, shared by every user of the hook: cart then checkout ask the server once. */
let recent: { key: string; at: number; quote: BasketQuote } | null = null;

/** Forget the shared answer (tests, and when the cart is emptied by an order). */
export function resetRecentQuote() {
  recent = null;
}

const sameOption = (a: string | null | undefined, b: string | null | undefined) =>
  (a ?? null) === (b ?? null);

export interface CartPricing {
  status: PricingStatus;
  /** Why the last quote failed (shown with the retry button); null otherwise */
  error: string | null;
  retry: () => void;
  /**
   * Quote again right now, ignoring the debounce and the shared answer. Used just before an order is placed.
   * Resolves to null when the quote failed or a newer cart change superseded it.
   */
  refreshNow: () => Promise<BasketQuote | null>;
  /** The server's answer. While a newer one is on the way it is the previous one; null on failure. */
  quote: BasketQuote | null;
  /** The quote is for the cart exactly as it stands (same lines, quantities, code and delivery method) */
  isCurrent: boolean;
  /** An answer is showing but a newer one is on the way */
  updating: boolean;
  view: PricingView;
  /** Delivery is priced by region and no province is chosen: the total is goods only (spec 060) */
  deliveryPending: boolean;
  /** The priced line for this cart line, while the quote still matches its quantity */
  lineFor: (item: CartItem) => QuoteLine | undefined;
  /** Why the server left this cart line out (gone or switched off), if it did */
  unavailableFor: (item: CartItem) => QuoteUnavailable | undefined;
  /** The priced kit line for this cart kit, while the quote still matches its quantity (spec 054 FE 5b) */
  kitFor: (kit: CartKit) => QuoteKit | undefined;
  /** Some line was left out because the product or option is gone, or a kit cannot be bought as it stands (a missing size or colour is handled elsewhere) */
  hasUnavailable: boolean;
  /** The code the shopper entered (it may not be valid or used: see `quote.promo`) */
  promoCode: string | null;
  /** The code the server applied; null when none, invalid or beaten */
  appliedCode: string | null;
  /** Why the last code entered was refused */
  promoMessage: string | null;
  /** A code was just entered and its answer has not come yet */
  applying: boolean;
  applyPromo: (code: string) => void;
  removePromo: () => void;
}

export function useCartPricing({
  shippingMethod,
  region = null,
  deliveryPending = false,
  enabled = true,
}: {
  shippingMethod: ShippingMethod | null | undefined;
  /** The region of the delivery address, once its province is chosen */
  region?: DeliveryRegion | null;
  /** Delivery cannot be priced yet: prices go by region and no province is chosen */
  deliveryPending?: boolean;
  /** False until the cart has loaded from storage */
  enabled?: boolean;
}): CartPricing {
  const { items, kits, promoCode, subtotal, setPromoCode, clearPromoCode } = useCartStore();
  const { features } = useStoreSettings();
  const { giftWrapTotal: localGiftWrapTotal } = useGiftWrapTotals();
  const shippingMethodId = shippingMethod?.id ?? null;

  const request: QuoteRequest = useMemo(
    () =>
      buildQuoteRequest(items, {
        promoCode,
        shippingMethodId,
        destination: quoteDestination(region),
        giftWrapEnabled: features.giftWrap,
        kits,
      }),
    [items, kits, promoCode, shippingMethodId, region, features.giftWrap],
  );
  const key = useMemo(() => quoteKey(request), [request]);

  const [result, setResult] = useState<{ key: string; quote: BasketQuote } | null>(null);
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);

  const sequence = useRef(0);
  const answerAtOnce = useRef(false);
  // The request to send when the timer fires. The effect below depends on the key (what the request says), not on
  // the request object, so a store that hands out a new array each render cannot restart the timer forever.
  const latestRequest = useRef(request);
  useEffect(() => {
    latestRequest.current = request;
  });

  const settle = useCallback(
    (sent: QuoteRequest, sentKey: string, quote: BasketQuote) => {
      // Share the goods price, so the site header and the checkout gate show the same number as this page
      usePricedSubtotal.getState().set(
        itemsKey(
          sent.items.map((i) => ({
            id: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
          sent.kits,
        ),
        quote.totals.subtotal,
      );
      // A code the server refuses is dropped, not asked again with every cart change (each wrong code uses up
      // one of the shopper's 10 tries). Only when it is still the code in the cart.
      if (
        quote.promo.status === "invalid" &&
        sent.promoCode &&
        useCartStore.getState().promoCode === sent.promoCode
      ) {
        // The server priced this basket without the code, so the answer is also the answer for the cart once the
        // code is gone: keep it instead of asking again for the same basket.
        const withoutCode: BasketQuote = { ...quote, promo: { status: "none" } };
        const withoutCodeKey = quoteKey({ ...sent, promoCode: undefined });
        recent = { key: withoutCodeKey, at: Date.now(), quote: withoutCode };
        setResult({ key: withoutCodeKey, quote: withoutCode });
        setFailure(null);
        clearPromoCode();
        setPromoMessage(quote.promo.message);
        return;
      }
      setResult((prev) =>
        prev?.key === sentKey && prev.quote === quote ? prev : { key: sentKey, quote },
      );
      setFailure(null);
    },
    [clearPromoCode],
  );

  const run = useCallback(
    async (sent: QuoteRequest, sentKey: string, force: boolean): Promise<BasketQuote | null> => {
      const id = ++sequence.current;

      if (!force && recent && recent.key === sentKey && Date.now() - recent.at < REUSE_MS) {
        settle(sent, sentKey, recent.quote);
        return recent.quote;
      }

      let response: Awaited<ReturnType<typeof quoteBasket>>;
      try {
        response = await quoteBasket(sent);
      } catch {
        if (id !== sequence.current) return null;
        setFailure({ key: sentKey, message: QUOTE_FAILED_MESSAGE });
        return null;
      }
      // A newer request started meanwhile: its answer is the one that counts.
      if (id !== sequence.current) return null;

      const quote = response.success ? response.data?.quote : undefined;
      if (!quote) {
        setFailure({
          key: sentKey,
          message:
            response.error?.code === "RATE_LIMIT_EXCEEDED"
              ? getRateLimitMessage(response.error.details)
              : QUOTE_FAILED_MESSAGE,
        });
        return null;
      }

      recent = { key: sentKey, at: Date.now(), quote };
      settle(sent, sentKey, quote);
      return quote;
    },
    [settle],
  );

  const hasLines = enabled && (items.length > 0 || kits.length > 0);

  useEffect(() => {
    if (!hasLines) return;
    const delay = answerAtOnce.current ? 0 : DEBOUNCE_MS;
    answerAtOnce.current = false;
    const timer = setTimeout(() => {
      void run(latestRequest.current, key, false);
    }, delay);
    return () => clearTimeout(timer);
  }, [hasLines, key, attempt, run]);

  const isCurrent = hasLines && result?.key === key;
  const failed = hasLines && !isCurrent && failure?.key === key ? failure : null;
  const status: PricingStatus = !hasLines
    ? "idle"
    : isCurrent
      ? "ready"
      : failed
        ? "error"
        : "loading";
  const quote = hasLines && !failed ? (result?.quote ?? null) : null;

  const retry = useCallback(() => {
    setFailure(null);
    setAttempt((n) => n + 1);
  }, []);

  const refreshNow = useCallback(() => run(latestRequest.current, key, true), [run, key]);

  const applyPromo = useCallback(
    (code: string) => {
      const clean = code.trim().toUpperCase();
      if (!clean) return;
      setPromoMessage(null);
      answerAtOnce.current = true;
      setPromoCode(clean);
    },
    [setPromoCode],
  );

  const removePromo = useCallback(() => {
    clearPromoCode();
    setPromoMessage(null);
  }, [clearPromoCode]);

  const lineFor = useCallback(
    (item: CartItem) =>
      quote?.lines.find(
        (l) =>
          l.productId === item.id &&
          sameOption(l.variantId, item.variantId) &&
          l.quantity === item.quantity,
      ),
    [quote],
  );

  const kitFor = useCallback(
    (kit: CartKit) => {
      const index = kits.findIndex((k) => cartKitKey(k) === cartKitKey(kit));
      return quote?.kits.find(
        (q) => q.index === index && q.kitId === kit.kitId && q.quantity === kit.quantity,
      );
    },
    [quote, kits],
  );

  const unavailableFor = useCallback(
    (item: CartItem) =>
      quote?.unavailable.find(
        (u) => u.productId === item.id && sameOption(u.variantId, item.variantId),
      ),
    [quote],
  );

  const view = resolveTotals({
    quote,
    localSubtotal: subtotal(),
    localGiftWrapTotal,
    shippingMethod,
    stale: !isCurrent,
  });

  const appliedCode = appliedPromoCode(quote);

  return {
    status,
    error: failed?.message ?? null,
    retry,
    refreshNow,
    quote,
    isCurrent,
    updating: status === "loading" && quote !== null,
    view,
    deliveryPending,
    lineFor,
    unavailableFor,
    kitFor,
    hasUnavailable:
      !!quote?.unavailable.some((u) => u.reason !== "OPTION_REQUIRED") ||
      !!quote?.kits.some((k) => k.issues.length > 0),
    promoCode,
    appliedCode,
    promoMessage,
    applying: status === "loading" && !!promoCode && appliedCode !== promoCode,
    applyPromo,
    removePromo,
  };
}
