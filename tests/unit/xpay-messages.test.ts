/**
 * Failure classification and curated copy (spec 041 §8.3, §8.3b, S6, D2)
 *
 * `classifyXpayFailure` is the smallest file with the largest consequence in the
 * whole flow: it decides whether the customer is told **"your payment failed"** or
 * **"we are still confirming"**. Getting that wrong is how someone pays twice, so
 * the rules are pinned here rather than left to the panel's rendering:
 *
 *  - **S6** — the gateway's own text is never what a customer reads. Every branch
 *    returns one of our `XPAY_MESSAGES` strings, and the provider's raw reason is
 *    only ever *matched against*, never returned.
 *  - **§8.3b** — a fault on our side (bad key, bad signature, malformed response,
 *    5xx) must never read as a decline. Those collapse to one "unavailable"
 *    outcome with the COD/Bank-Transfer route and **no** retry.
 *  - **§8.3** — `TIMEOUT`/`NETWORK_ERROR`/`PROVIDER_TIMEOUT` mean *we do not know*:
 *    `indeterminate`, no retry, because the attempt may still be settling.
 *  - Cap and unpayable codes are `canRetry: false` on purpose: the backend has
 *    already decided another attempt cannot succeed, so offering one would be a
 *    button that must fail.
 */

import { describe, it, expect } from 'vitest';
import {
  classifyXpayFailure,
  XPAY_MESSAGES,
} from '@/app/(protected)/checkout/utils/xpayMessages';
import { ErrorCode } from '@/types/api';

/** Our own enum codes for gateway-side faults (§8.3b table 2). */
const GATEWAY_FAULT_CODES = [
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
  // The API's generic 5xx. Taken from the client's own error enum rather than written out,
  // so a rename of the code cannot leave this classifier matching a string nothing sends.
  ErrorCode.INTERNAL_ERROR,
];

const METHOD_UNAVAILABLE_CODES = [
  'PROVIDER_METHOD_NOT_ENABLED',
  'UNSUPPORTED_PAYMENT_METHOD',
  'INVALID_PAYMENT_METHOD',
];

const INDETERMINATE_CODES = ['PROVIDER_TIMEOUT', 'NETWORK_ERROR', 'TIMEOUT'];

describe('classifyXpayFailure — our fault never reads as a decline', () => {
  it.each(GATEWAY_FAULT_CODES)('%s → gateway-unavailable, no retry', (code) => {
    const copy = classifyXpayFailure(code);

    expect(copy.outcome).toBe('gateway-unavailable');
    expect(copy.message).toBe(XPAY_MESSAGES.GATEWAY_UNAVAILABLE);
    // A retry would charge nothing but also fix nothing; the COD route is the way out.
    expect(copy.canRetry).toBe(false);
  });

  it('keeps our enum codes case-insensitive (provider casing must not change the outcome)', () => {
    expect(classifyXpayFailure('invalid_signature').outcome).toBe('gateway-unavailable');
    expect(classifyXpayFailure('  Invalid_Signature  ').outcome).toBe('gateway-unavailable');
  });

  it('never returns provider text as the customer message (S6)', () => {
    const everyCode = [
      ...GATEWAY_FAULT_CODES,
      ...METHOD_UNAVAILABLE_CODES,
      ...INDETERMINATE_CODES,
    ];

    for (const code of everyCode) {
      const { message } = classifyXpayFailure(code);
      expect(message).not.toContain(code);
      expect(Object.values(XPAY_MESSAGES)).toContain(message);
    }
  });
});

describe('classifyXpayFailure — method unavailable', () => {
  it.each(METHOD_UNAVAILABLE_CODES)('%s → method-unavailable, no retry', (code) => {
    const copy = classifyXpayFailure(code);

    expect(copy.outcome).toBe('method-unavailable');
    expect(copy.message).toBe(XPAY_MESSAGES.METHOD_UNAVAILABLE);
    expect(copy.canRetry).toBe(false);
  });
});

describe('classifyXpayFailure — indeterminate outcomes are never "failed"', () => {
  it.each(INDETERMINATE_CODES)('%s → indeterminate with no retry', (code) => {
    const copy = classifyXpayFailure(code);

    expect(copy.outcome).toBe('indeterminate');
    expect(copy.canRetry).toBe(false);
  });

  it('gives INDETERMINATE_OUTCOME its own "still confirming" copy', () => {
    const copy = classifyXpayFailure('INDETERMINATE_OUTCOME');

    expect(copy.outcome).toBe('indeterminate');
    expect(copy.message).toBe(XPAY_MESSAGES.INDETERMINATE_OUTCOME);
    expect(copy.canRetry).toBe(false);
  });
});

