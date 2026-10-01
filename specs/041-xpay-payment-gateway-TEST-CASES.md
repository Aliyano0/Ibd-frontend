# Test Cases: Spec 041 — XPay Embedded Payment Gateway (Frontend)

**Spec:** `specs/041-xpay-payment-gateway.md`
**Scope:** Frontend Phases 1–6 (audit fixes, payment option, element/confirmation, result states, checkout wiring)
**Last automated run:** 2026-09-30 (WSL Ubuntu-22.04, Node via `npx`)
**Status:** 🟢 **Automated suites green — 11 suites / 129 cases (was 3 / 20 before the 2026-09-28 suites, §Suite D–K)** · 🟢 **the two 2026-09-29 additions pin the customer-facing half of the backend's new §6.15 transaction verdict** (`JAZZCASH_DETAILS_MISMATCH` / `AUTH_FAILED` / `PAYMENT_FAILED`, and that no definitive failure may read as a bank decline — §8.3b rule 2, `041-Progress.md` §6.14) · 🟢 **Suite J closes a real checkout blocker found on the dev server: `POST /orders` was sending `paymentMethod: 'XPAY'`, which the backend enum rejects** · 🟢 **Suite K closes the second one: the panel resolved a freshly placed order as an in-flight payment, so it opened on the pending view with no card form and no way to pay (§6.9 of `041-Progress.md`)** · 🟢 **§Suite K-2 closes the *failed* half of the same reading, the one the staging run sheet filed as M7/M10: a declined attempt never settled, because the panel read the order's `paymentStatus` and ignored the attempt's `failureCode` (§6.18)** · 🟢 **§Suite K-3 closes the click after that one: §Suite K-2's own retry button re-submitted the details the provider had just refused, because the element is deliberately never unmounted (§4.2) — the retry now reopens the form and **Pay Now** is the only click that creates an intent (§6.19)** · 🟢 **§Suite K-3's third case closes what that retry then exposed in the *same* sitting: the form came back with the details still in it and *Pay Now* greyed out, because `startAttempt` cleared the element's readiness on a path that never re-mounts the element — readiness is the element's to report, and the panel's only two clears are the ones that replace it (§6.20, TC-041-FE-108)** · 🟢 **§Suite M-3 records the FE-12 *second* run**: it found the violation that would have **broken checkout entirely** — `connect-src` was missing **our own API origin** (the browser fetches `/csrf-token` directly, so F5's "server actions only" premise was false) — and a `next dev`-only `'unsafe-eval'` report from React's development server-components client. Both corrected: the API origin is now **derived** from `NEXT_PUBLIC_API_URL`, and `'unsafe-eval'` is dev-only, so the zero-violation check must now be run against a **production build** · 🟡 sandbox cases FE-1…FE-12 pending a test-account run (**FE-7 half-asserted, FE-10 implemented + asserted, FE-6's poll cap now asserted, FE-2 now asserted at unit level** — see Suites F, I, K, K-2 and K-3) · 🟡 **one gate left: FE-12's final run, against a production build (below)**

---

## Test Environment Setup

**Prerequisites:**
- [X] `npx tsc --noEmit` clean
- [X] `npx next build` clean (`✓ Compiled successfully`)
- [X] `npx vitest run` for the suites listed below
- [ ] XPay **stage** credentials (`XPAY_ENABLED=true`, stage API key/account) on the backend
- [X] Staging capture of XPay iframe origins (FE-Q1) — done 2026-09-30, and the allow-list was then corrected twice by observed console output (§Suite M-2, §Suite M-3)
- [ ] DevTools console + network open for the manual runs

**Commands used:**
```bash
cd ibd-frontend
npx tsc --noEmit
npx next build
# the 041 set — 11 suites / 129 cases
npx vitest run tests/components/checkout/PaymentStep.test.tsx \
               tests/integration/checkout-xpay-path.test.tsx \
               tests/unit/audit-fixes-f1-f3.test.ts \
               tests/unit/xpay-csp.test.ts \
               tests/unit/xpay-messages.test.ts \
               tests/unit/xpay-sdk-loader.test.ts \
               tests/unit/xpay-element-mount.test.tsx \
               tests/components/checkout/XPayFailureView.test.tsx \
               tests/unit/xpay-motion.test.tsx \
               tests/unit/checkout-order-payment-method.test.tsx \
               tests/unit/xpay-panel-resume.test.tsx
# the whole repo, for the surrounding picture
npx vitest run
```

---

## Suite A — PaymentStep (spec §2.2, §8.2, §9)

File: `tests/components/checkout/PaymentStep.test.tsx` — **8/8 pass**

| ID | Case | Expected | Result |
|---|---|---|---|
| TC-041-FE-01 | Gateway config allows online payment | Three options render (COD, Bank Transfer, Pay Online) with the "Recommended" badge | ✅ Pass |
| TC-041-FE-02 | Config call did not confirm the gateway | Online option is **absent**; COD + Bank Transfer unaffected (§8.2 fail-safe) | ✅ Pass |
| TC-041-FE-03 | Breaker OPEN (`gatewayUnavailable`) | Option is visible but `aria-disabled="true"`, badge reads "Temporarily unavailable", reason text is linked via `aria-describedby`, and tapping it does **not** select it | ✅ Pass |
| TC-041-FE-04 | Keyboard selection (§9) | The option carries a real radio: focus + `Space` selects it | ✅ Pass |
| TC-041-FE-05 | Online selected | Account/receipt UI is gone; the "nothing is charged until you confirm" notice is shown; radio is checked | ✅ Pass |
| TC-041-FE-06 | Online selected → continue | No client-side validation blocks "Review Order" (the element owns validation) | ✅ Pass |
| TC-041-FE-07 | COD regression | "Payment on Delivery" notice + continue enabled, unchanged | ✅ Pass |
| TC-041-FE-08 | Bank Transfer regression | Gated on account **and** receipt; receipt area only offered after an account is chosen; accounts fetched lazily | ✅ Pass |

---

## Suite B — CheckoutClient XPay path (spec §2.1, §6.5, §8.2)

File: `tests/integration/checkout-xpay-path.test.tsx` — **6/6 pass**

| ID | Case | Expected | Result |
|---|---|---|---|
| TC-041-FE-09 | Config fetch succeeds | `getXpayConfig` is called once and `showXpay` reaches PaymentStep | ✅ Pass |
| TC-041-FE-10 | Config fetch **throws** | `showXpay` stays false — the option is hidden, not shown-then-broken | ✅ Pass |
| TC-041-FE-11 | `xpay` order placed | Panel opens with the real order context (id, number, total, config, guest email, CSRF pair) and the **success screen is not** rendered | ✅ Pass |
| TC-041-FE-12 | Cart retention before PAID (§6.5) | `clearCart` is **not** called | ✅ Pass |
| TC-041-FE-13 | Backend confirms PAID | Cart cleared exactly once, success screen shows the order number, panel unmounted | ✅ Pass |
| TC-041-FE-14 | Switch to COD from the panel | Returns to the payment step with `method: 'cod'`, cart intact, no success screen | ✅ Pass |

> **Regression value note:** TC-041-FE-11…14 were mutation-checked — re-introducing the
> "set the order number at submission time" bug turns all four red.

---

## Suite C — Audit fixes F1–F3 (Phase 1)

File: `tests/unit/audit-fixes-f1-f3.test.ts` — **7/7 pass**

| ID | Case | Expected | Result |
|---|---|---|---|
| TC-041-FE-15 | F1 | `next.config.ts` keeps `images.dangerouslyAllowSVG === false` and the sandbox CSP | ✅ Pass |
| TC-041-FE-16 | F2 | `auth.config.ts` contains exactly one `console.log`, guarded by `NODE_ENV !== 'production'` | ✅ Pass |
| TC-041-FE-17 | F2 | No `console.*` call in `auth.config.ts` references a token/expiry/email **value** (literal reason labels are allowed) | ✅ Pass |
| TC-041-FE-18 | F3 | A legacy `csrf-signature` key in `sessionStorage` is purged on mount (`purgeLegacyCsrfSignature()`) | ✅ Pass |
| TC-041-FE-19 | F3 | `getCSRFTokenPair()` returns the pair **without** writing anything to storage | ✅ Pass |
| TC-041-FE-20 | F3 | A non-OK response resolves to `null` instead of throwing | ✅ Pass |
| TC-041-FE-112 | F3 / 2.2l | **No client module calls the backend:** `lib/csrf.ts` contains no `fetch(` call, does not name the API base variable, and no longer exports the cookie reader — the HF Space free tier cannot carry custom headers on a browser→backend request, so this is a deployment constraint, not a style rule | ✅ Pass |

---

## Suite D — Failure classification (spec §8.3, §8.3b, S6)

File: `tests/unit/xpay-messages.test.ts` — **32/32 pass**

The smallest file with the largest consequence: it decides whether the customer reads
*"your payment failed"* or *"we are still confirming"*. Every rule is pinned, including the
ones that protect against **our** faults reading as a decline.

| ID | Case | Expected | Result |
|---|---|---|---|
| TC-041-FE-21 | All **eleven** gateway-side codes (`PAYMENT_GATEWAY_*`, `INVALID_SIGNATURE`, `PROVIDER_RESPONSE_MALFORMED`, **`INTERNAL_ERROR`**, …) | `gateway-unavailable` + the COD/Bank-Transfer copy, **`canRetry: false`** — never "declined" | ✅ Pass |
| TC-041-FE-22 | Our enum codes in any casing / with padding | The same outcome — provider casing cannot change what the customer is told | ✅ Pass |
| TC-041-FE-23 | **S6** — every classified code | The message is always one of our `XPAY_MESSAGES` strings and never contains the raw code | ✅ Pass |
| TC-041-FE-24 | Method-unavailable codes (`PROVIDER_METHOD_NOT_ENABLED`, `UNSUPPORTED_PAYMENT_METHOD`, `INVALID_PAYMENT_METHOD`) | `method-unavailable`, no retry | ✅ Pass |
| TC-041-FE-25 | Indeterminate codes (`PROVIDER_TIMEOUT`, `NETWORK_ERROR`, `TIMEOUT`) | `indeterminate`, **no retry** — the attempt may still be settling | ✅ Pass |
| TC-041-FE-26 | `INDETERMINATE_OUTCOME` | Its own "we're still confirming" copy, no retry | ✅ Pass |
| TC-041-FE-27 | Provider decline wording (`declined`, `card_declined`, `insufficient_funds_declined`) | `definitive` + DECLINED copy, retry offered | ✅ Pass |
| TC-041-FE-28 | Provider timeout wording (`timed_out`, `gateway timeout`, `TIMED OUT`) | `definitive` + TIMED_OUT copy | ✅ Pass |
| TC-041-FE-29 | `jazzcash_*` and `3ds_`/`authentic*` reasons | JAZZCASH_FAILED / AUTH_FAILED, retry offered | ✅ Pass |
| TC-041-FE-30 | `AMOUNT_MISMATCH` / `AMOUNT_REJECTED_BY_PROVIDER` | Alert-worthy copy, retryable | ✅ Pass |
| TC-041-FE-31 | `ATTEMPT_LIMIT_REACHED`, `ORDER_NOT_PAYABLE` | No retry — the backend has already ruled another attempt out | ✅ Pass |
| TC-041-FE-32 | `ALREADY_PAID` | Its own outcome so the panel re-checks status instead of charging again | ✅ Pass |
| TC-041-FE-33 | `INVALID_PAYMENT_INTENT` | Retryable (the retry mints a fresh intent) | ✅ Pass |
| TC-041-FE-34 | Unknown / missing code | Definitive + generic copy; a missing code is still definitive | ✅ Pass |
| TC-041-FE-35 | The unused `method` argument | Ignored — copy is never keyed off it | ✅ Pass |
| TC-041-FE-92 | **The §6.15 codes** — `JAZZCASH_DETAILS_MISMATCH`, `AUTH_FAILED` / `AUTHENTICATION_FAILED`, `PAYMENT_FAILED`, `JAZZCASH_FAILED` | The exact curated copy with `canRetry: true`; two of them defeat the substring pass and so are matched explicitly — `AUTH_FAILED` does **not** contain `authentic`, and `JAZZCASH_DETAILS_MISMATCH` contains `jazzcash`, so without its own case the customer would get the general JazzCash copy instead of the one sentence naming what to change | ✅ Pass |
| TC-041-FE-93 | **§8.3b rule 2** — every definitive wallet/attribution failure | Our copy may *mention* JazzCash, but it must **never read as a bank decline**: "declined" sends a customer to an issuer that was never involved | ✅ Pass |

> **IDs 92 and 93 sit here, not after 35, deliberately.** Rows are appended in creation order and these two
> were added on 2026-09-29, so they take the next free numbers; inserting them as 35a/35b would break the one
> thing the IDs are for. Renumbering Suites E–L to close the gap is worse still, because `TC-041-FE-21`,
> `-55` and `-80…-84` are cited by name in `041-Progress.md` §6.7/§6.12 and the frontend spec.

---

## Suite E — SDK loader (spec §4.1, §8.5, **S8**)

File: `tests/unit/xpay-sdk-loader.test.ts` — **12/12 pass**

Third-party JavaScript is being injected into the checkout page, so the loader's rules are
security rules. jsdom never fetches external scripts, so each case drives the injected tag's
`load`/`error` events explicitly — which also makes the timeout race deterministic. Every case
gets a **fresh module registry**, because the in-flight promise is memoised at module scope.

| ID | Case | Expected | Result |
|---|---|---|---|
| TC-041-FE-36 | **S8** allow-list | HTTPS on `js.xstak.com` and its subdomains accepted; plain HTTP, other hosts, the `js.xstak.com.evil.com` suffix trick, `javascript:`, junk and empty all refused | ✅ Pass |
| TC-041-FE-37 | Panel disabled | `idle`, and **nothing is injected** | ✅ Pass |
| TC-041-FE-38 | Non-allow-listed URL from config | `failed` **and no script tag exists** — a tampered config cannot inject anything | ✅ Pass |
| TC-041-FE-39 | Missing SDK URL | `failed`, nothing injected | ✅ Pass |
| TC-041-FE-40 | Script loads | `loading` → one tag (`src`, `async`) → `ready` | ✅ Pass |
| TC-041-FE-41 | Script errors | `failed` | ✅ Pass |
| TC-041-FE-42 | Hanging CDN | `failed` exactly at the 10 s budget — never "stuck loading" | ✅ Pass |
| TC-041-FE-43 | A load that lands **after** the timeout | Still `failed` — the panel has already sent the customer to COD/BT | ✅ Pass |
| TC-041-FE-44 | `retryLoad` after a failure | A **new** tag and back to `loading` — the cached rejection is not replayed | ✅ Pass |
| TC-041-FE-45 | `window.XPay` already present | `ready` with no injection | ✅ Pass |
| TC-041-FE-46 | Two concurrent mounts | Exactly one script tag, both hooks reach `ready` | ✅ Pass |

---

## Suite F — Element mount + readiness (spec §4.2, §4.6, §3.4, **S1/S2**)

File: `tests/unit/xpay-element-mount.test.tsx` — **18/18 pass**

Where third-party JS meets our checkout, so the assertions are about *imperative* behaviour a
re-render can break — and about what may be handed to the SDK.

| ID | Case | Expected | Result |
|---|---|---|---|
| TC-041-FE-47 | Readiness payload shapes (FE-Q4 still open) | `valid` / `isValid` / `complete` are each read; non-boolean values are skipped | ✅ Pass |
| TC-041-FE-48 | Unrecognised payload | `null` from the interpreter so the shape can be logged, **and the callback itself counts as "submittable"** | ✅ Pass |
| TC-041-FE-49 | **S1/S2** constructor call | `{ publishableKey, accountId }` and nothing else — the serialised options match no `secret`/`hmac`/`apiKey` | ✅ Pass |
| TC-041-FE-50 | Element mount | `#xpay-element` with `paymentMethods: ['card']` **explicitly** (omitting it would ignore the toggle) | ✅ Pass |
| TC-041-FE-51 | Instance hand-over | The live instance reaches the state machine's ref | ✅ Pass |
| TC-041-FE-52 | `sdkReady` false / missing key / missing account | No constructor call, no element call | ✅ Pass |
| TC-041-FE-53 | SDK global absent | Nothing constructed (and no throw) | ✅ Pass |
| TC-041-FE-54 | Parent re-render with a **new callback identity** | **No re-mount** (a re-mount would wipe a half-typed card number) — but the newest callback runs | ✅ Pass |
| TC-041-FE-55 | Method switch Card → JazzCash (§4.6) | Re-mount: second element call with `['jazzcash']`, and the container was **empty** beforehand — the old iframe is torn out, not layered | ✅ Pass |
| TC-041-FE-56 | Unmount | No iframe left in the document; the shared instance is cleared | ✅ Pass |

---

## Suite G — Failure view (spec §8.3b, **D2**, **D4**)

File: `tests/components/checkout/XPayFailureView.test.tsx` — **9/9 pass**

The screen shown when we *know* nothing was charged: honest copy, a support reference, and a way
forward.

| ID | Case | Expected | Result |
|---|---|---|---|
| TC-041-FE-57 | Announcement | `role="alert"`, `aria-live="polite"`, curated message shown | ✅ Pass |
| TC-041-FE-58 | **S6** provider text | The gateway's own wording is never rendered — only our message | ✅ Pass |
| TC-041-FE-59 | **D2** reference | Shown as "Reference: … quote this to support" when the backend supplies one; absent when it does not | ✅ Pass |
| TC-041-FE-60 | Order reassurance | The "order is still saved" line appears when the order number is known | ✅ Pass |
| TC-041-FE-61 | Machine code | Rendered as a separate muted line (triage only), never as the customer message | ✅ Pass |
| TC-041-FE-62 | **D4** countdown | Button disabled and counting (`Try again in 3s → 2s`), heading switches to "Please wait a moment", button enables at zero | ✅ Pass |
| TC-041-FE-63 | Countdown floor | Never counts below zero | ✅ Pass |
| TC-041-FE-64 | No delay supplied | Retry is immediately usable and fires `onRetry` | ✅ Pass |
| TC-041-FE-65 | `canRetry: false` | No retry button at all — but the COD/Bank-Transfer switch is always present and fires | ✅ Pass |

---

## Suite I — Reduced motion (spec §8.4 accessibility row / **FE-10**)

File: `tests/unit/xpay-motion.test.tsx` — **8/8 pass**

FE-10 was filed as a sandbox case ("`prefers-reduced-motion` honoured") and sat unexecuted
with the rest of the manual matrix — but the preference was never **implemented**: a
`motion-safe`/`motion-reduce` sweep over `app/`, `components/` and `styles/` returned
**zero** hits against **72** `motion.*` animation props in the checkout, so there was
nothing to observe. That gap is now closed for the XPay surfaces, which is the 041
deliverable: `app/(protected)/checkout/utils/xpayMotion.ts` is the single place that reads
the preference, and the panel and the failure view spread its presets.

Both halves are pinned, because a "reduced motion" change that also removes the motion
everyone else sees would be a regression, not a fix.

| ID | Case | Expected | Result |
|---|---|---|---|
| TC-041-FE-66 | No preference set | The real motion stays: entrance offset (`8px`/`14px`) and press-scale `0.97` | ✅ Pass |
| TC-041-FE-67 | Preference **set** | Entrance arrives at rest (`initial: false` — framer-motion renders at the target instead of travelling) and the press-scale preset is empty | ✅ Pass |
| TC-041-FE-68 | An unreadable preference (`null`, as `useReducedMotion` returns before the media query resolves) | Treated as "not reduced" — a missing preference must not silently disable the motion | ✅ Pass |
| TC-041-FE-69 | Failure view, default | Wrapper fades in; both buttons carry the press-scale | ✅ Pass |
| TC-041-FE-70 | Failure view, reduced | Wrapper `initial: false`, **no** press-scale anywhere — and the copy/controls are all still rendered | ✅ Pass |
| TC-041-FE-71 | Failure view, reduced | Still fully operable: the retry button fires `onRetry` | ✅ Pass |
| TC-041-FE-72 | Payment panel, default | Wrapper fades in with its `14px` offset; Pay Now carries the press-scale | ✅ Pass |
| TC-041-FE-73 | Payment panel, reduced | Wrapper at rest, no element with a press-scale, panel fully rendered | ✅ Pass |

> **Scope, stated rather than implied:** this covers the XPay surfaces only. The other
> animated checkout components (`CheckoutGate`, `PaymentStep`, `ShippingStep`,
> `GuestAccountCreation`, `PromoCodeInput`, …) still animate regardless — a broader
> accessibility task that is **not** part of 041, and is recorded as such in
> `041-Progress.md`.
>
> **Why the assertions are on props, not on the DOM:** this suite installs its own
> `motion/react` mock that mirrors `initial`/`whileTap` onto data attributes, because the
> shared mock in `tests/setup.tsx` strips motion props before rendering and they would
> otherwise be invisible. The shared mock now also exports `useReducedMotion` (defaulting
> to `false`), so every existing suite keeps exercising the animated path.

---

## Suite J — The payment method `POST /orders` receives (spec §5.4) — **the `'XPAY'` blocker**

File: `tests/unit/checkout-order-payment-method.test.tsx` — **6/6 pass**

This suite exists because of a real failure reported from the dev server: pressing **Continue to
Payment** answered `422 Validation failed`, so the order was never created and the payment panel
never opened. The cause was one expression in
`app/(protected)/checkout/hooks/useOrderSubmission.ts`:

```ts
paymentMethod: formData.payment.method.toUpperCase() as 'COD' | 'BANK_TRANSFER' | 'XPAY_ONLINE',
```

`.toUpperCase()` is correct for `'cod'` and `'bank_transfer'`, and **wrong for `'xpay'`** — the UI's
value became `'XPAY'`, which is not a member of the backend's `paymentMethod` enum
(`COD | BANK_TRANSFER | XPAY_ONLINE`, `ibd-backend/src/validators/order.validator.ts`). The `as …`
cast is why `tsc` stayed quiet, and every existing suite mocks `placeOrder`, so nothing had ever read
the argument. The mapping is now an annotated `Record` (`API_PAYMENT_METHOD`), so an unmapped UI
method is a compile error rather than a 422 discovered in a browser.

| ID | Case | Expected | Result |
|---|---|---|---|
| TC-041-FE-74 | `cod` | Payload carries `'COD'` | ✅ Pass |
| TC-041-FE-75 | `bank_transfer` | Payload carries `'BANK_TRANSFER'` | ✅ Pass |
| TC-041-FE-76 | `xpay` | Payload carries `'XPAY_ONLINE'`, **and** the value is asserted against the backend's enum list rather than today's spelling | ✅ Pass |
| TC-041-FE-77 | The historical tripwire | `'XPAY'` is never sent — the exact string that produced the 422 | ✅ Pass |
| TC-041-FE-78 | Bank-transfer payload completeness | `paymentAccountSelected` + `receiptToken` are still spread in — the backend's `superRefine` rejects a `BANK_TRANSFER` order without both | ✅ Pass |
| TC-041-FE-79 | Online payload shape | An `xpay` payload carries **no** bank-transfer fields | ✅ Pass |

> **Mutation-checked, as TC-041-FE-11…14 were.** Restoring `.toUpperCase()` (or reverting the map's
> `xpay` entry to `'XPAY'`) turns TC-041-FE-76 and -77 red with the reported symptom, which is how the
> tripwire itself was verified before this row was written.

---

## Suite K — Resolving panel state from the **order** (spec §8.3 A5/C1, §8.4) — **the panel that could not be paid**

File: `tests/unit/xpay-panel-resume.test.tsx` — **10/10 pass** (§Suite K-2 and §Suite K-3 add five cases to the five below)

This suite exists because of the **second** dev-server failure, the one §6.8's fix exposed: with `POST
/orders` finally accepting `'XPAY_ONLINE'`, the panel mounted — and opened on the *pending* view instead of
the card form. That view tells the customer not to pay again and has **no Pay Now**, so the order could not
be paid online at all; **Check again** re-entered the same state, and `POST /payments/xpay/intent` was never
called once in the whole session.

The cause was one clause in `app/(protected)/checkout/hooks/useXPayPayment.ts`:

```ts
if (response.success && response.data && applyStatusView(response.data)) return;
beginConfirming(null);   // everything else — including a fresh, unpaid order — became "confirming"
```

`applyStatusView` returns true only for a **settled** outcome or a `requires_action` prompt it can attach to
an intent it already holds, so every freshly placed order fell through to `confirming`: the element is
hidden (`hideElement` includes it), the poll loop spends its whole 24-attempt / ~60 s budget, and the loop
then parks on `pending`. The backend had already said which case this was — `hasLiveAttempt: false`,
alongside `attempts: 0` and `canRetry: true` — and **nothing in the app read it**: the recovery view was
fetched on mount and then discarded.

The fixture is the **exact body from the backend's HTTP log** for a live guest checkout:

```json
{"orderStatus":"PENDING","paymentStatus":"PENDING","piStatus":null,"attempts":0,
 "hasLiveAttempt":false,"canRetry":true,"attemptsRemaining":5}
```

| ID | Case | Expected | Result |
|---|---|---|---|
| TC-041-FE-80 | Fresh order, nothing in flight | The **element is mounted and visible** (not inside the `hidden` wrapper used by the result views), Pay Now is enabled once the element reports readiness, and **neither** the `confirming` copy nor the `pending` copy is rendered. Exactly **one** status call is made | ✅ Pass |
| TC-041-FE-81 | …and then two minutes of wall clock | Still **one** status call, still the form: no poll loop was started, and the panel never reaches `pending` | ✅ Pass |
| TC-041-FE-82 | `piStatus: 'requires_action'` with `hasLiveAttempt: true` | `"Confirming your payment…"` is shown, **Pay Now is absent** (no second charge while the first may still land), and the poll loop is running | ✅ Pass |
| TC-041-FE-83 | The status read fails (`success: false`) | Still `confirming` — a read we could not make is **unknown**, never "nothing in flight" (§8.3) | ✅ Pass |
| TC-041-FE-84 | **Check again** after an exhausted poll budget | Re-asks with **`refresh: true`** (the backend retrieves the live resource from XPay, §5.2) and resolves to the **payment form** with Pay Now — the retry §8.4 promises | ✅ Pass |

> **Mutation-checked.** Restoring the old clause (`applyStatusView` false → `beginConfirming`) turns
> **TC-041-FE-80, -81 and -84** red with the customer-visible symptoms — the pending copy where the form
> should be, and no intent ever created — while **-82 and -83 stay green**. Those two are the counter-cases
> that stop the fix becoming "always show the payment form", which would invite a second payment while the
> first may still settle.

**Why the fix is a single condition.** §8.4 already distinguishes the two situations and the status view
carries the field that separates them: `hasLiveAttempt` → "still confirming" + **Check again**; no live
attempt (with `canRetry`) → the form, where Pay Now mints a new intent for the **same** order — that *is*
"Try payment again", with no new UI. The new `returnToPaymentForm` only moves `pending → ready`, so the
config/SDK-owned pre-submission states (`initializing` / `ready` / `unavailable`) and every in-flight state
(`preparing` / `submitting` / `confirming` / `actionRequired`) are untouched: a late status response can
never pull a form out from under a customer whose card is mid-flight, and this also stops the poll loop,
whose key is derived from the panel state.

---

## §Suite K-2 — The *failed* half the panel could not see: the attempt's verdict, not the order's status (2026-09-30)

Same file, **+2 cases** (TC-041-FE-104/-105). This is the defect the **staging run sheet** recorded as
**M7** ("*It just stucks on loading and says \"Confirming your payment…\" This normally takes a few seconds.
Please keep this page open.*") and **M10** ("*Stuck on confirming payment loading. All the failure and retry
offered flows are behaving the same way*"), and the diagnosis came from the **rows**, not from theory
(`scripts/_tmp-inspect-xpay-failures.ts`, since deleted): the failed attempts were recorded exactly as
designed — `XPayPaymentAttempt.failureCode` set, `Payment.paymentStatus = 'FAILED'` — and the panel still
never left `confirming`.

**The cause was the mirror image of §Suite K's.** The same branch that now reads `hasLiveAttempt` read only
`paymentStatus` to decide *failure*, and that field is the **order's**:

```ts
if (view.paymentStatus === 'PAID')  { … }
if (view.paymentStatus === 'FAILED') { … }   // the ORDER's status — never FAILED for a failed attempt
```

**Backend §9.1 is explicit that a failed *attempt* is not a failed *order*** — `markIntentFailed` leaves the
order `PENDING` on purpose (the customer may retry, often with a different method; restocking is the
abandoned sweep's job, and restocking here would release stock while the customer is still trying). Only the
`Payment` row moves to `FAILED`, carrying the curated `failureCode`. So the verdict was on the wire the whole
time and nothing read it:

| What the backend said | What the panel did before the fix |
|---|---|
| `paymentStatus: 'PENDING'` (order) · `piStatus: 'requires_payment_method'` · `failureCode: 'DECLINED'` · `hasLiveAttempt: false` · `canRetry: true` | discarded it — `applyStatusView` false → kept polling → 24 attempts / ~60 s → **`pending`**: *"please don't try to pay again, as that could charge you twice"*, shown to a customer whose card had just been declined |

This is also why the backend's two §6.15 fixes could not have finished the job on their own: applying the
failure to the rows (webhook **and** `?refresh=1`) is necessary but not sufficient — the view reports
`order.paymentStatus`, so the *client* is the only place the attempt-level verdict can be honoured.

| ID | Case | Expected | Result |
|---|---|---|---|
| TC-041-FE-104 | A recorded failure on the attempt, order still `PENDING` (`piStatus: 'requires_payment_method'`, `failureCode: 'JAZZCASH_DETAILS_MISMATCH'`, `hasLiveAttempt: false`) | The **failure view**, in our own wording (`JazzCash couldn't match your wallet details…`) with **Try payment again** — *not* the `confirming` or `pending` views. Exactly **one** status call: the verdict settled the panel, so no poll loop was started | ✅ Pass |
| TC-041-FE-105 | The same verdict mid-flow: submission resolves `error: false` (submitted, §4.4), the poll by PaymentIntent id returns the decline | The poll settles on the **failure view** (`DECLINED` → *"Your payment was declined…"*), Pay Now's replacement **Try payment again** is offered, and **two minutes of wall clock** produce no further poll — before the fix the loop spent its full budget on `pending` | ✅ Pass |

> **Mutation-checked the same way.** Gating the new branch off (`if (false && …)`) turns **TC-041-FE-104 and
> -105 red** at the exact assertions quoted above, while all five §Suite K cases stay green — so the two
> defects are pinned independently, and neither fix can quietly become the other.

**Why `hasLiveAttempt` is part of the condition rather than implied.** It fails **safe**: if an attempt is
ever genuinely still settling, the live half wins and the panel keeps watching, because an outcome that may
still become `PAID` must never be pre-empted by a failure already recorded (§8.3's rule, and the reason
`pending` is terminal-ish rather than terminal). In practice the two can only co-occur with a *stale*
`failureCode` — it is cleared when a new intent is created — and requiring both states the intent instead of
relying on a backend invariant a future editor cannot see.

> **Not yet confirmed against the provider.** The fix is proven by the payload the backend actually returned
> (the shape above is the §5.2b contract) and by both status routes sharing `buildStatusView`. What no unit
> test can do is re-run **M7** and **M10** in the sandbox: a decline and a JazzCash failure must now land on
> the failure view **in the live flow**, with a retry on the same order succeeding. That belongs in the same
> session as FE-12's second run.

---

## §Suite K-3 — The retry that paid for you: **Try payment again** re-submitting the card it had just declined (2026-09-30)

File: `tests/unit/xpay-panel-resume.test.tsx` — **10/10 pass** (§Suite K's five + §Suite K-2's two + the three below)

§Suite K-2 taught the panel to *recognise* a failed attempt. This suite pins the click after that one, and the
defect is one line of `useXPayPayment.ts`:

```ts
const tryAgain = useCallback(() => { void startAttempt(); }, [startAttempt]);   // before
```

Because §4.2 requires the element to stay mounted, the details live in XPay's iframe and survive every state
change — the very thing that makes a retry cheap to *offer* is what made it wrong to *act on*: `startAttempt`
re-ran `confirmPayment` against **the same contents**, so the card the issuer had just declined (`05/39`) went
back unchanged, and JazzCash details the acquirer had rejected were re-sent the same way. The customer's path
was decline → our failure view → **Try payment again** → the identical decline, with no opportunity in between
to correct a single field, and a unit of D4's budget spent on each click. It is also the kind of defect only a
real run finds: no assertion in §Suite K or K-2 was looking at the retry's *effect*, only at its presence.

The fix is the transition the panel already had for order recovery (§6.9): the retry performs `failed → ready`
(§6.2, through `showPaymentForm`) and renders the form with a note saying why it is back; **Pay Now** is the
only click that creates a PaymentIntent.

| ID | Case | Expected | Result |
|---|---|---|---|
| TC-041-FE-106 | The failure view's **Try payment again** | The **payment form** returns, with a `role="status"` notice saying the last attempt did not go through — and **nothing is sent**: `createXpayIntent` and `getXpayStatus` are both uncalled, and the element is the **same DOM node** as before the click. Re-mounting would also send nothing, which is why the case asserts identity: it is what lets a customer fix one field instead of retyping a card, and it is the difference between reviewing and restarting | ✅ Pass |
| TC-041-FE-107 | …then **Pay Now**, on the same order | Exactly **one** `createXpayIntent`, for the **same** `orderId` — a new intent, never a second order — the element is **not** re-entered, and the poll by PaymentIntent id settles the panel by order status. So a retry now costs one intent, chosen by the customer, instead of an auto-resubmit followed by an intent | ✅ Pass |
| TC-041-FE-108 | The same retry reached the way a **customer** reaches it — **Pay Now** first, then the decline, then the retry — rather than from a verdict found on open (§6.20) | The returned form's **Pay Now is enabled**, and pressing it creates a **second** intent for the **same** `orderId`, submitted through the **same** element instance. This is the case the two above could not be: they open on a recorded verdict, so Pay Now is never pressed and the reset that greyed the button never runs — which is exactly why they stayed green through the defect. It is also the counter-case that keeps them honest: a retry that came back *read-only* fails here | ✅ Pass |

> **Mutation-checked.** Restoring the old body (`tryAgain` → `void startAttempt()`) turns **exactly
> TC-041-FE-106 and -107 red** — the failure surfaces at `expect(mockCreateXpayIntent).not.toHaveBeenCalled()`
> with *"Number of calls: 1"* — while the other eight cases in the file stay green, so the retry cannot be
> reverted without the suite saying why. TC-041-FE-107 carries the two counter-cases that keep the fix honest:
> the intent must still be creatable afterwards (the retry must not become a dead end) and for the **same
> order** (the retry must not become a second checkout).
>
> **The second mutation is the §6.20 one, and it is a different line of the same function.** Putting
> `setElementReady(false)` back into `startAttempt` turns **exactly TC-041-FE-108 red** — at
> `expect(payNow).toBeEnabled()`, where the failure output prints the button the customer was looking at,
> `bg-gray-200 text-gray-400 cursor-not-allowed` — and leaves 106/107 green. So the two defects sit one
> click apart and are pinned independently: neither can be reintroduced while the other stays green.

**Why the third case must start on the form.** The staging run that reported the greyed-out button reached it
the way a customer does — **Pay Now**, then the decline, then the retry — while both cases above reach the
failure view from a verdict the panel merely *found* when it opened (§6.18's path). Readiness was only ever
cleared by `startAttempt`, so the defect was invisible to a case that never pressed it: two journeys arrive at
the same failure view and only one of them leaves the reset behind. `TC-041-FE-108` takes that journey, asserts
the returned form's Pay Now is **enabled**, and then asserts the click actually works. That is the wider lesson
this suite now carries: *how a test arrives somewhere is part of the case*, and §Suite K-3's first two were
green through a defect their own sibling caught.

**Why the notice is `role="status"` and not a toast.** It belongs to the form that has come back, not to the
click that brought it back: a customer who looks up after a rerender must find the explanation attached to the
fields they are about to edit. The same reasoning as §8.4's accessibility row, which is where the panel's other
live-region behaviour is specified.

> **Not yet confirmed against the provider.** As with §Suite K-2, the remaining step is the supervised re-run:
> **M7** and **M10** must reach the failure view, **Try payment again** must produce **no** XPay transaction,
> **Pay Now** on the form it hands back must be **usable** (§6.20) and must send the *corrected* details, and
> the JazzCash failure copy must read *"…You can try again, check your payment details, or use another
> method."* Same session as FE-12's second CSP run.

---

## Suite L — The element that never rendered: an `onReady` callback the SDK cannot receive — **the skeleton-only panel**

Files: `tests/unit/xpay-element-mount.test.tsx` — **18/18 pass** · `tests/unit/xpay-sdk-loader.test.ts` — **12/12 pass**

This suite exists because of the **third** dev-server failure, the one §6.9's fix exposed: with the panel
finally staying on the payment form, the form itself was not there. The customer saw a **shimmering
skeleton**, our Card/JazzCash toggle and the order total — and a **disabled** Pay Now — which never
changed, on any device.

The cause was ours, in the one object we hand the SDK:

```ts
xpay.element(`#xpay-element`, {
  paymentMethods: [method],
  onReady: (event) => { … },      // ← a function
});
```

Read against the live v5 artefact (`https://js.xstak.com/v5/xpay.js`, and the `-stage` build the config
pointed at), `element()` merges **all** options into the message it `postMessage`s into its own iframe:

