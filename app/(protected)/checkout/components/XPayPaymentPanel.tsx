/**
 * The embedded payment experience (spec 041 §2.2, §3.2, §9).
 *
 * Owns the whole panel: order total, our method toggle, the XPay element mount area,
 * Pay Now, and every result state. The state itself comes from `useXPayPayment` —
 * this component renders it and never keeps payment state of its own.
 *
 * Two UI decisions worth stating, because they are accessibility decisions:
 *
 *  - **The element stays mounted across states.** Re-mounting clears the XPay iframe,
 *    which would erase card details the customer is part-way through typing — and on
 *    a retry it would also invalidate the instance `confirmPayment` needs. So the
 *    element is hidden with CSS while a result view is showing, never unmounted. That
 *    is also what makes **Try payment again** a *review* rather than a resend: the retry
 *    reopens this form with those details still in it (§8.4), and only Pay Now submits.
 *  - **State changes are announced** via `aria-live="polite"`, so a screen-reader
 *    user learns that we are now confirming or waiting on their bank, rather than
 *    hearing nothing after pressing Pay Now.
 */

"use client";

import { formatNumber } from "@/lib/currency";
import { useEffect } from "react";
import { motion } from "motion/react";
import type { XpayConfigResponse, XpayMethod } from "@/types/api";
import { classifyXpayFailure, XPAY_MESSAGES } from "../utils/xpayMessages";
import { useXPayMotion } from "../utils/xpayMotion";
import { useXPayPayment } from "../hooks/useXPayPayment";
import { XPayElementMount } from "./XPayElementMount";
import { XPayFailureView } from "./XPayFailureView";

interface XPayPaymentPanelProps {
  config: XpayConfigResponse | null;
  orderId: string;
  orderNumber: string;
  /** Short customer-facing number (spec 046); `orderNumber` is the secret used for proof */
  displayNumber?: string | undefined;
  /** Order total — displayed, and used for the confirmation copy */
  total: number;
  customerName?: string;
  guestEmail?: string;
  csrfToken: string | null;
  csrfSignature: string | null;
  /** The backend confirmed PAID — the caller clears the cart and shows success */
  onPaid: () => void;
  /** Escape hatch from every failure: switch to a method that cannot fail this way */
  onSwitchMethod: (method: "cod" | "bank_transfer") => void;
}

const METHOD_LABELS: Partial<Record<XpayMethod, string>> = {
  card: "Card",
  jazzcash: "JazzCash",
  easypaisa: "Easypaisa",
  googlepay: "Google Pay",
};

const sectionCls = "bg-white rounded-2xl border border-gray-100 shadow-sm p-6";

/** Method-aware copy for the G6 prompt (§6.2): a card 3DS prompt and a wallet app
 *  step are different actions, and telling the customer which one to take is the
 *  whole point of not collapsing them into a spinner. */
const actionRequiredCopy = (method: XpayMethod): string =>
  method === "jazzcash" || method === "easypaisa"
    ? "Approve the payment in the JazzCash app or enter the OTP you received."
    : "Your bank needs to verify this payment — complete the prompt to finish.";