describe('classifyXpayFailure — definitive failures', () => {
  it('treats a provider decline reason as a decline the customer can retry', () => {
    for (const reason of ['card_declined', 'declined', 'DECLINED', 'insufficient_funds_declined']) {
      expect(classifyXpayFailure(reason)).toMatchObject({
        outcome: 'definitive',
        message: XPAY_MESSAGES.DECLINED,
        canRetry: true,
      });
    }
  });

  it('maps provider timeout wording to the timeout copy', () => {
    for (const reason of ['timed_out', 'gateway timeout', 'TIMED OUT']) {
      expect(classifyXpayFailure(reason)).toMatchObject({
        outcome: 'definitive',
        message: XPAY_MESSAGES.TIMED_OUT,
        canRetry: true,
      });
    }
  });

  it('maps JazzCash and bank-authentication reasons', () => {
    expect(classifyXpayFailure('jazzcash_failed')).toMatchObject({
      message: XPAY_MESSAGES.JAZZCASH_FAILED,
      canRetry: true,
    });
    expect(classifyXpayFailure('3ds_authentication_failed')).toMatchObject({
      message: XPAY_MESSAGES.AUTH_FAILED,
      canRetry: true,
    });

    // §6.20 — the retry is a *review* now (§6.19): the form comes back with the details still
    // in it, so the copy names the middle option that round trip created. "Try again" alone
    // asked the customer to re-send the wallet number and CNIC the acquirer had just refused.
    expect(XPAY_MESSAGES.JAZZCASH_FAILED).toContain('check your payment details');
  });

  it('answers the §6.15 codes the backend derives from the transaction verdict', () => {
    // Two of these defeat the substring pass below, which is why the panel matches them
    // explicitly: `AUTH_FAILED` does not contain "authentic", and
    // `JAZZCASH_DETAILS_MISMATCH` contains "jazzcash" — so without a case of its own the
    // customer would get the general JazzCash copy instead of the one sentence that
    // tells them what to change before trying again.
    expect(classifyXpayFailure('JAZZCASH_DETAILS_MISMATCH')).toEqual({
      outcome: 'definitive',
      message: XPAY_MESSAGES.JAZZCASH_DETAILS_MISMATCH,
      canRetry: true,
    });

    // Our enum spelling and the provider's own wording must not diverge.
    for (const code of ['AUTH_FAILED', 'AUTHENTICATION_FAILED', 'authentication_failed']) {
      expect(classifyXpayFailure(code)).toEqual({
        outcome: 'definitive',
        message: XPAY_MESSAGES.AUTH_FAILED,
        canRetry: true,
      });
    }

    // A definitive failure with nothing actionable behind it: retry is the honest offer,
    // and the copy must not invent a reason.
    expect(classifyXpayFailure('PAYMENT_FAILED')).toEqual({
      outcome: 'definitive',
      message: XPAY_MESSAGES.GENERIC,
      canRetry: true,
    });
    expect(classifyXpayFailure('JAZZCASH_FAILED')).toEqual({
      outcome: 'definitive',
      message: XPAY_MESSAGES.JAZZCASH_FAILED,
      canRetry: true,
    });
  });

  it('never answers a definitive failure with the decline copy (§8.3b rule 2)', () => {
    // "Declined" sends a customer to their bank. A wallet that never reached one, or a
    // failure we cannot attribute, must not be dressed up as an issuer decision.
    for (const code of [
      'JAZZCASH_FAILED',
      'JAZZCASH_DETAILS_MISMATCH',
      'PAYMENT_FAILED',
      'AUTH_FAILED',
    ]) {
      // Our copy may *mention* JazzCash; it must never read as a bank decline.
      expect(classifyXpayFailure(code).message).not.toMatch(/declined/i);
    }
  });

  it('flags an amount mismatch as alert-worthy but retryable', () => {
    for (const code of ['AMOUNT_MISMATCH', 'AMOUNT_REJECTED_BY_PROVIDER']) {
      expect(classifyXpayFailure(code)).toMatchObject({
        outcome: 'definitive',
        message: XPAY_MESSAGES.AMOUNT_MISMATCH,
        canRetry: true,
      });
    }
  });

  it('refuses a retry the backend has already ruled out', () => {
    expect(classifyXpayFailure('ATTEMPT_LIMIT_REACHED')).toMatchObject({
      message: XPAY_MESSAGES.ATTEMPT_LIMIT_REACHED,
      canRetry: false,
    });
    expect(classifyXpayFailure('ORDER_NOT_PAYABLE')).toMatchObject({
      message: XPAY_MESSAGES.ORDER_NOT_PAYABLE,
      canRetry: false,
    });
  });

  it('treats ALREADY_PAID as its own outcome so the panel re-checks status instead', () => {
    expect(classifyXpayFailure('ALREADY_PAID')).toEqual({
      outcome: 'already-paid',
      message: XPAY_MESSAGES.ALREADY_PAID,
      canRetry: false,
    });
  });

  it('lets a stale intent be retried (the retry mints a fresh one)', () => {
    expect(classifyXpayFailure('INVALID_PAYMENT_INTENT')).toMatchObject({
      outcome: 'definitive',
      message: XPAY_MESSAGES.GENERIC,
      canRetry: true,
    });
  });
});

describe('classifyXpayFailure — unknown input stays honest', () => {
  it('falls back to the generic copy for an unrecognised code', () => {
    for (const code of ['SOMETHING_NEW_FROM_THE_PROVIDER', 'E42']) {
      expect(classifyXpayFailure(code)).toEqual({
        outcome: 'definitive',
        message: XPAY_MESSAGES.GENERIC,
        canRetry: true,
      });
    }
  });

  it('treats a missing code as a definitive generic failure', () => {
    for (const missing of [undefined, null, '', '   ']) {
      expect(classifyXpayFailure(missing)).toEqual({
        outcome: 'definitive',
        message: XPAY_MESSAGES.GENERIC,
        canRetry: true,
      });
    }
  });

  it('ignores the (currently unused) method argument rather than keying copy off it', () => {
    expect(classifyXpayFailure('DECLINED', 'jazzcash')).toEqual(
      classifyXpayFailure('DECLINED', 'card'),
    );
  });
});