```js
element(e,i){ … const s = { ...i, clientSecret: …, publishableKey: …, domNode: e }; St(e, s, this) }
// inside St(): d.addEventListener('load', () => L(d.contentWindow,
//   { event:'xpay-init', requestId: crypto.randomUUID(), config: { ...s, parentOrigin, … } }))
// where  L(t, m){ t.postMessage(m, 'https://js.xstak.com') }
```

`postMessage` is a **structured clone**, so the callback made that message uncloneable. The browser threw
`DataCloneError: () => {} could not be cloned.` inside the iframe's `load` handler, so the iframe never
received `xpay-init`, never rendered a field, and never posted back. The SDK hides its own skeleton overlay
(`#skeletonBox`) only on the iframe's `xpay-ready` / `iframeLoaded` message — the exact event that could
therefore never arrive.

Reproduced against the real artefact in jsdom, driven by our exact call:

```
window.XPay: function
iframe: id=iframe12345_#xpay-element   src=https://js.xstak.com/v5/core-stage/index.html
skeleton overlay: id=skeletonBox__xpay-element   display=        ← never hidden
posted init messages: 1
  config keys: paymentMethods,onReady,clientSecret,publishableKey,piClientSecret,accountId,email,…
  function keys: onReady
structuredClone failures: 1   DataCloneError: () => {} could not be cloned.
```

