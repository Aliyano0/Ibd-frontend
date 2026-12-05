/**
 * XPay embedded-payment state machine (spec 041 §6.2, §4.5, §8.3).
 *
 * The single writer of panel state. Components render from it and keep no payment
 * state of their own, so there is exactly one place to reason about what the
 * customer is being told.
 *
 * The rule this hook exists to enforce, from §8.3:
 *
 *   **We only ever say "failed" when we know nothing was charged.**
 *
 * Everything else — a thrown `confirmPayment`, a hang, a network error, a 5xx —
 * becomes `confirming`, which resolves through our own backend into
 * paid / pending / failed. Getting this wrong is how a customer pays twice, so the
 * indeterminate branches are deliberate, not defensive padding.
 *
 * Credentials (`clientSecret`, `encryptionKey`) live in this hook's memory only and
 * are dropped when the panel unmounts or settles (S3) — never logged, never stored.
 */

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createXpayIntent, getOrderPaymentStatus, getXpayStatus } from "@/app/actions/payment";
import type {
  XpayConfigResponse,
  XpayIntentResponse,
  XpayMethod,
  XpayStatusResponse,
} from "@/types/api";
import type { XPayInstance } from "@/types/xpay";
import { classifyXpayFailure, XPAY_MESSAGES } from "../utils/xpayMessages";
import { logger } from "../utils/logger";
import { useXPaySdk } from "./useXPaySdk";
import type { XPayPanelState } from "../types";

// ── Timing (§4.5, D3) ────────────────────────────────────────────────────────
/** Poll cadence: the webhook usually lands within seconds. */
const POLL_INTERVAL_MS = 2_500;
/** ~60 s of polling, then "still confirming" rather than a false failure. */
const POLL_ATTEMPT_CAP = 24;
/** One `refresh=true` call at ~20 s, asking the backend to query XPay directly. */
const REFRESH_AFTER_MS = 20_000;
/** D3: a hung confirmation is indeterminate, so its budget ends in `confirming`. */
const CONFIRM_TIMEOUT_MS = 90_000;

const XPAY_SDK_METHODS: readonly XpayMethod[] = [
  "card",
  "jazzcash",
  "easypaisa",
  "googlepay",
  "bnpl",
  "rtp",
  "dqr",
];

/**
 * MVP display order. The backend decides what is *offerable* (`enabled &&
 * integrationMode === 'embedded'`), so this only sorts what it sends back — it can
 * never surface a method the backend did not report.
 */
const METHOD_PRIORITY: readonly XpayMethod[] = ["card", "jazzcash"];

const asXpayMethod = (value: string): XpayMethod | null =>
  (XPAY_SDK_METHODS as readonly string[]).includes(value) ? (value as XpayMethod) : null;

/**
 * Reject after `ms` with a marker error.
 *
 * Used so a hung `confirmPayment` resolves into the *indeterminate* branch instead
 * of leaving the customer on a spinner forever (§8.3, row 3).
 */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("confirm_timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export interface UseXPayPaymentOptions {
  orderId: string | null;
  orderNumber: string | null;
  /** Amount the customer is charged — display only; the backend owns the real total */
  total: number;
  config: XpayConfigResponse | null;
  /** Name the SDK requires in `confirmPayment({ customer })` */
  customerName?: string;
  guestEmail?: string;
  csrfToken: string | null;
  csrfSignature: string | null;
  /** Fired once the backend reports PAID (cart clearing, revalidation) */
  onPaid: (result: { orderNumber: string; amount: number }) => void;
}

