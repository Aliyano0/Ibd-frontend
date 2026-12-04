/**
 * Lazy, config-driven XPay Web SDK v5 loader (spec 041 §4.1).
 *
 * The SDK is loaded **only when the customer reaches the payment panel** — never
 * on checkout mount and never site-wide. That keeps third-party JavaScript off
 * every other page, and it means a `js.xstak.com` outage can never affect
 * browsing, the cart, or COD/Bank-Transfer checkout (§8.5).
 *
 * Three properties matter more than the loading itself:
 *
 *  1. **A hanging CDN resolves to failure.** A hard 10 s timeout means we always
 *     reach `failed`, never "stuck loading forever" — a spinner that never ends is
 *     indistinguishable from a hung payment.
 *  2. **A late load is ignored.** If the script arrives after the timeout we do not
 *     flip to `ready`: by then the panel has already told the customer to use
 *     another method, and silently switching into a half-initialised state would
 *     contradict that.
 *  3. **The failure is not cached for the session.** The module-level promise is
 *     cleared on retry, so "Retry" genuinely re-attempts (§8.5).
 *
 * …and a fourth, learned from a live defect: **a 200 is not a usable SDK.** A script
 * that loads without publishing `window.XPay` (a moved artifact, a proxy returning HTML
 * with a 200, a truncated body) would otherwise leave the panel at `ready` while the
 * mount finds no constructor — an empty element box with a permanently disabled Pay Now.
 * The global is therefore part of the success condition, and its absence is `failed`
 * (Retry / Cash on Delivery), not `ready`.
 */

"use client";

import { useCallback, useEffect, useState } from "react";

export type XPaySdkState = "idle" | "loading" | "ready" | "failed";

/** §4.1: 10 s. Long enough for a slow mobile connection, short enough to be honest. */
export const SDK_LOAD_TIMEOUT_MS = 10_000;

/**
 * **S8** — the script URL comes from our own config endpoint, but a tampered or
 * misconfigured response must not be able to inject arbitrary JavaScript into the
 * checkout page. Only HTTPS on `js.xstak.com` (or a subdomain of it) is accepted;
 * anything else is treated as a load failure, which falls back to COD/Bank
 * Transfer rather than trying to run it.
 */
export function isAllowedXPaySdkUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    return host === "js.xstak.com" || host.endsWith(".js.xstak.com");
  } catch {
    return false;
  }
}

/** In-flight / completed load, shared so concurrent mounts inject one script tag. */
let loadPromise: Promise<void> | null = null;
let loadPromiseUrl: string | null = null;

function loadXPayScript(url: string): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("sdk_no_window"));
  if (window.XPay) return Promise.resolve();

  if (loadPromise && loadPromiseUrl === url) return loadPromise;

  loadPromiseUrl = url;
  loadPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.async = true;

    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error("sdk_timeout"));
    }, SDK_LOAD_TIMEOUT_MS);

    script.onload = () => {
      // A load that lands after the timeout is deliberately ignored (§4.1).
      if (settled) return;

      // The artifact must actually publish the global the mount path uses. Trusting the
      // `load` event alone is how a 200 that contains something else (or a build with a
      // renamed global) ends up as an empty element box with a dead Pay Now.
      if (!window.XPay) {
        settled = true;
        clearTimeout(timer);
        reject(new Error("sdk_global_missing"));
        return;
      }

      settled = true;
      clearTimeout(timer);
      resolve();
    };

    script.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error("sdk_error"));
    };

    // The tag is intentionally never removed: other mounts reuse `window.XPay`.
    document.head.appendChild(script);
  });

  return loadPromise;
}

export function useXPaySdk(sdkUrl: string | null | undefined, enabled: boolean) {
  const allowed = isAllowedXPaySdkUrl(sdkUrl);
  const [state, setState] = useState<XPaySdkState>(() =>
    typeof window !== "undefined" && window.XPay ? "ready" : "idle",
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- follows the script loader: nothing is loading while disabled
      setState("idle");
      return;
    }

    // An un-allow-listed URL is a failure, not a load: never inject it (S8).
    if (!sdkUrl || !allowed) {
      setState("failed");
      return;
    }

    if (window.XPay) {
      setState("ready");
      return;
    }

    let cancelled = false;
    setState("loading");

    loadXPayScript(sdkUrl)
      .then(() => {
        if (!cancelled) setState("ready");
      })
      .catch(() => {
        if (!cancelled) setState("failed");
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, sdkUrl, allowed, attempt]);

  const retryLoad = useCallback(() => {
    // Drop the cached rejected promise; otherwise a retry would resolve instantly
    // from the old failure and the button would appear to do nothing (§8.5).
    loadPromise = null;
    loadPromiseUrl = null;
    setAttempt((n) => n + 1);
  }, []);

  return { state, ready: state === "ready", failed: state === "failed", retryLoad };
}