Two further facts came out of the same read, and both are now relied on rather than assumed:

- **There is no element-level `onReady` in v5.** `onReady` appears **once** in each build — as the *static*
  `XPay.onReady = function(){ window.xpayIsReady && window.xpayIsReady() }` — and nothing calls it. The
  readiness signal is the iframe's message, which is what the SDK itself acts on.
- **The `.js` artefact is a classic script, not an ES module** (the Vite `modulepreload` preamble is a
  polyfill it carries), and **no npm package is involved**: `/v5/xpay.js` → 200 with `window.XPay`
  published, and the iframe's own `core/index.html` (or `core-stage/`) → 200 with its assets. The CDN
  `<script>` path §4.2 chose is correct as it stands.

| ID | Case | Expected | Result |
|---|---|---|---|
| TC-041-FE-85 | Element options | **No function** may survive in the options: the fake SDK performs the artefact's own handshake (a `structuredClone` of the `xpay-init` message) and fails the case if one does, and the options are asserted to be exactly `{ paymentMethods: ['card'] }` | ✅ Pass |
| TC-041-FE-86 | Provenance | Readiness is believed only from `https://js.xstak.com` **and** from our own iframe — another origin, another frame, another event name and an unreadable payload are all ignored, so a second element elsewhere on the page cannot mark this form ready | ✅ Pass |
| TC-041-FE-87 | The SDK's own hook | `window.xpayIsReady()` (what the static `XPay.onReady` calls) reports readiness, and the hook is restored/removed on teardown | ✅ Pass |
| TC-041-FE-88 | A form that never reports | After `XPAY_ELEMENT_READY_BUDGET_MS` (15 s) with no signal, the mount reports **unavailable**, so the panel offers Retry / Cash on Delivery instead of an empty box and a dead button | ✅ Pass |
| TC-041-FE-89 | …and when it does report | The budget stays silent, and nothing at all is reported after unmount (no listener, no timer, no stray global) | ✅ Pass |
| TC-041-FE-90 | Retry | `attempt` re-mounts the element — tearing the previous one down first, so two forms can never stack | ✅ Pass |
| TC-041-FE-91 | Loader: a 200 is not a usable SDK | A `load` event that did not publish `window.XPay` is **failed** (Retry / COD), never `ready` — the state that produced the empty element box | ✅ Pass |