export interface UseXPayPaymentResult {
  state: XPayPanelState;
  method: XpayMethod;
  setMethod: (method: XpayMethod) => void;
  /** Methods we may offer, from config, in MVP display order */
  methods: XpayMethod[];
  /** Element readiness — gates Pay Now (§4.3) */
  elementReady: boolean;
  /** The SDK script finished loading (the element still needs `elementReady`) */
  sdkReady: boolean;
  reportReadiness: (ready: boolean) => void;
  /**
   * The element never became usable (no readiness signal inside the budget): surface the
   * "temporarily unavailable" view instead of a skeleton that shimmers forever.
   */
  reportElementUnavailable: () => void;
  /** Bumped by Retry so the element is mounted again, not just re-described (§4.2) */
  elementAttempt: number;
  /** Handed to `XPayElementMount`, which owns every imperative SDK call */
  elementInstanceRef: React.MutableRefObject<XPayInstance | null>;
  retrySdkLoad: () => void;
  payNow: () => void;
  /** **Try payment again** (§8.4): reopen the payment form with the details still in it */
  tryAgain: () => void;
  checkAgain: () => void;
  /**
   * Leave the G6 prompt view **without** claiming failure. The intent may still be
   * in flight upstream, so this only changes what we display — the poll continues.
   */
  cancelPrompt: () => void;
  /** Resolve state from the order — the A5/C1 recovery path */
  refreshFromOrder: (refresh?: boolean) => Promise<void>;
}

