/**
 * XPay element mount + readiness interpretation (spec 041 §4.2, §4.6, §3.4, S1/S2)
 *
 * This component is where third-party JS meets our checkout, and the two things it
 * must never do are both about *imperative* behaviour that a re-render can break:
 *
 *  - **It must not re-mount on a parent re-render.** Re-mounting clears the iframe,
 *    which erases card details the customer is mid-way through typing. The readiness
 *    callback is therefore held in a ref, and a parent that passes a fresh callback
 *    identity must not cost anyone a half-typed card number.
 *  - **It must re-mount when the method toggle changes** (§4.6): `paymentMethods` is
 *    an element option, so Card ↔ JazzCash is a re-mount by design — and the old
 *    element has to be torn out of the container first, or the previous iframe stays
 *    on screen behind the new one.
 *
 * It is also the only place credentials are passed to the SDK, so this file asserts
 * the S1/S2 rule directly: the constructor receives **publishable credentials and
 * nothing else**. The API signature secret is server-side and must never appear in a
 * client call, even if a future SDK started accepting it.
 *
 * …and it is where the **iframe handshake** is pinned, because that is what broke in
 * production: `element()` options are merged into the message the SDK `postMessage`s into
 * its own iframe, so the `onReady` callback we used to pass made that message uncloneable
 * (`DataCloneError`). The element never initialised, the SDK's skeleton overlay shimmered
 * over an empty box and Pay Now stayed disabled — for every customer, on every device. The
 * v5 artefact has no element-level `onReady` at all; readiness is the iframe's
 * `xpay-ready`/`iframeLoaded` message, so that is what `FakeXPay` and the cases below
 * reproduce, provenance checks included.
 *
 * `interpretReadinessEvent` is covered here too: that message carries no documented validity
 * flag, so the code accepts the plausible ones and falls back to the message itself as the
 * signal (FE-Q4, answered from the artefact rather than guessed). The `null` return exists
 * so the real shape can be logged.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act } from "@testing-library/react";
import { renderWithProviders } from "@/tests/utils";
import {
  XPayElementMount,
  XPAY_ELEMENT_CONTAINER_ID,
  XPAY_ELEMENT_READY_BUDGET_MS,
  XPAY_IFRAME_ORIGIN,
  interpretReadinessEvent,
} from "@/app/(protected)/checkout/components/XPayElementMount";
import type { XPayInstance, XPayReadinessEvent } from "@/types/xpay";

/** What the fake SDK recorded, so the imperative calls can be asserted on. */
interface ElementCall {
  selector: string;
  options: Record<string, unknown> | undefined;
  /** Container contents *before* this call — how the teardown is observed. */
  htmlBefore: string;
}

const ctorArgs: Array<Record<string, unknown>> = [];
const elementCalls: ElementCall[] = [];

/**
 * Stand-in for `window.XPay`.
 *
 * Deliberately not a *convenient* stub: it reproduces the two behaviours of the real v5
 * artefact this component got wrong, so the suite fails for the same reason the browser did.
 *
 *  - `element()` merges the options into the object the SDK `postMessage`s into its own
 *    iframe (`{ event: 'xpay-init', config: { ...options } }`), and `postMessage` is a
 *    **structured clone**. A function in the options therefore throws `DataCloneError`,
 *    exactly as it did in production — where it left the SDK's skeleton shimmering over an
 *    empty box. Here it fails the case that made the call.
 *  - The iframe it injects carries the `contentWindow` the readiness message's provenance
 *    check compares against, just like the one the SDK creates.
 */
class FakeXPay {
  constructor(options: Record<string, unknown>) {
    ctorArgs.push(options);
  }

  element(selector: string, options?: Record<string, unknown>) {
    const container = document.querySelector(selector);
    elementCalls.push({ selector, options, htmlBefore: container?.innerHTML ?? "" });

    // The SDK's own handshake, which is where the callback used to blow up.
    structuredClone({ event: "xpay-init", config: { ...(options ?? {}), domNode: selector } });

    // Stand in for the iframe the real SDK injects, so teardown is observable.
    if (container) {
      const frame = document.createElement("iframe");
      frame.setAttribute("data-testid", "xpay-iframe");
      frame.setAttribute("src", "https://js.xstak.com/v5/core-stage/index.html");
      // jsdom does not always spin up a browsing context for a cross-origin `src`, and the
      // provenance check needs something to compare the message's source against.
      if (!frame.contentWindow) {
        Object.defineProperty(frame, "contentWindow", { value: {}, configurable: true });
      }
      container.innerHTML = "";
      container.append(frame);
    }

    return this;
  }