> **Mutation-checked.** Restoring `onReady: () => {}` into the element options turns **13** cases in
> `xpay-element-mount.test.tsx` red, and the failure message is the artefact's own —
> `DataCloneError: () => {} could not be cloned.` The production failure is therefore reproduced by the
> suite rather than merely described by it.
>
> The readiness cases that **predate** this suite were rewritten, not added: the `interpretReadinessEvent`
> cases still pin the tolerated payload, but the signal they fire is now the iframe's message, and Suite K's
> `reportElementReady` helper — which used to call `options.onReady({ valid })` — changed with it, because
> that callback can neither be passed nor be called.

**Why the fix is where it is.** The callback had to move *out* of the SDK call, so readiness is now read
from the channel the SDK actually uses — its iframe's message, **origin- and source-checked** exactly as
the SDK checks it for itself — with `window.xpayIsReady` honoured as the SDK's own hook. Pay Now is still
gated on the element reporting in (§4.3), but that gate can no longer be a dead end: if no signal arrives,
the panel says so and offers the two methods that cannot fail this way (§8.5), and Retry re-mounts the
element — which a script-level retry could never fix, because `window.XPay` is already on the page.

---

## Suite M — The CSP that fronts the payment element (spec §7.4, **X5**) — the implementation

The capture of 2026-09-30 (Suite H's FE-4 evidence, `041-Progress.md` §6.17) supplied every value the
policy needs, so the CSP was implemented as **`lib/csp.ts` + one `proxy.ts` header**, shipped
**`Content-Security-Policy-Report-Only`** — report-only cannot block the element, which is exactly why it
is safe to leave running while M1–M28 is executed. `CSP_ENFORCE=true` flips it to the enforcing header
once a full staging payment **and** a 3DS2 challenge show zero violations (**FE-12**).

**Then the first supervised run (FE-12) rewrote three of the directives and deleted a fourth** — see
**§Suite M-2** below. The console output is reproduced there verbatim, because it is the only evidence
that distinguishes a policy which *looks* right from one that *is* right, and because two of the
"verified" rows it corrected had been reasoned out rather than observed.

`tests/unit/xpay-csp.test.ts` — **13 cases** (ten below, plus the three added by the second supervised run in **§Suite M-3**):

| ID | Case | Asserted outcome |
|---|---|---|
| TC-041-FE-94 | The XPay origin | `XPAY_SDK_ORIGIN === 'https://js.xstak.com'`, and `script-src` **and** `frame-src` both allow it (one constant covers the SDK script and the element iframe) |
| TC-041-FE-95 | `connect-src` | `'self'` **plus both XPay API origins** — ⚠️ **corrected by the FE-12 console**: the SDK opens an SSE channel to the API host *from our document*, so `'self'` alone was wrong. Still a host allow-list: never `*`, never a bare `https:` token |
| TC-041-FE-96 | The 3DS2 frames | `frame-src` allows `https://mtf.gateway.mastercard.com` (Mastercard MTF/ACS) **and** the API host (the ACS frames our return URL) — ⚠️ added from the FE-12 console |
| TC-041-FE-97 | `frame-ancestors` is **absent** | ⛔ The policy must **not** contain `frame-ancestors`. The original justification — that the ACS documents inherit ours — was **wrong and is corrected 2026-09-30**: the violation persisted after we removed the directive, and neither our response nor the element document carries it, so it is Mastercard's own report-only policy. The assertion is kept on the correct ground: `frame-ancestors` governs *who may frame us*, and clickjacking is already covered by `X-Frame-Options: DENY`, asserted against `proxy.ts` in the same case |
| TC-041-FE-98 | `form-action` is absent | The policy must **not** contain `form-action`, and no directive may start with it — the 3DS2 challenge POSTs to an issuer-chosen ACS from a `srcdoc` frame that inherits our policy |
| TC-041-FE-99 | `script-src` | Keeps `'unsafe-inline'` (Next's inline bootstrap + the SDK's inline 3DS auto-submit) and must never contain `unsafe-eval` or a wildcard |
| TC-041-FE-100 | Baseline hardening | `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`; no `http://` origin; no bare `*` token anywhere |
| TC-041-FE-101 | Header name | Report-only unless enforcement is explicitly enabled (`cspHeaderName(false/true)`) |
| TC-041-FE-102 | Wiring | `proxy.ts` imports the module, sets the header, and reads `process.env.CSP_ENFORCE === 'true'` — a policy nobody sends protects nobody (source-scan assertion, the pattern used for the F1/F2 config guards) |
| TC-041-FE-103 | The Permissions-Policy trap is documented | `lib/csp.ts` records the `publickey-credentials-get` delegation, the `srcdoc` frame, and **both** omissions (`form-action`, `frame-ancestors`), so the next editor cannot silently re-break 3DS or passkeys |

> **Verified at runtime as well as in the suite** (2026-09-30): `npx next build && npx next start`, then
> `curl -sSI /terms-and-conditions` returned
> `content-security-policy-report-only: default-src 'self'; script-src 'self' 'unsafe-inline' https://js.xstak.com; …`
> and, with `CSP_ENFORCE=true`, the same directives under the enforcing `content-security-policy` header.
> So the policy is live on every HTML response today — in report-only mode, where it cannot block the
> payment element.

> **Why these are guard tests rather than assertions.** Four of them are *negative*: the policy must not
> contain `form-action`, must not contain `frame-ancestors`, must not drop `'unsafe-inline'`, and must
> never widen to a wildcard. Each of those would pass a naive "does it have a CSP?" check while breaking
> payments in production — the challenge would fail silently, on a real card, with our own policy as the
> cause. `Permissions-Policy` is deliberately **not** set for the same class of reason: the card iframe
> declares `allow="publickey-credentials-get *"`, so a header omitting that feature would disable
> passkeys inside the payment frame (§7.4).

---

## §Suite M-2 — FE-12: the first supervised run's violations, and the four directives they changed (2026-09-30)

**The run.** A real sandbox checkout — the order completed
(`logger.ts:27 [INFO] XPay payment confirmed — checkout complete {orderNumber: 'cmuo3otfm00060xzp1phh82lp'}`),
so **nothing was blocked**: this is the report-only phase doing exactly its job. The console was
captured with the payment element mounted, a card submitted, and the 3-D Secure challenge completed.

**The violations, grouped:**

| # | Console line (verified verbatim) | Verdict |
|---|---|---|
| 1 | `Connecting to 'https://xstak-pay-stg.xstak.com/public/v1/sse?pi_client_secret=…&payment_method=card' violates … "connect-src 'self'"` — logged **twice**, attributed to `xpay-stage.js` | 🔴 **A real gap, and it corrected a documented conclusion.** The SSE channel is opened by the SDK script **in our page's context**. §Suite M's TC-041-FE-95 asserted the opposite (that the API host must not appear), on the strength of "the element's API calls come from inside the iframe" — true for the card POST, **incomplete** for the SDK's own subscriptions. Both API origins are now allow-listed |
| 2 | `Framing 'https://mtf.gateway.mastercard.com/' violates … "frame-src 'self' https://js.xstak.com"` — five times, some from `mtf.gateway.mastercard.com/:1` | 🔴 **A real gap.** Mastercard MTF/ACS frames itself (and the ACS frames our return URL on the API host), so the `srcdoc`-only reading of the challenge was incomplete. `MASTERCARD_3DS_ORIGIN` + the API origins are now in `frame-src` |
| 3 | `Framing 'https://mtf.gateway.mastercard.com/' violates … "frame-ancestors 'self'"`, **reported from inside `mtf.gateway.mastercard.com`** | ⚪ **Not our policy at all — and my first reading of it was wrong.** I recorded this as a self-inflicted hazard on the theory that the 3DS documents **inherit our policy**. They do not: the violation **kept appearing after we removed `frame-ancestors` from ours**, and a header check shows our response carries none while the element document (`js.xstak.com/v5/core-stage/index.html`) serves **no CSP whatsoever**. The policy is **Mastercard's own report-only `frame-ancestors 'self'`** on the ACS document — unfixable and unrelaxable from here, and harmless (the run completed the challenge and paid). Keeping the directive out of ours stands, on the correct and much simpler ground in §7.4. **Corrected 2026-09-30; this row supersedes the original verdict.** |
| 4 | `Framing 'https://xstak-pay-stg.xstak.com/' violates … "frame-src …"` — twice | 🔴 Same as #2: the ACS frames our return URL back to the API host |
| 5 | `POST https://mtf.gateway.mastercard.com/callbackInterface/cspViolationReport net::ERR_BLOCKED_BY_CLIENT` | ⚪ **Not ours.** `net::` is the browser/extension layer, and the ACS's own report endpoint is outside our document — recorded so it is not "fixed" by adding an origin we do not need |
| — | **No `script-src` violation and no `style-src` violation anywhere in the run** | ✅ `'unsafe-inline'` in `script-src` is confirmed **necessary and sufficient** for the 3DS auto-submit *and* Next's inline bootstrap; the nonce-tightening idea in §7.4 stays a deliberate non-goal |

**What changed in `lib/csp.ts`:**

```
- connect-src 'self'
+ connect-src 'self' https://xstak-pay.xstak.com https://xstak-pay-stg.xstak.com
- frame-src 'self' https://js.xstak.com
+ frame-src 'self' https://js.xstak.com https://mtf.gateway.mastercard.com https://xstak-pay.xstak.com https://xstak-pay-stg.xstak.com
- frame-ancestors 'self'
+ (deleted)
  form-action            still absent, deliberately
  script-src             still keeps 'unsafe-inline'
```

**Verification of the corrected policy** — `npx next build` ✓ then `npx next start` + `curl -sSI
/terms-and-conditions`, which is the only way to prove the middleware sends what the module defines:

```
content-security-policy-report-only: default-src 'self'; script-src 'self' 'unsafe-inline' https://js.xstak.com;
  style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:;
  connect-src 'self' https://xstak-pay.xstak.com https://xstak-pay-stg.xstak.com;
  frame-src 'self' https://js.xstak.com https://mtf.gateway.mastercard.com https://xstak-pay.xstak.com https://xstak-pay-stg.xstak.com;
  object-src 'none'; base-uri 'self'
# grep for 'frame-ancestors' → 0 matches; grep for 'form-action' → 0 matches
# with CSP_ENFORCE=true → same directives under the enforcing `content-security-policy` header
```

**Suite M is now 13 cases** (TC-041-FE-94…103, plus -109…111 from §Suite M-3), all green, and
`tsc --noEmit` is clean. (This line previously read *"10 cases (TC-041-FE-94…103)"*; the three
§Suite M-3 cases were added after it was written.)

> **FE-12's own status:** *two* supervised runs are done and both have been acted on (§Suite M-2,
> §Suite M-3). The second found the one that mattered — `connect-src` was missing **our own API
> origin**, so enforcing it would have broken checkout including Cash on Delivery — plus a
> `next dev`-only `'unsafe-eval'` report. FE-12 closes when a run against a **production build**,
> card **and** a 3DS2 challenge, logs **zero** violations on the corrected policy, at
> which point `CSP_ENFORCE=true` goes to production. Until then the policy stays report-only, so a
> remaining unknown cannot cost a sale.