export function useXPayPayment({
  orderId,
  orderNumber,
  total,
  config,
  customerName,
  guestEmail,
  csrfToken,
  csrfSignature,
  onPaid,
}: UseXPayPaymentOptions): UseXPayPaymentResult {
  const sdk = useXPaySdk(config?.sdkUrl ?? null, !!config && config.enabled);
  /** Stable identity, so `retrySdkLoad` does not churn on every render. */
  const { retryLoad } = sdk;

  const methods = useMemo<XpayMethod[]>(() => {
    const fromConfig = (config?.methods ?? [])
      .map(asXpayMethod)
      .filter((m): m is XpayMethod => m !== null);

    return fromConfig.sort((a, b) => METHOD_PRIORITY.indexOf(a) - METHOD_PRIORITY.indexOf(b));
  }, [config]);

  const [method, setMethodState] = useState<XpayMethod>("card");
  const [elementReady, setElementReady] = useState(false);
  const [state, setState] = useState<XPayPanelState>({ kind: "initializing" });
  const [elementAttempt, setElementAttempt] = useState(0);

  const elementInstanceRef = useRef<XPayInstance | null>(null);
  const intentRef = useRef<XpayIntentResponse | null>(null);
  /** Non-null while a poll loop should run; changing it restarts the loop. */
  const paidRef = useRef(false);

  /**
   * The element's readiness, taken verbatim — the panel never clears it on its own (§6.20).
   *
   * This gates exactly one thing (Pay Now), and the element is the only thing that knows
   * whether its form can be submitted: it re-reports whenever that changes, including while it
   * is hidden behind a result view (§4.2). So this is a pass-through, and the two places that
   * *do* know better than it — a method switch and a fresh mount after **Retry** — clear it
   * themselves, because those are the only paths that replace the element it describes.
   *
   * What must never happen is the panel clearing it for a reason of its own: an attempt
   * neither re-mounts the element nor invalidates its form, so a reset there can never be
   * undone by a report that will not come — which is precisely how Pay Now came back greyed
   * out after **Try payment again** (§6.20).
   */
  const reportReadiness = useCallback((ready: boolean) => setElementReady(ready), []);

  /**
   * The element never reported in (§8.5).
   *
   * The panel was left showing the SDK's skeleton overlay and a disabled Pay Now, which is
   * indistinguishable from a form that is still loading — so we say what is actually true
   * and offer the way out. Only the pre-submission states may be changed: a payment that is
   * already in flight must never be taken away from the customer by a failure report
   * (§4.3), and by then the element is hidden anyway.
   */
  const reportElementUnavailable = useCallback(() => {
    setState((current) =>
      current.kind === "initializing" || current.kind === "ready"
        ? { kind: "unavailable", reason: "sdk" }
        : current,
    );
  }, []);

  /**
   * Retry, from the `unavailable` view.
   *
   * Two failures look identical to the customer and are not the same thing: the script may
   * never have arrived, or the script may be loaded while the **element** failed (iframe
   * refused, a build that never posts back). Re-injecting the script only helps the first —
   * and the second cannot be observed from `sdk` at all, because it is already `ready`. So a
   * retry does both: ask for a fresh element mount (§4.2) and let the panel back out of
   * `unavailable`, which the derivation effect cannot do on its own because neither `config`
   * nor the SDK state changes when a retry is what fixed it.
   */
  const retrySdkLoad = useCallback(() => {
    retryLoad();
    setElementAttempt((attempt) => attempt + 1);
    // A fresh element is about to mount, so its readiness is unknown until it reports —
    // the same rule as a method switch below, and for the same reason (§4.3, §6.20).
    setElementReady(false);
    setState((current) =>
      current.kind === "unavailable" && current.reason === "sdk"
        ? { kind: "ready", intent: null }
        : current,
    );
  }, [retryLoad]);

  const setMethod = useCallback((next: XpayMethod) => {
    // A method switch re-mounts the element (§4.2), so readiness must drop until
    // the new element reports in — otherwise Pay Now would be enabled over a form
    // that does not exist yet.
    setElementReady(false);
    setMethodState(next);
  }, []);

  const onPaidRef = useRef(onPaid);
  useEffect(() => {
    onPaidRef.current = onPaid;
  }, [onPaid]);

  // ── Derived gating: config + SDK resolve to `initializing | ready | unavailable` ──
  //
  // Only pre-submission states are derived. Once an attempt is in flight the machine
  // owns the state, so a config re-fetch or a readiness flip can never reset a
  // `confirming` payment back to `ready` — which is also §4.3's rule that a readiness
  // change must not disturb a payment already in progress.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- derives only the pre-payment states; later states belong to the running attempt
    setState((current) => {
      if (
        current.kind !== "initializing" &&
        current.kind !== "ready" &&
        current.kind !== "unavailable"
      ) {
        return current;
      }

      const target = ((): XPayPanelState => {
        if (!config) return { kind: "initializing" };
        // Disabled, breaker open, or nothing embedded+enabled to offer (§8.2).
        if (!config.enabled || config.unavailable || methods.length === 0) {
          return { kind: "unavailable", reason: "gateway" };
        }
        // Config was fresh when the page loaded, but the CDN may have failed since:
        // the one case where the option was selectable and the panel still cannot
        // work (§8.2, third row).
        if (sdk.failed) return { kind: "unavailable", reason: "sdk" };
        if (sdk.ready) return { kind: "ready", intent: null };
        return { kind: "initializing" };
      })();

      return current.kind === target.kind ? current : target;
    });
  }, [config, methods.length, sdk.failed, sdk.ready]);

  // Keep the selected method inside what the backend actually offers: a stale
  // default of 'card' must not survive a config that only enables JazzCash.
  useEffect(() => {
    if (methods.length === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- moves a choice the config no longer offers to one it does
    if (!methods.includes(method)) setMethodState(methods[0]);
  }, [methods, method]);

  /**
   * Hand the outcome to the poll loop.
   *
   * Every path that cannot determine the result itself funnels through here —
   * including the ones with no intent id, which is why `intent` may be null and the
   * poll then resolves by order (A5/C1).
   */
  const beginConfirming = useCallback((intent: XpayIntentResponse | null) => {
    intentRef.current = intent;
    setState({ kind: "confirming", intent });
  }, []);

  /**
   * `details.retryAfter` is seconds (D4). Anything else is ignored, not coerced.
   *
   * Pure, so the empty dependency list is correct — and it keeps the identity stable
   * for the callbacks that list it as a dependency.
   */
  const retryAfterFrom = useCallback((details: unknown): number | undefined => {
    const value = (details as { retryAfter?: unknown } | undefined)?.retryAfter;
    return typeof value === "number" && Number.isFinite(value) ? value : undefined;
  }, []);

  /**
   * Submit the intent through the SDK and classify the result.
   *
   * Only one branch here is allowed to say "failed": a resolved
   * `{ error: true }`, which the docs define as a definitive submission failure for
   * this attempt (§4.5). A thrown or hung call is *indeterminate* — the request may
   * have reached XPay — and goes to `confirming` instead. Never the other way round.
   */
  const submitIntent = useCallback(
    async (intent: XpayIntentResponse) => {
      const xpay = elementInstanceRef.current;
      if (!xpay) {
        // The element is gone (SDK unloaded mid-flow). Nothing was submitted, so this
        // is an availability problem rather than a payment failure.
        setState({ kind: "unavailable", reason: "sdk" });
        return;
      }

      try {
        const result = await withTimeout(
          xpay.confirmPayment({
            // SDK value, not the API value — the documented trap (§4.2).
            paymentMethodType: method,
            clientSecret: intent.clientSecret,
            // The docs require a customer name; the shipping name is what we have.
            customer: { name: customerName || "Guest customer" },
            encryptionKey: intent.encryptionKey,
          }),
          CONFIRM_TIMEOUT_MS,
        );

        if (result.error) {
          // We deliberately do not surface `result.message` (S6): it can name
          // gateway internals, and the customer gets curated copy instead.
          setState({
            kind: "failed",
            intent,
            failureCode: "SUBMISSION_FAILED",
            message: XPAY_MESSAGES.GENERIC,
          });
          return;
        }

        // `error: false` means SUBMITTED, not paid — the docs are explicit that the
        // SDK result is for UI only. Resolve through our own backend (§4.4, §4.5).
        beginConfirming(intent);
      } catch {
        // A4/D1 — the single most important branch in this file. A thrown or timed-out
        // `confirmPayment` means the outcome is unknown. "Failed" here would tell a
        // customer who has already been charged that their payment did not work.
        logger.warn("XPay confirmPayment did not resolve — treating as indeterminate");
        beginConfirming(intent);
      }
    },
    [method, customerName, beginConfirming],
  );

  /**
   * Create a PaymentIntent and submit it.
   *
   * **The only place an intent is created, and the only path that reaches XPay.** Pay Now
   * is its only caller — **Try payment again** reopens the form instead (§8.4), and the
   * customer's own press of Pay Now is what brings them back here.
   *
   * A retry therefore mints a NEW intent for the SAME order, so the customer never ends up
   * with a duplicate order and never re-enters their details: the element is never
   * unmounted, so the form they review is the one they already filled in (§4.2).
   *
   * It runs on the explicit click — after the element mounted — so a CDN or gateway
   * failure at this point costs nothing upstream (no orphaned intents, no wasted calls).
   */
  const startAttempt = useCallback(async () => {
    // Without an order there is nothing to pay for; the panel is not reachable in
    // that state, so this is a guard rather than a user-facing branch.
    if (!orderId || !orderNumber) return;

    // `elementReady` is deliberately **not** cleared here (§6.20). Readiness belongs to the
    // element, not to the attempt: an attempt never re-mounts it (§4.2, §6.19), so nothing
    // would report it back and Pay Now would stay disabled for the life of the panel — which
    // is exactly what the staging run saw on the form **Try payment again** hands back. A
    // second click cannot create a second intent either way: reaching here means the panel
    // was on `ready` (`payNow` guards on it), and the button is disabled throughout
    // `preparing` / `submitting`.
    intentRef.current = null;
    setState({ kind: "preparing" });

    const response = await createXpayIntent({
      orderId,
      paymentMethod: method,
      guestEmail: guestEmail || undefined,
      orderNumber: orderNumber || undefined,
      csrfToken,
      csrfSignature,
    }).catch(() => null);

    // No answer: the attempt may or may not exist, so reconcile by order instead of judging
    if (!response) {
      beginConfirming(null);
      return;
    }

    if (!response.success || !response.data) {
      const code = response.error?.code ?? null;
      const copy = classifyXpayFailure(code, method);

      if (code === "INTENT_IN_PROGRESS") {
        // Another tab (or a retried request) holds the per-order intent lock, so an
        // intent is being created right now. Erroring would tell the customer their
        // payment failed while it is actively being prepared — stay in the flow and
        // resolve by ORDER, because we were never given an intent id.
        logger.info("XPay intent already in progress — resolving by order");
        beginConfirming(null);
        return;
      }

      if (code === "INDETERMINATE_OUTCOME" || copy.outcome === "indeterminate") {
        // Never a failure: the outcome is unknown, so we reconcile instead of judging.
        beginConfirming(null);
        return;
      }

      if (copy.outcome === "already-paid") {
        // Already paid — learn that from the order instead of creating another intent.
        beginConfirming(null);
        return;
      }

      if (copy.outcome === "gateway-unavailable") {
        setState({ kind: "unavailable", reason: "gateway" });
        return;
      }

      setState({
        kind: "failed",
        intent: null,
        failureCode: code ?? "INTENT_FAILED",
        message: copy.message,
        reference: response.error?.reference,
        retryAfter: retryAfterFrom(response.error?.details),
      });
      return;
    }

    const intent = response.data;
    intentRef.current = intent;
    setState({ kind: "submitting", intent });
    await submitIntent(intent);
  }, [
    orderId,
    orderNumber,
    method,
    guestEmail,
    csrfToken,
    csrfSignature,
    beginConfirming,
    retryAfterFrom,
    submitIntent,
  ]);

  /**
   * Translate a status view into panel state.
   *
   * **The** authority on the outcome: the SDK result, a webhook and this view all
   * disagree sometimes, and `paymentStatus` (our order's own field) is the one that
   * counts. Returns true when the outcome is settled and polling can stop.
   *
   * The view describes **two** different things, and both are needed: the *order*
   * (`paymentStatus`) and the *latest attempt* (`piStatus` / `failureCode` /
   * `hasLiveAttempt`). A failed attempt is not a failed order (backend §9.1) — the
   * order stays `PENDING` on purpose so the customer can retry — so keying only on
   * `paymentStatus` could never see a declined card or a rejected wallet payment.
   */
  const applyStatusView = useCallback(
    (view: XpayStatusResponse): boolean => {
      if (view.paymentStatus === "PAID") {
        // Guard against a second in-flight response flipping us twice (React may run
        // two polls if a tab is toggled), and against clearing the cart twice.
        if (paidRef.current) return true;
        paidRef.current = true;

        const amount = intentRef.current?.amount ?? total;
        setState({
          kind: "paid",
          intent: intentRef.current,
          orderNumber: view.orderNumber,
          amount,
        });
        onPaidRef.current({ orderNumber: view.orderNumber, amount });
        return true;
      }

      if (view.paymentStatus === "FAILED") {
        const copy = classifyXpayFailure(view.failureCode, method);
        setState({
          kind: "failed",
          intent: intentRef.current,
          failureCode: view.failureCode ?? "PAYMENT_FAILED",
          message: copy.message,
        });
        return true;
      }

      // …and the failure may be recorded against the **attempt** rather than the order.
      //
      // `paymentStatus` above is the *order's* status, and the backend leaves it
      // `PENDING` when an attempt fails on purpose (backend §9.1): the customer may
      // retry, often with a different method, and it is the abandoned sweep that later
      // fails the order. Only the **payment** row moves to `FAILED`, carrying the
      // curated `failureCode`. Reading `paymentStatus` alone therefore never settled on
      // a declined card or a rejected wallet payment — the poll spent its whole budget
      // and parked on `pending`, which tells a customer whose money never moved
      // *"please don't try to pay again, as that could charge you twice."* That is the
      // dead end this branch closes, and it is the same verdict §6.15 added
      // `transaction_details` for: a failure the provider declared, which the PI string
      // cannot express.
      //
      // `hasLiveAttempt` is required rather than implied, and it fails safe: a recorded
      // failure is *not* a live attempt (§6.15), but if an attempt is ever genuinely
      // still settling, the live half wins and we keep watching — an outcome that may
      // still become PAID must never be pre-empted by a failure we already have.
      //
      // Nothing else can reach here with a code: it is cleared when a new intent is
      // created, so a retry never re-shows the previous attempt's verdict.
      if (!view.hasLiveAttempt && view.failureCode) {
        const copy = classifyXpayFailure(view.failureCode, method);
        setState({
          kind: "failed",
          intent: intentRef.current,
          failureCode: view.failureCode,
          message: copy.message,
        });
        return true;
      }

      // `requires_action` means XPay has handed the customer to their bank or wallet
      // and is waiting on a human (G6). Showing the generic spinner there is wrong:
      // it implies *we* are working, so the customer waits passively instead of
      // completing the prompt. It is a display state only — never terminal.
      if (view.piStatus === "requires_action") {
        const intent = intentRef.current;
        if (intent) setState({ kind: "actionRequired", intent, method });
        return false; // keep polling: the prompt may complete at any moment
      }

      return false;
    },
    [method, total],
  );

  /**
   * Poll for the real outcome.
   *
   * Keyed on the intent id when we have one and on the order when we do not, and the
   * key is derived from `state.kind` so that `confirming → actionRequired` (same
   * intent) does **not** restart the loop and reset the attempt cap.
   */
  const pollKey = useMemo(() => {
    if (state.kind !== "confirming" && state.kind !== "actionRequired") return null;
    return state.intent?.paymentIntentId ?? `order:${orderId ?? ""}`;
  }, [state, orderId]);

  useEffect(() => {
    if (!pollKey || !orderId) return;

    // Narrowed once here: TypeScript does not carry the guard's narrowing into the
    // nested function declarations below.
    const orderIdValue = orderId;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;
    let refreshUsed = false;
    const startedAt = Date.now();

    function onVisible() {
      if (cancelled || document.hidden) return;
      if (timer) clearTimeout(timer);
      void pollOnce();
    }

    function schedule() {
      if (cancelled) return;
      // Pause while the tab is hidden and resume with an immediate poll on return
      // (§4.5): there is no point spending requests the customer cannot see.
      if (typeof document !== "undefined" && document.hidden) {
        document.addEventListener("visibilitychange", onVisible, { once: true });
        return;
      }
      timer = setTimeout(pollOnce, POLL_INTERVAL_MS);
    }

    async function pollOnce(): Promise<void> {
      if (cancelled) return;
      attempts += 1;

      const intent = intentRef.current;
      const wantRefresh = !refreshUsed && Date.now() - startedAt >= REFRESH_AFTER_MS;
      if (wantRefresh) refreshUsed = true;

      // Network failures deliberately do not count as payment failures — they consume
      // an attempt and nothing else (§4.5), because "we could not reach our own API"
      // says nothing about whether the customer's money moved.
      const asked = intent
        ? getXpayStatus({
            paymentIntentId: intent.paymentIntentId,
            guestEmail: guestEmail || undefined,
            refresh: wantRefresh,
          })
        : getOrderPaymentStatus({
            orderId: orderIdValue,
            guestEmail: guestEmail || undefined,
            // §5.2b: the order-keyed route wants the full guest pair, not just the email —
            // the order id is the identifier that travels, so the pair is the proof.
            orderNumber: orderNumber || undefined,
            refresh: wantRefresh,
          });
      const response = await asked.catch(() => null); // null: no answer, which only uses up a try

      if (cancelled) return;

      if (response?.success && response.data && applyStatusView(response.data)) return;

      if (attempts >= POLL_ATTEMPT_CAP) {
        // Out of polling budget, not out of hope: a webhook may still arrive, so this
        // is "still confirming" — never a failure (§4.5).
        setState({ kind: "pending", intent: intentRef.current, orderNumber: orderNumber ?? "" });
        return;
      }

      schedule();
    }

    void pollOnce();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pollKey, orderId, orderNumber, guestEmail, applyStatusView]);

  // ── Commands ───────────────────────────────────────────────────────────────

  /**
   * Pay Now. Only valid from `ready` **and** with a ready element, so a double click
   * or an impatient tap on a half-filled form cannot create an intent — the backend's
   * per-order lock is the second line of defence, not the first.
   */
  const payNow = useCallback(() => {
    if (state.kind !== "ready" || !elementReady) return;
    void startAttempt();
  }, [state.kind, elementReady, startAttempt]);

  /**
   * Try payment again (§8.4). A new intent for the same order, with whichever method
   * is selected *now* — the customer is allowed to switch Card → JazzCash first.
   */
  /**
   * Hand the panel back to the payment form. Defined ahead of its callers, because
   * `tryAgain` lists it as a dependency.
   *
   * Two callers, one transition: **Try payment again** (§8.4) uses it with
   * `afterFailure: true`, so the form can say why it is back; `resumeFromOrder` uses it
   * when the order read finds nothing in flight, which is the only state in which the
   * customer can actually retry.
   *
   * Deliberately narrow, because every other state has a stronger claim on the panel:
   *
   *  - `initializing` / `ready` / `unavailable` are owned by the config + SDK derivation
   *    above, so they are left exactly as they are — a recovery read must never be able
   *    to show a form the config says cannot work.
   *  - `preparing` / `submitting` / `confirming` / `actionRequired` are a payment
   *    already in motion, and a late status response must never pull one of those out
   *    from under the customer.
   *
   * Only `pending` (once the caller has established that nothing is in flight) and
   * `failed` (the customer pressed a button that promises the form back) can be here.
   * Moving off `pending` also stops the poll loop, whose key is derived from the state.
   *
   * `intentRef` is deliberately left alone: `startAttempt` is the only writer that clears
   * it, so a status read landing while an attempt is in flight cannot drop credentials a
   * running poll still needs.
   */
  const showPaymentForm = useCallback((afterFailure = false) => {
    setState((current) =>
      current.kind === "pending" || current.kind === "failed"
        ? { kind: "ready", intent: null, afterFailure }
        : current,
    );
  }, []);

  /**
   * **Try payment again** (§8.4) — reopen the payment form; send nothing.
   *
   * This used to mint the intent and submit it in the same click, and the first staging run
   * showed why that is the wrong affordance. The element is deliberately never unmounted
   * (§4.2), so `confirmPayment` re-submits the details **already in the iframe**: a card the
   * issuer had just declined was sent again, unchanged, with no chance to correct anything
   * — the same decline, twice — and rejected JazzCash wallet details were re-sent the same
   * way. Reopening the form turns the retry back into a decision: the details are still
   * there to review or edit, the method toggle is still there to switch, and what reaches
   * XPay next is the customer's own press of Pay Now.
   *
   * D4's rate-limit budget is unchanged in effect and kinder in practice: the failure view's
   * button stays disabled until `retryAfter` has elapsed, so the Pay Now this leads to can
   * only be pressed after the backend's budget has cleared — while a customer who wants to
   * read or fix their details can do that now instead of watching a dead button.
   *
   * It creates no intent, so it cannot be an accidental second charge, and the per-order
   * lock is untouched: a live attempt still wins in `applyStatusView`.
   */
  const tryAgain = useCallback(() => {
    showPaymentForm(true);
  }, [showPaymentForm]);

  /**
   * Resolve state from the order — the A5/C1 recovery path, and the right thing to do
   * whenever the panel opens without a known attempt in flight (a refreshed page, a
   * resumed checkout, or an `INTENT_IN_PROGRESS` from another tab). **Check again** asks
   * the same question through the same function, so there is exactly one authority on
   * "is this order paid, and is anything still settling?".
   *
   * The view may only take the payment form away when it has something to watch.
   * `hasLiveAttempt` is the backend saying precisely that — an attempt exists that may
   * still settle — and only then is "still confirming" + **Check again** the honest
   * panel (§8.4). An *unsettled* order with **no** live attempt is not a payment in
   * progress; it is a customer who has not paid yet, which is the ordinary state of
   * every order at the moment it is placed (`attempts: 0`, `canRetry: true` — confirmed
   * against the backend's own HTTP log for a live checkout).
   *
   * Treating that as `confirming` was a live defect: the result view hides the element,
   * the poll spends its full 60 s budget, and the panel parks on `pending` — which has
   * no Pay Now at all and tells the customer not to try again. A freshly placed order
   * could therefore never be paid online, and "Check again" only bought another 60 s of
   * the same. `hasLiveAttempt` is now the single condition that decides this.
   */
  const resumeFromOrder = useCallback(
    async (refresh = false) => {
      if (!orderId) return;

      const response = await getOrderPaymentStatus({
        orderId,
        guestEmail: guestEmail || undefined,
        orderNumber: orderNumber || undefined,
        refresh,
      }).catch(() => null);

      if (response?.success && response.data) {
        // Settled (`PAID` / `FAILED`) or a prompt to complete → the view owns the panel.
        if (applyStatusView(response.data)) return;

        if (response.data.hasLiveAttempt) {
          // Something may still settle. Keep watching, resolved by order — this path was
          // never given an intent id.
          beginConfirming(null);
          return;
        }

        showPaymentForm();
        return;
      }

      // We could not read the order at all. That is "unknown", **not** "nothing in
      // flight": an attempt we cannot see may be settling, and §8.3's rule is that
      // unknown is never a failure. Keep watching, resolved by order.
      beginConfirming(null);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- orderNumber is only ever set together with orderId, which is listed
    [orderId, guestEmail, applyStatusView, beginConfirming, showPaymentForm],
  );

  /**
   * Check again from the `pending` view, with `refresh: true` so the backend retrieves
   * the live resource from XPay before deciding (§5.2).
   *
   * It asks `resumeFromOrder` rather than simply re-entering `confirming`, because the
   * answer may now be something the poll loop cannot express: `PAID` → the success view,
   * `FAILED` → the failure view, nothing in flight → the payment form, which is the only
   * state in which the customer can actually retry. Re-entering `confirming`
   * unconditionally could only ever produce the same "still confirming" panel again,
   * however definitive the real state had become.
   */
  const checkAgain = useCallback(() => {
    void resumeFromOrder(true);
  }, [resumeFromOrder]);

  /**
   * Cancel the G6 prompt.
   *
   * Display-only: the intent may still be in flight upstream, so this must not claim
   * failure — it moves to `confirming`, where the poll (already running, since the
   * intent id is unchanged) resolves the real outcome.
   */
  const cancelPrompt = useCallback(() => {
    setState((current) =>
      current.kind === "actionRequired" ? { kind: "confirming", intent: current.intent } : current,
    );
  }, []);

  // S3: drop per-attempt credentials when the panel goes away. `clientSecret` and
  // `encryptionKey` are bearer-like for their PaymentIntent, which is why they never
  // reach storage in the first place and must not outlive the attempt either.
  useEffect(
    () => () => {
      intentRef.current = null;
      elementInstanceRef.current = null;
    },
    [],
  );

  return {
    state,
    method,
    setMethod,
    methods,
    elementReady,
    sdkReady: sdk.ready,
    reportReadiness,
    reportElementUnavailable,
    elementAttempt,
    elementInstanceRef,
    retrySdkLoad,
    payNow,
    tryAgain,
    checkAgain,
    cancelPrompt,
    refreshFromOrder: resumeFromOrder,
  };
}