  confirmPayment() {
    return Promise.resolve({ error: false, message: "ok" });
  }
}

/** The iframe the fake mounted — what a believable readiness message must come from. */
const mountedFrame = () =>
  document.querySelector('[data-testid="xpay-iframe"]') as HTMLIFrameElement | null;

const container = () => document.getElementById(XPAY_ELEMENT_CONTAINER_ID);

interface MountProps {
  sdkReady: boolean;
  publishableKey: string;
  accountId: string;
  method: "card" | "jazzcash";
  onReadiness: (ready: boolean) => void;
  instanceRef?: React.MutableRefObject<XPayInstance | null>;
  attempt?: number;
  onUnavailable?: () => void;
}

function renderMount(overrides: Partial<MountProps> = {}) {
  const onReadiness = vi.fn();
  const instanceRef: React.MutableRefObject<XPayInstance | null> = { current: null };

  const view = renderWithProviders(
    <XPayElementMount
      sdkReady
      publishableKey="pk_test_publishable"
      accountId="acct_1"
      method="card"
      onReadiness={onReadiness}
      instanceRef={instanceRef}
      {...overrides}
    />,
  );

  return { ...view, onReadiness, instanceRef };
}

/**
 * Fire the signal the element's iframe posts when the form inside it is usable — the very
 * message the SDK removes its skeleton overlay on, and the only readiness signal v5 has.
 *
 * The previous helper called `options.onReady(...)`, which cannot work for two separate
 * reasons: the artefact never calls an element-level `onReady`, and a function in those
 * options cannot even survive the `postMessage` the options travel in.
 */
const fireElementReady = (data: Record<string, unknown> = {}) => {
  window.dispatchEvent(
    new MessageEvent("message", {
      origin: XPAY_IFRAME_ORIGIN,
      source: (mountedFrame()?.contentWindow ?? null) as MessageEventSource | null,
      data: { event: "xpay-ready", domNode: `#${XPAY_ELEMENT_CONTAINER_ID}`, ...data },
    }),
  );
};

beforeEach(() => {
  ctorArgs.length = 0;
  elementCalls.length = 0;
  (window as unknown as { XPay: unknown }).XPay = FakeXPay;
});

afterEach(() => {
  vi.useRealTimers();
  delete (window as unknown as { xpayIsReady?: unknown }).xpayIsReady;
});
describe("interpretReadinessEvent — tolerating an unconfirmed payload (FE-Q4)", () => {
  it("reads every plausible boolean flag", () => {
    expect(interpretReadinessEvent({ valid: true })).toBe(true);
    expect(interpretReadinessEvent({ valid: false })).toBe(false);
    expect(interpretReadinessEvent({ isValid: true })).toBe(true);
    expect(interpretReadinessEvent({ isValid: false })).toBe(false);
    expect(interpretReadinessEvent({ complete: true })).toBe(true);
    expect(interpretReadinessEvent({ complete: false })).toBe(false);
  });

  it("prefers the first recognised flag and skips non-boolean values", () => {
    // `valid` wins over the others; a string is not a flag, so `complete` is read.
    expect(interpretReadinessEvent({ valid: true, complete: false })).toBe(true);
    expect(interpretReadinessEvent({ valid: "yes" as unknown as boolean, complete: true })).toBe(
      true,
    );
  });

  it("returns null when no flag is recognised, so the shape can be logged", () => {
    expect(interpretReadinessEvent({})).toBe(null);
    expect(interpretReadinessEvent(undefined)).toBe(null);
    expect(interpretReadinessEvent({ someUnknownFlag: true })).toBe(null);
    expect(interpretReadinessEvent("ready" as unknown as XPayReadinessEvent)).toBe(null);
    expect(interpretReadinessEvent(null as unknown as XPayReadinessEvent)).toBe(null);
  });
});