---

## §Suite M-3 — FE-12: the *second* supervised run, and the violation that would have broken checkout (2026-09-30)

The same sitting that confirmed §6.19/§6.20 (M7's decline, M10's JazzCash) produced the second
FE-12 console. It came back with **two** groups, and the first is the most consequential finding of
the whole CSP exercise — not because it was subtle, but because it was **ours**, not XPay's.

### 1. `connect-src` — our own API was missing (🔴 would have broken checkout entirely)

```
csrf.ts:50  Connecting to 'http://localhost:5000/api/v1/csrf-token' violates the following
            Content Security Policy directive: "connect-src 'self' https://xstak-pay.xstak.com
            https://xstak-pay-stg.xstak.com". The policy is report-only, so the violation has been
            logged but no further action has been taken.          (× 4)
```

| | |
|---|---|
| **What it proves** | The storefront calls **our own backend from the browser**. The CSRF pair fetch, the guest order submission and the order-status reads are plain `fetch`es to `NEXT_PUBLIC_API_URL` — which is also why F5's recorded premise (*"the browser never calls our API directly — server actions only"*) is **false** and has been corrected |
| **Why it is the serious one** | Flipping `CSP_ENFORCE=true` on the strength of the first run's corrections would have blocked `/csrf-token`, the guest order POST and every status read — taking **Cash on Delivery** down along with the card flow. A self-inflicted outage in a checkout that has nothing to do with XPay, caused by a directive "verified" by reading rather than by observing |
| **Why it survived the first run** | The first run's `connect-src` finding was about the *SDK's* SSE channel, and the fix moved attention to `xstak-pay*`. Nothing had asked whether *we* needed an entry. Two plausible-looking, mutually consistent wrong answers in a row (`'self'` alone; then `'self'` + the API hosts) |
| **Fix** | `lib/csp.ts` derives the origin from `NEXT_PUBLIC_API_URL` — `API_ORIGIN`, **origin only**, because CSP matches origins and not paths — and `connect-src` is built as `['self', API_ORIGIN, …XPAY_API_ORIGINS]`. It follows the deployment, so staging, production and any future host are all covered by one variable |

