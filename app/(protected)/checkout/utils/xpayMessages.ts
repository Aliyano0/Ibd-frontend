/**
 * Curated customer-facing copy and failure classification for XPay (spec 041 §8.3, §8.3b).
 *
 * One source of truth, shared by the server actions and the panel: the action must
 * not hand provider text to the client, and the view must not re-invent the
 * wording. Keeping both here means the copy and the *classification* cannot
 * disagree — which matters more than the copy, because the classification decides
 * whether we are allowed to say "failed" at all.
 *
 * Two rules encoded here, both from §8.3b:
 *
 *  1. **Never render the gateway's own message** (S6). Provider text names
 *     internal causes and is not written for customers.
 *  2. **A fault on our side must never read as "declined"** (§8.3b). A customer
 *     told "declined" calls their bank or tries another card — both wrong, and
 *     both damaging. Config/signing codes get the gateway-unavailable copy plus a
 *     COD switch instead.
 */

import type { XpayMethod } from '@/types/api';

/**
 * What the panel is allowed to do with a failure.
 *
 * Deliberately *not* a boolean: the difference between "definitely failed" and
 * "we don't know" is the difference between offering a retry and possibly
 * double-charging someone.
 */
export type XpayFailureOutcome =
  | 'definitive'
  | 'indeterminate'
  | 'gateway-unavailable'
  | 'method-unavailable'
  | 'already-paid';

export interface XpayFailureCopy {
  outcome: XpayFailureOutcome;
  /** Customer-facing text. Never provider text. */
  message: string;
  /** True when "Try payment again" may be offered for the same order */
  canRetry: boolean;
}

export const XPAY_MESSAGES = {
  DECLINED: 'Your payment was declined. Please try another card or a different payment method.',
  /**
   * A wallet failure we cannot attribute any further.
   *
   * §6.20 — the copy names the **middle** option the §6.19 round trip created: the retry
   * reopens the form with the details still in it, so "check your details" is now something
   * the customer can actually do before pressing Pay Now again, rather than a re-send of the
   * wallet number and CNIC the acquirer has just refused.
   */
  JAZZCASH_FAILED:
    "The JazzCash payment wasn't completed. You can try again, check your payment details, or use another method.",
  /**
   * §6.15 — JazzCash rejected the wallet details themselves.
   *
   * The one JazzCash failure where "try again" is useless advice on its own: the
   * customer's CNIC and wallet mobile number have to match, and nothing else they can
   * do will make the payment work. The backend reaches this code from the acquirer's
   * own `156` / details-mismatch response, and the wording here is **ours** — the
   * gateway's sentence is never rendered (§8.3b rule 1).
   */
  JAZZCASH_DETAILS_MISMATCH:
    "JazzCash couldn't match your wallet details, so the payment wasn't completed. Check that your JazzCash mobile number and CNIC are correct, then try again.",
  AUTH_FAILED:
    "We couldn't verify your identity with your bank, so the payment wasn't completed.",
  TIMED_OUT: 'The payment timed out before it completed. You can try again.',
  AMOUNT_MISMATCH:
    "We couldn't verify the payment amount, so the order wasn't confirmed. Our team has been notified.",
  ATTEMPT_LIMIT_REACHED:
    'Too many payment attempts for this order. Please choose Cash on Delivery or Bank Transfer.',
  INDETERMINATE_OUTCOME:
    "We're still confirming your last attempt. Please wait a moment and check again.",
  ORDER_NOT_PAYABLE: 'This order can no longer be paid. Please start a new checkout.',
  ALREADY_PAID: 'This order has already been paid.',
  GATEWAY_UNAVAILABLE:
    'Online payment is temporarily unavailable. Please choose Cash on Delivery or Bank Transfer.',
  METHOD_UNAVAILABLE: 'That payment method is not available right now. Please choose another one.',
  GENERIC: 'We could not complete your payment. Please try again.',
} as const;

/**
 * Codes that are **our** fault, not the customer's (§8.3b table 2).
 *
 * A bad API key, a signing bug, a malformed provider response and an internal
 * error all mean the same thing to a shopper: "not you, us". They are kept
 * distinct in logs, collapsed in the UI.
 */
const GATEWAY_FAULT_CODES = new Set([
  'PAYMENT_GATEWAY_DISABLED',
  'PAYMENT_GATEWAY_UNAVAILABLE',
  'PAYMENT_GATEWAY_ERROR',
  'PAYMENT_GATEWAY_MISCONFIGURED',
  'PAYMENT_ENVIRONMENT_MISMATCH',
  'INVALID_AUTHENTICATION',
  'INVALID_SIGNATURE',
  'INVALID_REQUEST',
  'PROVIDER_RESPONSE_MALFORMED',
  'INTERNAL_PAYMENT_ERROR',
  // The API's own 5xx (`ERROR_CODES.INTERNAL_ERROR`). It belongs here for the reason the
  // paragraph above gives: when our backend crashes mid-payment we do **not** know whether
  // money moved, so the one thing we must not do is tell the customer it failed. Without
  // this entry a 500 fell through to the generic branch — "we could not complete your
  // payment, please try again" with `canRetry: true` — which invites a retry for a payment
  // that may already have succeeded. §8.3b's rule is that our fault reads as *ours*:
  // gateway unavailable, COD / Bank Transfer offered, never a decline, never a blind retry.
  'INTERNAL_ERROR',
]);

/** Codes meaning the chosen method is unavailable — prompt a different one (§8.3b). */
const METHOD_UNAVAILABLE_CODES = new Set([
  'PROVIDER_METHOD_NOT_ENABLED',
  'UNSUPPORTED_PAYMENT_METHOD',
  'INVALID_PAYMENT_METHOD',
]);

