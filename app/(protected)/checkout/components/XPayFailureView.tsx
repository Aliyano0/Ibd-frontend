/**
 * Curated failure view for a payment that definitively did not go through
 * (spec 041 §8.3b, D2, D4).
 *
 * It is only ever rendered for a **definitive** failure — a code where we know
 * nothing was charged. Indeterminate outcomes live in the `confirming`/`pending`
 * views instead, because telling a customer "failed" when a webhook may still settle
 * a PAID order is how someone ends up paying twice.
 */

"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useXPayMotion } from "../utils/xpayMotion";

interface XPayFailureViewProps {
  /** Machine code — kept for logging; the customer sees `message` */
  failureCode: string;
  /** Already-curated customer text. Never the gateway's own message (S6). */
  message: string;
  /** Backend request id (D2), rendered as "Reference: …" when the backend supplies one */
  reference?: string;
  /** Seconds until a retry is allowed (D4) */
  retryAfter?: number;
  /** Whether another attempt is worth offering for this code (§8.3b) */
  canRetry: boolean;
  onRetry: () => void;
  /** One-tap switch to COD / Bank Transfer — every failure keeps a way forward */
  onChooseAnother: () => void;
  orderNumber?: string;
}

/**
 * D4 — a live countdown rather than a dead button.
 *
 * The backend rate-limits intent creation, so "Try again" can be premature. Showing
 * the remaining time is honest and stops the customer hammering a disabled control
 * wondering whether it is broken.
 */
function useRetryCountdown(seconds?: number): number {
  const [remaining, setRemaining] = useState(seconds ?? 0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restarts the countdown for a new wait time, together with its interval
    setRemaining(seconds ?? 0);
    if (!seconds || seconds <= 0) return;

    const id = setInterval(() => {
      setRemaining((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);

    return () => clearInterval(id);
  }, [seconds]);

  return remaining;
}

export function XPayFailureView({
  failureCode,
  message,
  reference,
  retryAfter,
  canRetry,
  onRetry,
  onChooseAnother,
  orderNumber,
}: XPayFailureViewProps) {
  const remaining = useRetryCountdown(retryAfter);
  const retryBlocked = remaining > 0;
  // FE-10: an apologetic screen has no business moving if the visitor asked it not to.
  const motionPresets = useXPayMotion();

  return (
    <motion.div {...motionPresets.enter(8)} className="space-y-4" role="alert" aria-live="polite">
      <div className="p-4 bg-red-50 border border-red-100 rounded-xl">
        <div className="flex items-start gap-3">
          <svg
            className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
          <div className="flex-1">
            <p className="font-body font-bold text-sm text-red-900 mb-1">
              {retryBlocked ? "Please wait a moment" : "Payment not completed"}
            </p>
            <p className="font-body text-sm text-red-700">{message}</p>

            {orderNumber && (
              <p className="font-body text-xs text-red-700/80 mt-2">
                Order <span className="font-bold">{orderNumber}</span> is still saved — you can pay
                for it from your orders page.
              </p>
            )}

            {/* D2 — the line that turns an undiagnosable complaint into a lookup. */}
            {reference && (
              <p className="font-body text-xs text-red-700/70 mt-2">
                Reference: <span className="font-mono">{reference}</span> — quote this to support.
              </p>
            )}

            {/* Machine code in dev only: useful when triaging, meaningless to a shopper. */}
            {process.env.NODE_ENV !== "production" && (
              <p className="font-body text-[10px] text-red-700/50 mt-1 font-mono">{failureCode}</p>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {canRetry && (
          <motion.button
            {...motionPresets.tap()}
            type="button"
            onClick={onRetry}
            disabled={retryBlocked}
            className={`px-6 py-3 font-body font-bold text-sm rounded-xl transition-all ${
              retryBlocked
                ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                : "bg-ibd-navy text-white hover:bg-ibd-navy/90"
            }`}
          >
            {retryBlocked ? `Try again in ${remaining}s` : "Try payment again"}
          </motion.button>
        )}

        <motion.button
          {...motionPresets.tap()}
          type="button"
          onClick={onChooseAnother}
          className="px-6 py-3 bg-gray-100 text-ibd-dark font-body font-bold text-sm rounded-xl hover:bg-gray-200 transition-all"
        >
          Choose Cash on Delivery or Bank Transfer
        </motion.button>
      </div>
    </motion.div>
  );
}