### 2. `script-src` — `'unsafe-eval'`, a `next dev` artifact rather than a policy gap (🟠)

```
react-server-dom-turbopack-client.browser.development.js:18  Evaluating a string as JavaScript
violates the following Content Security Policy directive because 'unsafe-eval' is not an allowed
source of script: "script-src 'self' 'unsafe-inline' https://js.xstak.com".        (× 6, from
line 2767 and line 18)
```

React's **development** server-components client evaluates the module payload it receives; the
production bundle loads `…client.browser.production.js` and does not. So this is not a gap in the
allow-list — it is noise from the environment the check was run in. The fix is to make that explicit
rather than to widen the policy: `buildCspDirectives({ allowUnsafeEval: !IS_PRODUCTION })`, i.e.
`'unsafe-eval'` **only** when `NODE_ENV !== 'production'`.

**The consequence is a change to the rollout instruction**, and it is the part worth keeping: the
zero-violation check must be run against a **production build** (`npm run build && npm start`). A
`next dev` console legitimately reports violations the shipped policy cannot produce — so a "clean"
dev console is not evidence, and a noisy one is not a defect. §7.4 and `.env.example` now say so.

`buildCspDirectives` became a function for exactly this: the two shapes are asserted side by side, the
enforced one containing no `'unsafe-eval'` and no plaintext origin, the dev one allowed both — and
**every other token identical**, so the difference between them cannot grow beyond the two documented
reasons.

