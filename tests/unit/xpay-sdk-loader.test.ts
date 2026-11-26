/**
 * XPay Web SDK loader (spec 041 §4.1, §8.5, S8)
 *
 * The SDK is third-party JavaScript injected into the checkout page, so the loader
 * has three jobs that matter more than the loading itself, and each is pinned here:
 *
 *  1. **S8 — the URL is allow-listed.** It arrives in our own config response, and a
 *     tampered or misconfigured response must not be able to inject arbitrary
 *     JavaScript. Anything that is not HTTPS on `js.xstak.com` must be treated as a
 *     load *failure* (falling back to COD/Bank Transfer) and — critically — the tag
 *     must never be created.
 *  2. **A hanging CDN resolves to failure.** 10 s, then `failed`; a spinner that
 *     never ends is indistinguishable from a hung payment (§8.5).
 *  3. **A late load is ignored, and a retry is a real retry.** A script that lands
 *     after the timeout must not silently flip the panel to ready, and "Retry" must
 *     not resolve instantly from a cached rejection (which would look like a dead
 *     button).
 *
 *  4. **A 200 is not a usable SDK.** The artifact has to publish `window.XPay`; a load event
 *     on its own is how a body that is not the SDK (or a build with a renamed global) ends
 *     up as an empty element box with a permanently disabled Pay Now.
 *
 * jsdom never fetches external scripts, so every case drives the injected tag's
 * `load`/`error` events explicitly — which is also how the timeout race is made
 * deterministic. Each case gets a **fresh module registry**, because the in-flight
 * promise is memoised at module scope (that memoisation is what lets concurrent
 * mounts share one tag — asserted below).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

const STAGE_URL = "https://js.xstak.com/v5/xpay-stage.js";

/** Tags the loader injected. Filtered so a stray jsdom script can never be counted. */
const injectedScripts = (): HTMLScriptElement[] =>
  Array.from(document.head.querySelectorAll("script")).filter((tag) =>
    (tag.getAttribute("src") ?? "").includes("xstak.com"),
  );

/** Fresh registry per case — `loadPromise` is module-scoped state. */
async function loadModule() {
  vi.resetModules();
  return import("@/app/(protected)/checkout/hooks/useXPaySdk");
}

beforeEach(() => {
  injectedScripts().forEach((tag) => tag.remove());
  delete (window as unknown as { XPay?: unknown }).XPay;
});

afterEach(() => {
  vi.useRealTimers();
});

describe("isAllowedXPaySdkUrl — the S8 allow-list", () => {
  it("accepts HTTPS on js.xstak.com and its subdomains", async () => {
    const { isAllowedXPaySdkUrl } = await loadModule();

    expect(isAllowedXPaySdkUrl(STAGE_URL)).toBe(true);
    expect(isAllowedXPaySdkUrl("https://cdn.js.xstak.com/v5/xpay.js")).toBe(true);
    expect(isAllowedXPaySdkUrl("https://JS.XSTAK.COM/v5/xpay.js")).toBe(true);
  });

  it("rejects anything else, including look-alike hosts and other schemes", async () => {
    const { isAllowedXPaySdkUrl } = await loadModule();

    const rejected = [
      "http://js.xstak.com/v5/xpay.js", // our own host over plain HTTP
      "https://evil.example.com/xpay.js",
      "https://js.xstak.com.evil.example.com/xpay.js", // suffix look-alike
      "https://jsxstak.com/xpay.js",
      "https://xstak.com/xpay.js", // the bare domain is not the JS host
      "javascript:alert(1)",
      "not a url",
      "",
      null,
      undefined,
    ];

    for (const url of rejected) {
      expect(isAllowedXPaySdkUrl(url)).toBe(false);
    }
  });
});