describe("XPayElementMount — the SDK call it is allowed to make", () => {
  it("constructs the SDK with publishable credentials only (S1/S2)", () => {
    renderMount();

    expect(ctorArgs).toHaveLength(1);
    expect(Object.keys(ctorArgs[0]).sort()).toEqual(["accountId", "publishableKey"]);
    expect(ctorArgs[0]).toMatchObject({
      publishableKey: "pk_test_publishable",
      accountId: "acct_1",
    });
    // The HMAC/API secret is server-side; nothing here may carry it.
    expect(JSON.stringify(ctorArgs[0])).not.toMatch(/secret|hmac|apiKey/i);
  });

  it("mounts the element on the reserved container with an explicit method list", () => {
    renderMount();

    expect(elementCalls).toHaveLength(1);
    expect(elementCalls[0].selector).toBe(`#${XPAY_ELEMENT_CONTAINER_ID}`);
    // Omitting `paymentMethods` would render every configured method and ignore the
    // customer's toggle, so the list is always explicit.
    expect(elementCalls[0].options?.paymentMethods).toEqual(["card"]);
    expect(container()?.querySelector("iframe")).not.toBeNull();
  });

  it("hands the live instance to the state machine", () => {
    const { instanceRef } = renderMount();

    expect(instanceRef.current).not.toBeNull();
    expect(typeof instanceRef.current?.confirmPayment).toBe("function");
  });

  it("does nothing until the script is loaded, and nothing without credentials", () => {
    renderMount({ sdkReady: false });
    expect(ctorArgs).toHaveLength(0);
    expect(elementCalls).toHaveLength(0);

    renderMount({ publishableKey: "" });
    renderMount({ accountId: "" });
    expect(ctorArgs).toHaveLength(0);
  });

  it("does nothing when the SDK global is missing entirely", () => {
    delete (window as unknown as { XPay?: unknown }).XPay;

    renderMount();

    expect(ctorArgs).toHaveLength(0);
  });
});
describe("XPayElementMount — re-mount rules (§4.2, §4.6)", () => {
  it("maps the readiness message to a boolean, treating the message as the signal", () => {
    const { onReadiness } = renderMount();

    act(() => fireElementReady({ valid: true }));
    expect(onReadiness).toHaveBeenLastCalledWith(true);

    act(() => fireElementReady({ valid: false }));
    expect(onReadiness).toHaveBeenLastCalledWith(false);

    // FE-Q4: an unrecognised payload still means "the form can be submitted" — posting the
    // message is the documented meaning, and the flag is the tolerated extra.
    act(() =>
      fireElementReady({ somethingNew: "yes" } as XPayReadinessEvent as Record<string, unknown>),
    );
    expect(onReadiness).toHaveBeenLastCalledWith(true);
  });

  it("does not re-mount when the parent re-renders with a new callback identity", () => {
    const { rerender, onReadiness, instanceRef } = renderMount();
    const replacement = vi.fn();

    // Same ref object, as the panel passes it (the ref is a mount dependency — a
    // parent that hands over a *new* ref object is asking for a fresh element).
    rerender(
      <XPayElementMount
        sdkReady
        publishableKey="pk_test_publishable"
        accountId="acct_1"
        method="card"
        onReadiness={replacement}
        instanceRef={instanceRef}
      />,
    );

    // Still one element: re-mounting would have wiped a half-typed card number.
    expect(ctorArgs).toHaveLength(1);
    expect(elementCalls).toHaveLength(1);

    // …but the newest callback is the one that runs.
    act(() => fireElementReady());
    expect(onReadiness).not.toHaveBeenCalled();
    expect(replacement).toHaveBeenCalledWith(true);
  });

  it("re-mounts on a method switch and tears the previous element down first", () => {
    const { rerender, instanceRef } = renderMount();

    rerender(
      <XPayElementMount
        sdkReady
        publishableKey="pk_test_publishable"
        accountId="acct_1"
        method="jazzcash"
        onReadiness={vi.fn()}
        instanceRef={instanceRef}
      />,
    );

    expect(ctorArgs).toHaveLength(2);
    expect(elementCalls).toHaveLength(2);
    expect(elementCalls[1].options?.paymentMethods).toEqual(["jazzcash"]);
    // The new mount saw an empty container, i.e. the old iframe was removed rather
    // than left behind the new one.
    expect(elementCalls[1].htmlBefore).toBe("");
    expect(container()?.querySelectorAll("iframe")).toHaveLength(1);
  });

  it("leaves no iframe behind and forgets the instance on unmount", () => {
    const { unmount, instanceRef } = renderMount();
    expect(document.querySelector('[data-testid="xpay-iframe"]')).not.toBeNull();

    unmount();

    expect(document.querySelector('[data-testid="xpay-iframe"]')).toBeNull();
    expect(container()).toBeNull();
    expect(instanceRef.current).toBeNull();
  });
});
describe("XPayElementMount — the iframe handshake that broke production (§4.2)", () => {
  it("mounts with element options its own postMessage can carry", () => {
    renderMount();

    const options = elementCalls[0].options ?? {};

    // `FakeXPay` already ran the artefact's handshake for this call, so reaching this line
    // means the browser would have accepted the message too. What must never appear is a
    // callback: the SDK merges these options into the `xpay-init` message it posts into its
    // iframe, and a function there throws `DataCloneError` — the element then never
    // initialises, and its skeleton overlay shimmers over an empty box forever.
    expect(Object.values(options).some((value) => typeof value === "function")).toBe(false);
    expect(() =>
      structuredClone({ ...options, domNode: `#${XPAY_ELEMENT_CONTAINER_ID}` }),
    ).not.toThrow();
    expect(options).toEqual({ paymentMethods: ["card"] });
  });

  it("ignores a readiness message that did not come from its own iframe", () => {
    const { onReadiness } = renderMount();

    // A different origin — S8's allow-list, in message form.
    act(() =>
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: "https://evil.example.com",
          source: mountedFrame()?.contentWindow as MessageEventSource,
          data: { event: "xpay-ready" },
        }),
      ),
    );

    // The right origin, but another frame: a second XPay element elsewhere on the page must
    // not be able to mark *our* form ready.
    act(() =>
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: XPAY_IFRAME_ORIGIN,
          source: {} as unknown as MessageEventSource,
          data: { event: "xpay-ready" },
        }),
      ),
    );

    // Our frame, but ordinary element chatter rather than readiness.
    act(() => fireElementReady({ event: "height", height: 150 }));

    // Our frame, with a payload we cannot read at all.
    act(() =>
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: XPAY_IFRAME_ORIGIN,
          source: mountedFrame()?.contentWindow as MessageEventSource,
          data: "ready",
        }),
      ),
    );

    expect(onReadiness).not.toHaveBeenCalled();
  });

  it("honours the SDK own readiness hook, window.xpayIsReady", () => {
    const { onReadiness } = renderMount();

    // The artefact's static `XPay.onReady` calls this when it exists. Current builds never
    // invoke it, so defining it is free — and a build that does needs no change here.
    act(() => window.xpayIsReady?.());

    expect(onReadiness).toHaveBeenLastCalledWith(true);
  });

  it("mounts a fresh element when the panel retries (§4.2)", () => {
    const { rerender, instanceRef } = renderMount();

    rerender(
      <XPayElementMount
        sdkReady
        publishableKey="pk_test_publishable"
        accountId="acct_1"
        method="card"
        onReadiness={vi.fn()}
        instanceRef={instanceRef}
        attempt={1}
      />,
    );

    expect(elementCalls).toHaveLength(2);
    // The previous element was torn down first, so a retry cannot stack two forms.
    expect(elementCalls[1].htmlBefore).toBe("");
    expect(container()?.querySelectorAll("iframe")).toHaveLength(1);
  });
});
describe("XPayElementMount — a form that never reports (§8.5)", () => {
  it("reports the element as unavailable instead of shimmering forever", () => {
    vi.useFakeTimers();
    const onUnavailable = vi.fn();
    renderMount({ onUnavailable });

    act(() => {
      vi.advanceTimersByTime(XPAY_ELEMENT_READY_BUDGET_MS - 1);
    });
    expect(onUnavailable).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onUnavailable).toHaveBeenCalledTimes(1);
  });

  it("stays silent when the element did report, and after it is unmounted", () => {
    vi.useFakeTimers();
    const onUnavailable = vi.fn();
    const { unmount, onReadiness } = renderMount({ onUnavailable });

    act(() => fireElementReady());

    act(() => {
      vi.advanceTimersByTime(XPAY_ELEMENT_READY_BUDGET_MS * 2);
    });
    expect(onUnavailable).not.toHaveBeenCalled();

    unmount();

    // A torn-down element must not report anything at all: by then the panel may be on
    // another method or showing a result view, and neither may be moved by a late message.
    act(() => fireElementReady());
    act(() => {
      vi.advanceTimersByTime(XPAY_ELEMENT_READY_BUDGET_MS * 2);
    });

    expect(onUnavailable).not.toHaveBeenCalled();
    expect(onReadiness).toHaveBeenCalledTimes(1);
    expect(window.xpayIsReady).toBeUndefined();
  });
});