### Cases added

| ID | Case | Asserted outcome |
|---|---|---|
| TC-041-FE-109 | Our own API origin | `connect-src` contains the origin derived from `NEXT_PUBLIC_API_URL`, and the policy as built for production lists the **plaintext origin** rather than a placeholder — the exact string a deployment would send |
| TC-041-FE-110 | Derivation, not invention | The origin is parsed with `new URL()`; a relative/unset/invalid value yields **`null`** and the policy simply omits it rather than emitting a broken token, and the path is dropped (CSP matches origins, not paths) |
| TC-041-FE-111 | Dev/prod split | `script-src` in the **enforced** shape has no `'unsafe-eval'`; the **dev** shape has it; and the two policies are otherwise **token-for-token identical** — so a future edit cannot quietly add a second difference |

### Where FE-12 stands

Two of the three FE-12 runs are done. The `connect-src` finding is the one that would have cost real
sales, and it came out of report-only mode — which is the argument for keeping that sequencing rather
than enforcing early. **Remaining:** a run against a **production build** (`npm run build && npm
start`), card **and** a 3DS2 challenge, logging **zero** violations on the corrected policy; then
`CSP_ENFORCE=true`.

---

## Suite H — Manual / sandbox cases (pending: needs a stage account)

Steps and expectations are the §10.2 table of the spec. None of these have been executed
yet — they require the XPay **stage** account and, for FE-8, the ability to block a CDN host.

| ID | Case | Status |
|---|---|---|
| FE-1 | Happy path: Card → PAID → success screen, cart cleared, order page reflects PAID | ⬜ Pending |
| FE-2 | Card decline → curated decline copy + retry; order stays PENDING | ⬜ **Pending — but now asserted at unit level**: §Suite K-2, TC-041-FE-105 drives the decline through the real flow (submission → poll by PaymentIntent id) and shows the curated `DECLINED` copy with **Try payment again** and a finished poll, and TC-041-FE-104 does the same for the order-recovery path. What the sandbox run still adds is the provider's own decline (card `05/39`) rather than a recorded verdict — and, since §Suite K-3, the click after it: **Try payment again must reopen the form and create no XPay transaction**, **Pay Now on that form must be *usable* (§6.20, TC-041-FE-108)**, and the corrected details must go out only on it |
| FE-3 | JazzCash → app approval (G6) → PAID; cancel path returns to retry | ⬜ Pending — the failure half of it (a rejected wallet attempt) is asserted at unit level by §Suite K-2, TC-041-FE-104, and since §Suite K-3 the retry it offers reopens the form rather than resending the rejected CNIC/mobile pair. The sandbox run also now checks the **copy**: the general wallet failure must read *"…You can try again, check your payment details, or use another method."* (§8.3b, §6.20) |
| FE-4 | 3-D Secure prompt appears and is **not hidden** — observed 2026-09-30: the SDK injects a full-viewport overlay (`#3ds-popup-main__xpay-element`, `z-index: 2`, anchored to `#xpay-element`) whose challenge frame is `srcdoc`-based and POSTs to the issuer's ACS. Our markup carries no `z-index`/stacking context, so nothing competes with it | 🟡 **Structure confirmed 2026-09-30; the completed-OTP run is still ⬜** (see the note below on this row's ID) |
| FE-5 | Refresh mid-payment → panel resolves **by order** (A5/C1) and shows the truth | ⬜ Pending |
| FE-6 | Status polling cap → "still confirming" (`pending`), never "failed" | ⬜ **Pending — but the cap itself is now asserted**: Suite K, TC-041-FE-81/-84, spends the full 24-attempt budget under fake timers and shows the panel reaching `pending`, and TC-041-FE-80/-81 show the cap is *not* reached when nothing is in flight |
| FE-7 | Method switch Card ↔ JazzCash re-mounts the element without losing the order | ⬜ **Pending — but the re-mount half is now asserted** at unit level: Suite F, TC-041-FE-55, shows the old element is torn out before the new one mounts with the new method list |
| FE-8 | With `js.xstak.com` blocked: unavailable message + one-tap COD/Bank Transfer, **no PaymentIntent created**, Retry works after unblocking | ⬜ Pending |
| FE-9 | Regression: existing COD order and Bank Transfer order (with receipt) still work end-to-end | ⬜ Pending |
| FE-10 | `prefers-reduced-motion` honoured | ⬜ **Pending — the implementation and its automated assertion now exist (Suite I); what remains is the visual confirmation on a real device/setting** |
| FE-11 | No console errors/warnings, and no secrets (`xpay_sk_`, HMAC secrets) in console, network or bundle | ⬜ Pending |
| FE-12 | Zero CSP violations on a full payment run | ✅ **PASSED 2026-09-30 (§6.24)** — run against a **production build** (`npm run build && npm start`) with `CSP_ENFORCE=true` **live on the wire**: `Content-Security-Policy` present, `Content-Security-Policy-Report-Only` absent, `frame-ancestors` False, `unsafe-eval` False. Sandbox **Challenge** card `5123450000000008` run **twice** (M2 and M4), both **paid**. **Zero violations attributable to our directives**; the only lines were Mastercard's own ACS `frame-ancestors 'self'` (third-party, §6.23) and the ad-blocked `…/cspViolationReport`. The `unsafe-eval` line from the earlier report-only run **did not reappear**, closing that question. Reaching the gate exposed two real defects, both fixed: a **404 `/contact`** link on every order-confirmation page, and **`UntrustedHost` on `npm start`** (v4 `NEXTAUTH_URL` is not read by v5 → `trustHost: true`). ⚠️ **Follow-up:** `xstak-pay-stg.xstak.com` is still allowed and **must be trimmed at go-live** |

