/**
 * Thin wrapper around the XPay Element mount (spec 041 §4.2, §4.6).
 *
 * Every imperative SDK call lives here so the rest of the panel stays declarative:
 * create the instance with **publishable credentials only**, mount the element for
 * the selected method, and translate the SDK's readiness signal into a boolean the panel
 * can gate its button on.
 *
 * Three rules here come from reading the live v5 artefact rather than from guessing, and
 * each one was a defect that reached a real customer:
 *
 *  1. **Element options must survive `postMessage`.** The artefact merges `options` into
 *     the message it `postMessage`s into its own iframe
 *     (`{ event: 'xpay-init', config: { ...options, … } }`) — a *structured clone*. A
 *     function therefore throws `DataCloneError` inside that iframe's `load` handler: the
 *     element never initialises, the iframe never reports back, and the SDK's own skeleton
 *     overlay shimmers over an empty 150 px box while Pay Now stays disabled. We used to
 *     pass `onReady` — a function — into exactly that object.
 *  2. **Readiness is a message, not a callback.** The vanilla v5 build has no
 *     element-level `onReady` (only the *static* `XPay.onReady`, which calls
 *     `window.xpayIsReady`). So we observe the signal the SDK itself uses: the
 *     `xpay-ready`/`iframeLoaded` message its iframe posts, origin- and source-checked —
 *     the message the SDK hides its skeleton on.
 *  3. **An element that never reports is a broken element, and is reported as one.** If no
 *     readiness signal arrives inside `XPAY_ELEMENT_READY_BUDGET_MS`, the panel is told, and
 *     it offers its existing "temporarily unavailable" view (Retry / Cash on Delivery)
 *     instead of an empty box and a permanently dead button (§8.5).
 *
 * Two more things this component is careful about:
 *
 *  - **It never re-mounts on a parent re-render.** Re-mounting clears the iframe,
 *    which would erase card details the customer is mid-way through typing. The
 *    readiness callback is therefore held in a ref, and the effect only depends on
 *    the values that genuinely require a new element (`sdkReady`, credentials,
 *    selected method, and an explicit retry).
 *  - **It re-mounts when the method toggle changes.** `paymentMethods` is an
 *    init/element option, so switching Card ↔ JazzCash is a re-mount by design —
 *    the previous element is torn out of the container first.
 */

"use client";

import { useEffect, useRef } from "react";
import type { XpayMethod } from "@/types/api";
import type { XPayInstance, XPayReadinessEvent } from "@/types/xpay";
import { logger } from "../utils/logger";

/** Stable container id — the SDK mounts by selector. */
export const XPAY_ELEMENT_CONTAINER_ID = "xpay-element";

/** The only origin the element's iframe can legitimately post from (S8's host). */
export const XPAY_IFRAME_ORIGIN = "https://js.xstak.com";

/**
 * The messages the element's iframe posts once the form inside it can be used.
 *
 * Both names are taken from the artefact: it removes its skeleton overlay on exactly
 * these two (`xpay-ready` when the form has rendered, `iframeLoaded` when the document
 * inside the iframe has booted), so observing them is observing the SDK's own definition
 * of "the element is usable".
 */
const ELEMENT_USABLE_EVENTS: readonly string[] = ["xpay-ready", "iframeLoaded"];

/**
 * How long the element has to report in.
 *
 * The signal is the iframe's own "I rendered" message, which a working element sends in
 * well under a second even on a slow mobile connection. This budget therefore only ever
 * expires for an element that is genuinely broken — the case that must not masquerade as
 * "still loading" (§8.5's rule about spinners that never end).
 */
export const XPAY_ELEMENT_READY_BUDGET_MS = 15_000;