/**
 * Codes whose outcome we genuinely do not know (§8.3). `confirming`, never
 * `failed` — the customer may already have been charged.
 */
const INDETERMINATE_CODES = new Set(['PROVIDER_TIMEOUT', 'NETWORK_ERROR', 'TIMEOUT']);


/**
 * Provider-derived reasons.
 *
 * The status view's `failureCode` comes from the provider's own status/reason
 * string, not from our `ERROR_CODES` enum, so a real decline arrives as something
 * like `declined` or `payment_failed`. We match substrings exactly as the
 * backend's mapper does (`xpay.mapper.ts`) so a decline cannot be misread as an
 * outage — or vice versa.
 */
const providerReasonMatches = (code: string): XpayFailureCopy | null => {
  if (code.includes('declin')) {
    return { outcome: 'definitive', message: XPAY_MESSAGES.DECLINED, canRetry: true };
  }
  if (code.includes('timed_out') || code.includes('timeout') || code.includes('timed out')) {
    return { outcome: 'definitive', message: XPAY_MESSAGES.TIMED_OUT, canRetry: true };
  }
  if (code.includes('jazzcash')) {
    return { outcome: 'definitive', message: XPAY_MESSAGES.JAZZCASH_FAILED, canRetry: true };
  }
  if (code.includes('authentic') || code.includes('3ds') || code.includes('3-d')) {
    return { outcome: 'definitive', message: XPAY_MESSAGES.AUTH_FAILED, canRetry: true };
  }
  return null;
};

/**
 * Resolve a backend failure code into what the panel may show and do.
 *
 * `ORDER_NOT_PAYABLE` / cap style codes deliberately return `canRetry: false`: the
 * backend has already decided another attempt is impossible, and offering a retry
 * that must fail is worse than offering the COD switch.
 */
export function classifyXpayFailure(code?: string | null, _method?: XpayMethod): XpayFailureCopy {
  const raw = (code || '').trim();
  if (!raw) {
    return { outcome: 'definitive', message: XPAY_MESSAGES.GENERIC, canRetry: true };
  }

  // Our enum codes are upper-snake; provider reasons are free-form.
  const normalised = raw.toUpperCase();

  if (GATEWAY_FAULT_CODES.has(normalised)) {
    return {
      outcome: 'gateway-unavailable',
      message: XPAY_MESSAGES.GATEWAY_UNAVAILABLE,
      canRetry: false,
    };
  }

  if (METHOD_UNAVAILABLE_CODES.has(normalised)) {
    return {
      outcome: 'method-unavailable',
      message: XPAY_MESSAGES.METHOD_UNAVAILABLE,
      canRetry: false,
    };
  }

  if (INDETERMINATE_CODES.has(normalised)) {
    return {
      outcome: 'indeterminate',
      message: XPAY_MESSAGES.GENERIC,
      // Not a retry: the existing attempt may still be settling
      canRetry: false,
    };
  }

  switch (normalised) {
    case 'AMOUNT_MISMATCH':
    case 'AMOUNT_REJECTED_BY_PROVIDER':
      // Alert-worthy for us (a rounding/unit bug), informative for the customer.
      return { outcome: 'definitive', message: XPAY_MESSAGES.AMOUNT_MISMATCH, canRetry: true };
    // ── §6.15: the codes the backend derives from the transaction verdict ──────
    //
    // These are matched explicitly rather than left to the substring pass below,
    // because two of them defeat it: `AUTH_FAILED` does not contain "authentic", and
    // `JAZZCASH_DETAILS_MISMATCH` contains "jazzcash" and would therefore be answered
    // with the general JazzCash copy — losing the only sentence that tells the
    // customer what to change.
    case 'JAZZCASH_DETAILS_MISMATCH':
      return {
        outcome: 'definitive',
        message: XPAY_MESSAGES.JAZZCASH_DETAILS_MISMATCH,
        canRetry: true,
      };
    case 'AUTH_FAILED':
    case 'AUTHENTICATION_FAILED':
      return { outcome: 'definitive', message: XPAY_MESSAGES.AUTH_FAILED, canRetry: true };
    case 'PAYMENT_FAILED':
      // A definitive failure with no actionable detail: retry is the honest offer.
      return { outcome: 'definitive', message: XPAY_MESSAGES.GENERIC, canRetry: true };
    case 'ATTEMPT_LIMIT_REACHED':
      return {
        outcome: 'definitive',
        message: XPAY_MESSAGES.ATTEMPT_LIMIT_REACHED,
        canRetry: false,
      };
    case 'INDETERMINATE_OUTCOME':
      return {
        outcome: 'indeterminate',
        message: XPAY_MESSAGES.INDETERMINATE_OUTCOME,
        canRetry: false,
      };
    case 'ORDER_NOT_PAYABLE':
      return { outcome: 'definitive', message: XPAY_MESSAGES.ORDER_NOT_PAYABLE, canRetry: false };
    case 'ALREADY_PAID':
      // Not a failure at all: resolve via status instead of charging again.
      return { outcome: 'already-paid', message: XPAY_MESSAGES.ALREADY_PAID, canRetry: false };
    case 'INVALID_PAYMENT_INTENT':
      // Stale intent — the retry silently mints a fresh one (§8.3b).
      return { outcome: 'definitive', message: XPAY_MESSAGES.GENERIC, canRetry: true };
    default:
      break;
  }

  return (
    providerReasonMatches(raw.toLowerCase()) ?? {
      outcome: 'definitive',
      message: XPAY_MESSAGES.GENERIC,
      canRetry: true,
    }
  );
}