---

## Known gaps / blockers

| ID | Item | Detail |
|---|---|---|
| — | **⚠️ `FE-1…FE-12` is used by two different lists (found 2026-09-30)** | This file's Suite H numbers the **payment-outcome / acceptance** cases (FE-1 happy path card, FE-2 decline, FE-3 JazzCash, FE-4 3DS, FE-5 resume, FE-6 poll cap …), while the spec's **§10.2** uses the same IDs for **UX-robustness** checks (FE-1 mobile, FE-2 keyboard-only, FE-3 screen-reader, FE-4 slow-3G + double-click, FE-5 offline mid-poll …). Suite H's own preamble says *"Steps and expectations are the §10.2 table of the spec"*, so the collision is real rather than a paraphrase. **Consequence:** a bare reference like *"FE-4"* — or the backend record's M19 → *"frontend run sheet FE-8"* — is ambiguous. Both lists are useful; the fix is a renumbering/merge (e.g. keep `§10.2` as `FE-1…FE-12` and move this suite to `FE-A1…FE-A12`, or publish one merged 17-row matrix). **Recorded rather than renumbered here**, because the IDs appear in the spec, this file, `041-Progress.md` and `DOCUMENTATION.md`, and the choice between renumbering and merging is the owner's. Until then: cite the row **and** the file. |
| FE-Q1 | **CSP added; `Permissions-Policy` still deliberately absent (§7.4)** | ✅ **Resolved 2026-09-30** — `lib/csp.ts` + one `proxy.ts` header, shipped **report-only** until FE-12 passes. ⚠️ **Amended the same day after the first supervised run (§Suite M-2),** and again after the third (**§6.23 / change-log 2.2m**): the recurring `frame-ancestors 'self'` console line is **not** our policy and never was — it outlived our removing the directive, and neither our response nor the element document carries one, so it is **Mastercard's own** report-only policy on the ACS (harmless: that run completed and paid). It is also now **belt-and-braces** for `connect-src`, since **2.2l** removed the storefront's last browser→backend call. ⚠️ **Amended the same day after the first supervised run (§Suite M-2):** `connect-src` = `'self'` + **both** API origins (the SDK's SSE channel is opened from our document — the pre-run conclusion that `'self'` sufficed was wrong); `frame-src` = `'self'` + `https://js.xstak.com` + `https://mtf.gateway.mastercard.com` + both API origins; **`frame-ancestors` absent** (wrong question — it governs *who may frame us*, and `X-Frame-Options: DENY` already covers clickjacking); `form-action` still deliberately unset; `script-src` still keeps `'unsafe-inline'`. `Permissions-Policy` remains unset, by design, because the card iframe delegates `publickey-credentials-get` |
| **🟢 FE-X1 (fixed 2026-09-29)** | **None of this file's tests were in version control — the ignore rules are gone** | `ibd-frontend/.gitignore` used to ignore `/tests` and `vitest.config.ts` (rule introduced by commit `f52bd27`, long before 041), so `git ls-files tests` → **0 files** against **24 tracked test files in `ibd-backend`**. Consequences at the time: (a) every suite reported here — all **110** cases **and** the 20 that predate them — existed only on the working copy; (b) a fresh clone could not run `npm test` at all; (c) the F1–F3 security regressions from Phase 1 were unguarded in git. **Fixed 2026-09-29** (`041-Progress.md` §6.16): both ignore rules were deleted and verified — `git ls-files --others --exclude-standard tests vitest.config.ts` lists **19** files (16 suites + `vitest.config.ts` + `tests/setup.tsx` + `tests/utils.tsx`) and `git check-ignore` is silent. **The commit is still outstanding**, so a clone can only run `npm test` once the 19 files are added. |
| FE-Q4 | **Readiness event shape unconfirmed** | The element accepts several plausible readiness payload shapes and treats the callback itself as the signal; a dev-only `logger.debug` records unrecognised shapes so the real payload can be read from a staging console. |
| — | Pre-existing unrelated test failures | `tests/integration/user-flows.test.tsx` (two imports resolve to nothing — `@/components/ProductCard` at line 173 and `@/components/FilterControls` at line 286, the latter being the one Vitest reports: `Failed to resolve import "@/components/FilterControls" … tests/integration/user-flows.test.tsx:286:46`; the suite therefore collects **0 tests**), `tests/components/Buttons.test.tsx` (jsdom cannot resolve `next/server` via `next-auth`; also collects 0 tests), `tests/components/admin/VariantManagement.test.tsx` (**11 failed / 26** — ambiguous placeholder query). None touch checkout, and all three fail independently of this work — re-confirmed 2026-09-28 by running the repo-wide suite and reading the failure list: those three suites account for **all 11** failures, so the new 041 suites above add none. |
| — | `npm run lint` | ESLint 10 is installed against `eslint-config-next@16`, which crashes at rule-load time (`contextOrFilename.getFilename is not a function`) before linting a single file. Environment/dependency issue, not a code finding. |
| — | **Still unasserted at unit level** | Stated rather than implied, now that the surrounding modules are covered (Suite D–K): the 626-line `useXPayPayment` state machine was exercised only *through* Suite B's integration path, not state by state. **Suite K closes the recovery half** — the mount-time status read, the `hasLiveAttempt` decision, the poll cap (FE-6) and `refresh: true` on **Check again** — but the submission half is still only covered indirectly: the 90 s `CONFIRM_TIMEOUT_MS` budget, the `INTENT_IN_PROGRESS` / `INDETERMINATE_OUTCOME` branches and the transition-by-transition table have no direct unit tests. Suite B remains the more valuable test (it fails if the wiring breaks), but a careless edit inside the submission path could still pass it. |
| — | **Reduced motion outside XPay** | `xpayMotion.ts` is honoured by the panel and the failure view only. The other animated checkout components are untouched (see Suite I), which is a deliberate scope boundary for 041, not an oversight. |
| — | **`canRetry` / `attemptsRemaining` are still unread** | The order-status view carries both (§5.2b), and Suite K now consumes the one that decides the question — `hasLiveAttempt`. The other two remain unused: retryability in the UI is derived client-side by `classifyXpayFailure(failureCode)`, so a backend ruling out a retry for a reason the frontend's code table does not know about would still be offered one. Not a live defect (the backend refuses the new intent with its own code), but it is the same class of gap §6.9 closed for `hasLiveAttempt`. |
| — | **Repo-wide picture (2026-09-30, after §Suite K-3's third case)** | `npx vitest run` → **17 suites / 228 tests: 14 suites / 217 pass, 3 suites / 11 fail**. The 041 share is **11 suites / 129 cases, all green** (§Suite D's two §6.15 rows, Suite M's ten CSP guard cases, §Suite M-2, and §Suite K-2's / K-3's five recorded-failure, retry and payable-retry cases); the 11 failures are exclusively the pre-existing set above. `npx tsc --noEmit` clean. (Earlier the same day: 17 / 223 with 212 passing, 17 / 221 with 210 passing, and before Suite M existed 16 / 209 with 198 passing — the same three failing suites throughout.) |