describe("useXPaySdk — the load lifecycle", () => {
  it("stays idle and injects nothing while the panel is disabled", async () => {
    const { useXPaySdk } = await loadModule();

    const { result } = renderHook(() => useXPaySdk(STAGE_URL, false));

    expect(result.current.state).toBe("idle");
    expect(result.current.ready).toBe(false);
    expect(injectedScripts()).toHaveLength(0);
  });

  it("fails — and injects nothing — for a URL that is not allow-listed (S8)", async () => {
    const { useXPaySdk } = await loadModule();

    const { result } = renderHook(() => useXPaySdk("https://evil.example.com/xpay.js", true));

    expect(result.current.state).toBe("failed");
    expect(result.current.failed).toBe(true);
    // The point of the allow-list: a tampered config cannot add a script tag at all.
    expect(injectedScripts()).toHaveLength(0);
  });

  it("fails when the config supplies no SDK URL", async () => {
    const { useXPaySdk } = await loadModule();

    const { result } = renderHook(() => useXPaySdk(null, true));

    expect(result.current.state).toBe("failed");
    expect(injectedScripts()).toHaveLength(0);
  });

  it("reaches ready when the script loads", async () => {
    const { useXPaySdk } = await loadModule();

    const { result } = renderHook(() => useXPaySdk(STAGE_URL, true));

    expect(result.current.state).toBe("loading");
    const [tag] = injectedScripts();
    expect(tag).toBeDefined();
    expect(tag.getAttribute("src")).toBe(STAGE_URL);
    expect(tag.async).toBe(true);

    await act(async () => {
      // The artefact's own side effect: it publishes the global the mount path uses.
      (window as unknown as { XPay: unknown }).XPay = function XPay() {};
      tag.dispatchEvent(new Event("load"));
    });

    expect(result.current.state).toBe("ready");
    expect(result.current.ready).toBe(true);
  });

  it("reaches failed when the script errors", async () => {
    const { useXPaySdk } = await loadModule();

    const { result } = renderHook(() => useXPaySdk(STAGE_URL, true));
    const [tag] = injectedScripts();

    await act(async () => {
      tag.dispatchEvent(new Event("error"));
    });

    expect(result.current.state).toBe("failed");
  });

  it("treats a load that never published window.XPay as a failure, not as ready", async () => {
    const { useXPaySdk } = await loadModule();

    const { result } = renderHook(() => useXPaySdk(STAGE_URL, true));
    const [tag] = injectedScripts();

    // The artifact answered 200 but published nothing we can mount with — a moved file, a
    // proxy serving HTML, a build with a renamed global. `ready` here is how the panel ends
    // up as an empty element box with a permanently disabled Pay Now, so it must be a
    // failure the customer can act on (Retry / Cash on Delivery) instead.
    await act(async () => {
      tag.dispatchEvent(new Event("load"));
    });

    expect(result.current.state).toBe("failed");
    expect(result.current.failed).toBe(true);
  });
});
describe("useXPaySdk — hanging CDN, retry, and reuse", () => {
  it("turns a hanging CDN into a failure after the 10 s budget, and ignores a late load", async () => {
    const { useXPaySdk, SDK_LOAD_TIMEOUT_MS } = await loadModule();
    vi.useFakeTimers();

    const { result } = renderHook(() => useXPaySdk(STAGE_URL, true));
    const [tag] = injectedScripts();
    expect(result.current.state).toBe("loading");

    await act(async () => {
      vi.advanceTimersByTime(SDK_LOAD_TIMEOUT_MS);
    });
    expect(result.current.state).toBe("failed");

    // §4.1: by now the panel has already sent the customer to COD/Bank Transfer, so a
    // script that finally arrives must not flip us back into an unusable ready state.
    await act(async () => {
      tag.dispatchEvent(new Event("load"));
    });
    expect(result.current.state).toBe("failed");
  });

  it("re-attempts on retryLoad instead of resolving from the cached rejection", async () => {
    const { useXPaySdk } = await loadModule();

    const { result } = renderHook(() => useXPaySdk(STAGE_URL, true));
    await act(async () => {
      injectedScripts()[0].dispatchEvent(new Event("error"));
    });
    expect(result.current.state).toBe("failed");

    act(() => {
      result.current.retryLoad();
    });

    // A cached rejected promise would have left this at `failed` immediately.
    expect(result.current.state).toBe("loading");
    const tags = injectedScripts();
    expect(tags).toHaveLength(2);

    await act(async () => {
      (window as unknown as { XPay: unknown }).XPay = function XPay() {};
      tags[1].dispatchEvent(new Event("load"));
    });
    expect(result.current.state).toBe("ready");
  });

  it("skips the injection entirely when the SDK is already on the page", async () => {
    const { useXPaySdk } = await loadModule();
    (window as unknown as { XPay: unknown }).XPay = function XPay() {};

    const { result } = renderHook(() => useXPaySdk(STAGE_URL, true));

    expect(result.current.state).toBe("ready");
    expect(injectedScripts()).toHaveLength(0);
  });

  it("shares one script tag between concurrent mounts", async () => {
    const { useXPaySdk } = await loadModule();

    const first = renderHook(() => useXPaySdk(STAGE_URL, true));
    const second = renderHook(() => useXPaySdk(STAGE_URL, true));

    expect(injectedScripts()).toHaveLength(1);

    await act(async () => {
      (window as unknown as { XPay: unknown }).XPay = function XPay() {};
      injectedScripts()[0].dispatchEvent(new Event("load"));
    });

    expect(first.result.current.state).toBe("ready");
    expect(second.result.current.state).toBe("ready");
  });
});