/** Inline spinner for the busy/confirming states (§9.4). */
function Spinner() {
  return (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

export function XPayPaymentPanel({
  config,
  orderId,
  orderNumber,
  displayNumber,
  total,
  customerName,
  guestEmail,
  csrfToken,
  csrfSignature,
  onPaid,
  onSwitchMethod,
}: XPayPaymentPanelProps) {
  const {
    state,
    method,
    setMethod,
    methods,
    elementReady,
    sdkReady,
    reportReadiness,
    reportElementUnavailable,
    elementAttempt,
    elementInstanceRef,
    retrySdkLoad,
    payNow,
    tryAgain,
    checkAgain,
    cancelPrompt,
    refreshFromOrder,
  } = useXPayPayment({
    orderId,
    orderNumber,
    total,
    config,
    customerName,
    guestEmail,
    csrfToken,
    csrfSignature,
    onPaid,
  });

  // On open, resolve from the **order**: a refresh loses the PaymentIntent id, and an
  // attempt may already be settling. This is the A5/C1 recovery path (§8.4).
  //
  // It only *changes* the panel when the order is settled or an attempt is still live.
  // A freshly placed order — `PENDING`, nothing in flight — leaves the state to the
  // config/SDK derivation below, so the card form is what the customer sees. Asking on
  // every mount and treating "unsettled" as "confirming" hid that form behind a 60 s
  // spinner and then a "still confirming" panel with no way to pay at all.
  useEffect(() => {
    void refreshFromOrder(false);
    // Deliberately once per panel mount: re-running would restart polling on every
    // state change and reset its attempt budget.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const isBusy = state.kind === "preparing" || state.kind === "submitting";

  // FE-10: the panel's entrance fade and press-scale are decoration, so they are
  // skipped for a visitor who asked for less movement — see `xpayMotion.ts`.
  const motionPresets = useXPayMotion();

  /**
   * The element is hidden — **not unmounted** — while a result view is showing.
   *
   * `actionRequired` is deliberately excluded: XPay renders the 3-D Secure / bank
   * challenge *inside the element* (G6), so hiding it there would hide the very prompt
   * the customer is being asked to complete.
   */
  const hideElement =
    state.kind === "confirming" ||
    state.kind === "failed" ||
    state.kind === "pending" ||
    state.kind === "unavailable";

  const mountElement =
    !!config &&
    config.enabled &&
    !config.unavailable &&
    state.kind !== "unavailable" &&
    state.kind !== "paid";

  const isGuest = !!guestEmail;

  return (
    <motion.div
      key="xpay-payment"
      {...motionPresets.enter(14)}
      transition={{ duration: 0.28 }}
      className="space-y-5"
    >
      <div className={sectionCls}>
        {/* Header: the amount and order are shown *outside* the element, as the docs
            require — the element only collects details, it does not frame the payment. */}
        <div className="flex items-start justify-between gap-4 mb-5">
          <h2 className="font-body font-bold text-sm uppercase tracking-widest text-ibd-dark flex items-center gap-2">
            <svg
              className="w-4 h-4 text-ibd-navy"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z"
              />
            </svg>
            Pay Online
          </h2>
          <div className="text-right shrink-0">
            <p className="font-body text-[11px] text-gray-500">Amount to pay</p>
            {/* The amount is labelled "PKR" here (the gateway's own currency code, as on the card form) while the rest of
                the storefront says "Rs.". The number still goes through formatNumber, so grouping matches everywhere.
                To use "Rs." here too, replace both "PKR {formatNumber(total)}" spots (this one and the Pay Now button)
                with {formatRs(total)} — documented in the frontend spec, "Price formatting". */}
            <p className="font-body font-bold text-base text-ibd-dark">PKR {formatNumber(total)}</p>
            <p className="font-body text-[11px] text-gray-400">
              Order {displayNumber || orderNumber}
            </p>
          </div>
        </div>

        {/* Method toggle — ours, not XPay's (§2.2) */}
        {methods.length > 1 && !hideElement && (
          <div className="flex gap-2 mb-4" role="group" aria-label="Payment method">
            {methods.map((option) => (
              <button
                key={option}
                type="button"
                disabled={isBusy}
                aria-pressed={method === option}
                onClick={() => setMethod(option)}
                className={`px-4 py-2 font-body font-bold text-xs rounded-lg border-2 transition-all ${
                  method === option
                    ? "border-ibd-navy bg-ibd-navy/5 text-ibd-navy"
                    : "border-gray-100 text-gray-600 hover:border-gray-200"
                } ${isBusy ? "opacity-60 cursor-not-allowed" : ""}`}
              >
                {METHOD_LABELS[option] ?? option}
              </button>
            ))}
          </div>
        )}

        {/* §8.4 — the retry lands *here*, not at XPay. One line of explanation, because the
            form has just replaced an apologetic view the customer acted on; it is a `status`
            region so a screen-reader user learns why the panel changed under them. */}
        {state.kind === "ready" && state.afterFailure && (
          <p
            role="status"
            aria-live="polite"
            className="mb-4 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 font-body text-xs text-gray-600"
          >
            Your last attempt didn&apos;t go through. Check your details — or switch method — then
            press <span className="font-bold">Pay Now</span> to try again.
          </p>
        )}

        {/* Element mount area — reserved height while the SDK loads (§8.5) */}
        {mountElement && (
          <div className={hideElement ? "hidden" : ""}>
            {state.kind === "initializing" ? (
              <div
                className="min-h-42 rounded-xl border border-gray-200 bg-gray-50 flex items-center justify-center"
                aria-live="polite"
              >
                <p className="font-body text-xs text-gray-400">Loading secure payment form…</p>
              </div>
            ) : (
              <XPayElementMount
                sdkReady={sdkReady}
                publishableKey={config?.publishableKey ?? ""}
                accountId={config?.accountId ?? ""}
                method={method}
                onReadiness={reportReadiness}
                instanceRef={elementInstanceRef}
                attempt={elementAttempt}
                onUnavailable={reportElementUnavailable}
              />
            )}
          </div>
        )}

        {/* Pay Now — enabled only when the SDK says the form is submittable (§4.3).
            Never a silently dead button: the helper text says why. */}
        {(state.kind === "initializing" || state.kind === "ready" || isBusy) && (
          <div className="mt-4">
            <motion.button
              {...motionPresets.tap()}
              type="button"
              onClick={payNow}
              disabled={isBusy || !elementReady}
              aria-describedby="xpay-pay-hint"
              className={`w-full px-8 py-3 font-body font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 ${
                isBusy || !elementReady
                  ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                  : "bg-ibd-navy text-white hover:bg-ibd-navy/90"
              }`}
            >
              {isBusy ? (
                <>
                  <Spinner />
                  {state.kind === "preparing" ? "Preparing secure payment…" : "Confirming…"}
                </>
              ) : (
                <>Pay Now · PKR {formatNumber(total)}</>
              )}
            </motion.button>
            <p id="xpay-pay-hint" className="font-body text-xs text-gray-400 mt-2 text-center">
              {elementReady
                ? "Your card details are collected by XPay and never reach our servers."
                : "Enter your payment details"}
            </p>
          </div>
        )}
      </div>

      {/* ── Result views ─────────────────────────────────────────────────── */}

      {state.kind === "confirming" && (
        <div className={sectionCls} role="status" aria-live="polite">
          <div className="flex items-start gap-3">
            <Spinner />
            <div>
              <p className="font-body font-bold text-sm text-ibd-dark">Confirming your payment…</p>
              <p className="font-body text-xs text-gray-500 mt-0.5">
                This normally takes a few seconds. Please keep this page open.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* G6 — waiting on a human, not on us. The element above stays visible because
          the bank/issuer prompt renders inside it. */}
      {state.kind === "actionRequired" && (
        <div
          className={`${sectionCls} border-amber-200 bg-amber-50`}
          role="status"
          aria-live="polite"
        >
          <p className="font-body font-bold text-sm text-amber-900 mb-1">One more step needed</p>
          <p className="font-body text-xs text-amber-800">{actionRequiredCopy(state.method)}</p>
          <button
            type="button"
            onClick={cancelPrompt}
            className="font-body text-xs font-bold text-ibd-navy underline mt-3"
          >
            I can&apos;t complete this right now
          </button>
        </div>
      )}

      {state.kind === "failed" && (
        <div className={sectionCls}>
          <XPayFailureView
            failureCode={state.failureCode}
            message={state.message}
            reference={state.reference}
            retryAfter={state.retryAfter}
            canRetry={classifyXpayFailure(state.failureCode, method).canRetry}
            orderNumber={displayNumber || orderNumber}
            onRetry={tryAgain}
            onChooseAnother={() => onSwitchMethod("cod")}
          />
        </div>
      )}

      {state.kind === "pending" && (
        <div className={sectionCls} role="status" aria-live="polite">
          <p className="font-body font-bold text-sm text-ibd-dark">Still confirming your payment</p>
          <p className="font-body text-xs text-gray-500 mt-1.5">
            We haven&apos;t had confirmation from your bank yet. You&apos;ll get an email as soon as
            it comes through — please don&apos;t try to pay again, as that could charge you twice.
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-4">
            <button
              type="button"
              onClick={checkAgain}
              className="px-5 py-2.5 bg-ibd-navy text-white font-body font-bold text-xs rounded-xl hover:bg-ibd-navy/90 transition-all"
            >
              Check again
            </button>
            <a
              href={
                isGuest
                  ? `/track-order?orderNumber=${encodeURIComponent(displayNumber || orderNumber)}`
                  : "/orders"
              }
              rel="noopener noreferrer"
              className="font-body text-xs font-bold text-ibd-navy underline"
            >
              {isGuest ? "Track this order" : "View my orders"}
            </a>
          </div>
        </div>
      )}

      {state.kind === "unavailable" && (
        <div className={`${sectionCls} border-amber-200 bg-amber-50`} role="alert">
          <p className="font-body font-bold text-sm text-amber-900 mb-1">
            Online payment is temporarily unavailable
          </p>
          <p className="font-body text-xs text-amber-800">{XPAY_MESSAGES.GATEWAY_UNAVAILABLE}</p>
          <p className="font-body text-xs text-amber-800/80 mt-1.5">
            Your order is saved as {displayNumber || orderNumber} and nothing has been charged.
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-4">
            {state.reason === "sdk" && (
              <button
                type="button"
                onClick={retrySdkLoad}
                className="px-5 py-2.5 bg-ibd-navy text-white font-body font-bold text-xs rounded-xl hover:bg-ibd-navy/90 transition-all"
              >
                Retry
              </button>
            )}
            <button
              type="button"
              onClick={() => onSwitchMethod("cod")}
              className="px-5 py-2.5 bg-white border border-gray-200 text-ibd-dark font-body font-bold text-xs rounded-xl hover:bg-gray-50 transition-all"
            >
              Use Cash on Delivery
            </button>
            <button
              type="button"
              onClick={() => onSwitchMethod("bank_transfer")}
              className="px-5 py-2.5 bg-white border border-gray-200 text-ibd-dark font-body font-bold text-xs rounded-xl hover:bg-gray-50 transition-all"
            >
              Use Bank Transfer
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