/**
 * Read a readiness payload into a boolean, or `null` when it carries no flag we recognise.
 *
 * Spec 041 FE-Q4 asked what the payload actually is. It is the element iframe's
 * `xpay-ready`/`iframeLoaded` message (see `XPayReadinessEvent`), and it carries no
 * documented validity flag — the docs describe only what the signal *means* ("all required
 * payment fields contain valid input and the customer can submit"). Rather than bet the
 * checkout on one guessed field name we accept the plausible ones, and when none is
 * present the *message itself* is the signal, because posting it is the documented
 * meaning. `null` is returned separately so the caller can log an unrecognised shape in
 * development instead of silently guessing.
 */
export function interpretReadinessEvent(event: XPayReadinessEvent | undefined): boolean | null {
  if (!event || typeof event !== "object") return null;

  for (const candidate of [event.valid, event.isValid, event.complete]) {
    if (typeof candidate === "boolean") return candidate;
  }

  return null;
}

interface XPayElementMountProps {
  /** The SDK script finished loading and `window.XPay` exists */
  sdkReady: boolean;
  publishableKey: string;
  accountId: string;
  /** SDK value — the element is restricted to exactly this method */
  method: XpayMethod;
  /**
   * Called with the element's current submittability.
   *
   * Not a payment result (§4.3): it only gates the Pay Now button. The panel must
   * keep its own state machine running regardless, because a readiness flip during
   * `confirming` must not disturb a payment that is already in flight.
   */
  onReadiness: (ready: boolean) => void;
  /**
   * Filled with the live XPay instance so the owner of the state machine can call
   * `confirmPayment`. The instance is created here — every imperative SDK call stays in
   * this component (§3.2) — and this ref is how it is handed over without duplicating
   * the constructor call or threading callbacks through state.
   */
  instanceRef?: React.MutableRefObject<XPayInstance | null>;
  /**
   * Bumped to demand a **fresh element** — the panel's Retry after a failed mount.
   *
   * Without it a retry could never recover: the SDK global is already on the page, so
   * `sdkReady` stays `true` and this component's mount effect would never run again.
   */
  attempt?: number;
  /**
   * Called once when the element has not reported in inside
   * `XPAY_ELEMENT_READY_BUDGET_MS`.
   *
   * The owner turns this into the honest "temporarily unavailable" view (Retry / Cash on
   * Delivery). It exists so a broken element cannot present itself as a form that is still
   * loading — which is exactly how the skeleton-only panel reached a customer.
   */
  onUnavailable?: () => void;
}

/** Dev-only: prove the readiness payload shape once per mount (FE-Q4). */
const traceReadinessShape = (event: XPayReadinessEvent | undefined) => {
  // Keys only — this payload describes form state, and the element owns the values.
  // Logged through the checkout logger rather than `console` so it is dropped in
  // production, like every other diagnostic on this flow (spec 041 §7.2 spirit).
  logger.debug("[XPay] readiness event (unrecognised shape)", {
    keys: event && typeof event === "object" ? Object.keys(event) : null,
  });
};

export function XPayElementMount({
  sdkReady,
  publishableKey,
  accountId,
  method,
  onReadiness,
  instanceRef,
  attempt,
  onUnavailable,
}: XPayElementMountProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const readinessRef = useRef(onReadiness);
  const onUnavailableRef = useRef(onUnavailable);

  // Keep the latest callbacks without making them mount dependencies (see above).
  useEffect(() => {
    readinessRef.current = onReadiness;
    onUnavailableRef.current = onUnavailable;
  }, [onReadiness, onUnavailable]);

  useEffect(() => {
    if (!sdkReady || !publishableKey || !accountId) return;

    const container = containerRef.current;
    const XPayCtor = window.XPay;
    if (!container || !XPayCtor) return;

    /** The element has reported in, so the budget below has nothing left to say. */
    let reported = false;
    // Assigned once, further down; the closure below reads it, so it cannot be a const declared after.
    // eslint-disable-next-line prefer-const
    let budget: ReturnType<typeof setTimeout> | undefined;

    /** Stop treating a silent element as a broken one. */
    const markReported = () => {
      reported = true;
      if (budget !== undefined) clearTimeout(budget);
    };

    /** The element is not only alive but usable — the state Pay Now waits for. */
    const markUsable = () => {
      markReported();
      readinessRef.current(true);
    };

    /**
     * The iframe's readiness message, checked for provenance before it is believed.
     *
     * The origin check refuses anything that is not the SDK host, and the source check —
     * the same one the SDK applies to its own messages — refuses anything posted by a
     * *different* frame, so a second XPay element elsewhere on the page cannot report our
     * form ready.
     */
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== XPAY_IFRAME_ORIGIN) return;

      const data = event.data as XPayReadinessEvent | null;
      if (!data || typeof data !== "object") return;
      if (!ELEMENT_USABLE_EVENTS.includes(String(data.event))) return;

      const frame = container.querySelector("iframe");
      if (!frame || !frame.contentWindow || event.source !== frame.contentWindow) return;

      // The message is the signal; a recognised flag is honoured when the payload happens
      // to carry one (FE-Q4), and an unrecognised shape is logged rather than guessed at.
      const valid = interpretReadinessEvent(data);
      if (valid === null) traceReadinessShape(data);

      markReported();
      readinessRef.current(valid ?? true);
    };

    window.addEventListener("message", onMessage);

    // The SDK's own readiness hook — its static `XPay.onReady` calls `window.xpayIsReady`
    // when it is defined. Honouring it costs nothing, and a build that does invoke it then
    // needs no change here. Restored on teardown so we never leave our closure behind.
    const previousIsReady = window.xpayIsReady;
    window.xpayIsReady = markUsable;

    // Publishable credentials ONLY (S1/S2). v5 removed the HMAC secret from client
    // configuration; the API signature secret is server-side and must never appear
    // here even if a future SDK started accepting it.
    const xpay = new XPayCtor({ publishableKey, accountId });

    // Hand the instance to the state machine, which needs it for `confirmPayment`.
    if (instanceRef) instanceRef.current = xpay;

    xpay.element(`#${XPAY_ELEMENT_CONTAINER_ID}`, {
      // Always explicit: omitting `paymentMethods` renders every method configured
      // for the merchant, which would ignore the customer's toggle.
      //
      // Nothing else belongs in this object, and that is a hard constraint rather than a
      // style choice: the SDK merges these options into the message it `postMessage`s into
      // its iframe, and `postMessage` structured-clones — so a function here (the `onReady`
      // callback this component used to pass) throws `DataCloneError` inside the iframe's
      // `load` handler, the element never initialises, and its skeleton overlay shimmers
      // over an empty box for as long as the page stays open.
      paymentMethods: [method],
    });

    // §8.5: an element that never reports must say so rather than shimmer forever. The
    // budget is generous — a working element reports in well under a second — so this fires
    // only when something is genuinely wrong (asset blocked, frame refused, a build that
    // never posts back).
    budget = setTimeout(() => {
      if (reported) return;
      onUnavailableRef.current?.();
    }, XPAY_ELEMENT_READY_BUDGET_MS);

    return () => {
      window.removeEventListener("message", onMessage);
      if (budget !== undefined) clearTimeout(budget);
      if (window.xpayIsReady === markUsable) {
        if (previousIsReady) window.xpayIsReady = previousIsReady;
        else delete window.xpayIsReady;
      }
      // A method switch must not leave the previous iframe behind, and the stale
      // instance must not be reachable from the state machine any more.
      container.innerHTML = "";
      if (instanceRef) instanceRef.current = null;
    };
  }, [sdkReady, publishableKey, accountId, method, instanceRef, attempt]);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3">
      {/* Reserved height (§8.5): an empty grey box while the iframe settles would
          read as a broken payment form. */}
      <div id={XPAY_ELEMENT_CONTAINER_ID} ref={containerRef} className="min-h-42" />
    </div>
  );
}
