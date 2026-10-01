# 041 - XPay Payment Gateway Integration (Frontend)

> **Revision 2.2 (current) — rewritten against the official XPay (XStak) documentation and the merchant credentials supplied by XPay support, then hardened.** Revision 1.0 targeted a hosted *redirect* checkout because public material described a Stripe-style Checkout Session product. **XPay Pakistan is embedded-only** ("without them having to redirect to a third-party payment page"), so the frontend now hosts **XPay Element** inside our own checkout step. There is no redirect and no return page — the "return page + polling" design of revision 1.0 is withdrawn.
>
> **What changed since 2.0:** revision **2.1** added the definitive-vs-indeterminate outcome rule (A4/D1), the 90 s settle timeout (D3), the order-scoped recovery path with **Resume payment** (A5/C1), support references (D2) and the `retryAfter` countdown (D4); revision **2.2** added the first-class **`actionRequired`** state for 3-D Secure / wallet prompts (**G6**) and the customer-facing collapse of the backend's new granular provider codes (**G1**) — so a config or signing fault on our side is never shown as a card decline. See the Change Log for the full audit.

## Overview

Adds a third checkout payment method — **"Pay Online (Card / Wallet)"** — that renders **XPay Element** (XPay-hosted payment fields inside an iframe) directly in our checkout, collects the customer's card/wallet details, and confirms the payment via **XPay Web SDK v5**. The backend creates the PaymentIntent and owns fulfilment via webhook; the frontend's job is a safe, accessible, responsive payment surface with honest status feedback.

**Status**: Specification — awaiting approval (no code written yet)
**Priority**: High
**Estimated Effort**: 2.5–3.5 days
**Dependencies**: Backend spec `ibd-backend/specs/041-xpay-payment-gateway.md` (§2.7 method maps, §5.1–5.3, §5.8, §6.6–6.7, §7.8)
**Supersedes**: `037-payfast-integration.md` (never implemented — and its card form, OTP modal and bank dropdown are **deleted from scope**: XPay Element owns all payment-field entry)
**Related**: `039-online-transfer-payment.md`, `027/028-guest-checkout`, `029/032-checkout-refactoring-ux`

> **Rule (`ibd-frontend/CLAUDE.md`):** every backend call goes through a **Next.js Server Action**. The browser never talks to our Express API directly, and no gateway **secret** ever reaches client code. Only publishable values (`publishableKey`, `accountId`) are used client-side.
>
> **Branching rule:** work runs on branch **`041-xpay-payment-gateway`** (matching this repo's `<spec-number>-<feature>` convention — e.g. `039-online-transfer-payment`), with the backend counterpart on the same branch name in `ibd-backend`.
>
> **SDK version:** the implementation targets **XPay Web SDK v5** per the official *Upgrade to XPay Web SDK v5* guide (§4.6 checklist).

### Verified facts this spec depends on

| Fact | Value |
|---|---|
| Integration model | **Embedded element inside our checkout** — no redirect |
| SDK (test) | `https://js.xstak.com/v5/xpay-stage.js` |
| SDK (live) | `https://js.xstak.com/v5/xpay.js` |
| React/Next packages | `@xstak/xpay-element-stage-v5` / `@xstak/xpay-element-live-v5` |
| Client-only credentials | `publishableKey`, `accountId` (**the HMAC secret was removed in v5**) |
| React hook | `useXPayClient` (v5 rename — `useXpay` is v4) |
| Vanilla init | `new XPay({ publishableKey, accountId })` then `xpay.element(selector, options)` |
| Confirm call (v5) | `xpay.confirmPayment({ paymentMethodType, clientSecret, customer, encryptionKey })` → `{ error, message }` |
| Methods (SDK values) | `card`, `jazzcash`, `easypaisa`, `googlepay`, `bnpl`, `rtp`, `dqr` |
| Server-created inputs | `pi_client_secret` + `encryptionKey` from our backend |
| Authority | **The webhook**, never the SDK result |

---

## Table of Contents

1. [Scope & Goals](#1-scope--goals)
2. [UX Flow — Embedded Element](#2-ux-flow--embedded-element)
3. [Components](#3-components)
4. [SDK Loading & Element Lifecycle](#4-sdk-loading--element-lifecycle)
5. [Server Actions](#5-server-actions)
6. [Types & Client State](#6-types--client-state)
7. [Security — Frontend Requirements](#7-security--frontend-requirements)
8. [Reliability & Error UX](#8-reliability--error-ux)
9. [Responsive Design, Accessibility & Motion](#9-responsive-design-accessibility--motion)
10. [Testing](#10-testing)
11. [Implementation Phases](#11-implementation-phases)
12. [Rollback & Feature Flag](#12-rollback--feature-flag)
13. [Open Questions](#13-open-questions)

---

## 1. Scope & Goals

### 1.1 In Scope (MVP)

| ID | Requirement |
|---|---|
| FR-FE-XPAY-01 | A third payment option — **"Pay Online (Card / Wallet)"** — alongside COD and Bank Transfer |
| FR-FE-XPAY-02 | Selecting it and clicking **Pay Now** creates the PaymentIntent via a server action and mounts XPay Element **without leaving the checkout page** |
| FR-FE-XPAY-03 | **MVP: Card and JazzCash.** Raast (RTP/DQR) and EasyPaisa are added after payment-test clearance (EasyPaisa cannot be tested in stage) |
| FR-FE-XPAY-04 | The submit button stays **disabled until the SDK readiness callback** reports a complete, valid form |
| FR-FE-XPAY-05 | Only `{ error, message }` from `confirmPayment()` drives **UI feedback**; fulfilment state comes from our backend's status endpoint |
| FR-FE-XPAY-06 | After a successful submission the customer sees an honest "confirming your payment…" state, then the result — never a false success or false failure |
| FR-FE-XPAY-07 | Failed attempts offer **"Try payment again"** on the same order (including switching payment method) |
| FR-FE-XPAY-08 | Guests can pay online end-to-end (CSRF + honeypot conventions preserved) |
| FR-FE-XPAY-09 | The cart is cleared **only after** the backend reports payment `PAID` |
| FR-FE-XPAY-10 | COD and Bank Transfer UX is untouched |
| FR-FE-XPAY-11 | If the gateway/SDK is unavailable or disabled, the option is hidden/disabled with a clear message; checkout never breaks |
| FR-FE-XPAY-12 | Fully responsive, keyboard/screen-reader accessible, and consistent with existing Motion conventions |

### 1.2 Out of Scope (Deferred)

| Item | Target |
|---|---|
| Tokenization / saved cards / 1-click repeat purchase | Phase 2 (backend `token.id` support first) |
| Google Pay, BaadMay BNPL, Raast (RTP/DQR) | Later — values are already mapped in the backend spec §2.7, so they are additive |
| Customer-initiated refunds in the account area | Phase 2+ |
| **BIN discounts / card-brand offers** | **Not implemented — future/additional feature.** We never send `apply_bin_discount`/`tax_info` and never pass `piClientSecret` to the SDK, so the element renders without BIN-discount evaluation |
| A hosted-redirect return page | **Not applicable** — XPay has no hosted checkout (§ overview) |

> **Backlog:** the full list of deliberately-excluded XPay capabilities — **BIN discounts**, payment routing, tokenization, subscriptions, payment links, the B2B hosted page and refunds — with their building blocks lives in the backend spec **§1.4 (Additional features)**. Nothing in that backlog is implemented client-side either; in particular we never pass `piClientSecret` and never send `apply_bin_discount`/`tax_info`.

### 1.3 Success criteria

- A test-mode card payment completes **with no page navigation away from checkout**, and the order becomes `PAID`/`CONFIRMED` from the backend's webhook.
- A declined card (expiry `05/39`) shows a curated message, leaves the order retryable, and a retry with a good card succeeds on the **same order**.
- The element never receives a non-publishable credential; no secret appears in the bundle, console, or network payloads.
- If `js.xstak.com` is blocked, the customer gets a clear message plus COD/Bank Transfer — no dead end.
- Keyboard and screen-reader users can complete a payment.

---

## 2. UX Flow — Embedded Element

### 2.1 End-to-end journey

```mermaid
flowchart TD
    A[Checkout · Payment step] --> B{Method?}
    B -->|COD / Bank Transfer| Z[Existing flow, unchanged]
    B -->|Pay Online| C[Review step]
    C --> D[Place Order]
    D --> E[Server Action: placeOrder → order PENDING]
    E --> F[Payment panel shown for the order]
    F --> I[Lazy-load SDK v5 → mount element · NO PaymentIntent yet]
    I -->|load failed or 10s timeout| K[Panel message + one-tap COD / Bank Transfer fallback]
    I --> L[Customer enters card/wallet details inside XPay Element]
    L --> M[Pay button enabled by SDK readiness callback]
    M --> G[Customer clicks Pay Now]
    G --> H[Server Action: createXpayIntent orderId + method]
    H -->|ok: clientSecret, encryptionKey| N[SDK confirmPayment → 3DS challenge in an SDK-injected overlay frame]
    H -->|503 unavailable| K
    N -->|error false| O[Confirming state · poll our status action]
    N -->|error true| P[Failure message + Try payment again]
    O -->|PAID| Q[Success view · cart cleared · order detail]
    O -->|still pending| R[Still confirming · check orders page · Check again]
    O -->|FAILED| P
    P --> S[Try payment again → new intent, same order]
```

**Key difference from a redirect flow:** the customer never leaves `/checkout`. There is no return page, no cross-device problem, and no "browser closed during redirect" case. Payment always resolves in the tab that holds the checkout.

### 2.2 Step-by-step UX contract

| Step | Customer sees | Notes |
|---|---|---|
| Payment step | Third radio option **"Pay Online"** with card/wallet icons + helper text "Pay securely by card or wallet — you won't leave this page." | Selecting it hides the bank-transfer receipt UI (that section stays scoped to Bank Transfer) |
| Review step | Method label "Pay Online (Card / Wallet)" + the same reassurance | No card fields, nothing to validate client-side |
| Place Order | Button label **"Continue to Payment"** (not "Place Order") | Sets the expectation that a payment step follows |
| Payment panel | Order total, a **method toggle** (Card / JazzCash), then the XPay element mount area, then **Pay Now** | The method toggle is ours; the fields are XPay's |
| Before Pay Now | Pay button **disabled** with helper text "Enter your payment details" | Enabled by the SDK readiness callback (FR-FE-XPAY-04) |
| While creating the intent (after Pay Now) | Button spinner + "Preparing secure payment…" | Button disabled to prevent double intents |
| 3DS | Authentication UI appears in an **SDK-injected overlay** that the SDK inserts **inside our own `#xpay-element` container** (`#3ds-popup-main__xpay-element`, `position: fixed; inset: 0; z-index: 2`) around a boxed `srcdoc` challenge frame that POSTs to the issuer's ACS — **observed 2026-09-30** (§7.4 / backend spec §7.9) | We do not render OTP fields (unlike the old PayFast plan), and the OTP never passes through our origin. **Invariant:** because the overlay lives *inside* our container, any ancestor that creates a **containing block** for fixed positioning (`transform`, `filter`, `backdrop-filter`, `will-change`, `contain`) or that clips (`overflow-hidden`) would capture or cut the popup instead of letting it cover the viewport. Checked 2026-09-30: the host and its wrappers are clean — `<div id="xpay-element" className="min-h-42">` inside a plain bordered card, no z-index, no overflow, no filters — and the challenge was observed rendering correctly. **One nuance to respect:** the panel root *is* a framer-motion `motion.div` (the §8.4 entrance preset), so a transform exists while that entrance animates; do not add `overflow-hidden`/`backdrop-blur` to the panel or its ancestors, and if the entrance preset is ever changed, re-run the 3DS step |
| After confirmPayment | **Confirming state**: "Confirming your payment…" + spinner | The SDK result is not the verdict (FR-FE-XPAY-05) |
| Confirmed | Success view: order number, amount paid, "confirmation email is on its way", **Track order** / **Continue shopping** | Cart cleared here only |
| Declined | Curated message by failure code + **Try payment again** + "or choose Cash on Delivery" | Same order; the customer may switch to JazzCash |
| Still pending | "We're still confirming your payment. You'll get an email as soon as it's confirmed." + **Check again** + orders link | Never claim failure while a webhook may still arrive |
| Element fails to load | "Online payment is temporarily unavailable. Please choose Cash on Delivery or Bank Transfer." | Fallback path, no dead end |

### 2.3 Interaction rules

1. **Mount the element as soon as the SDK is ready; create the PaymentIntent on the Pay Now click.** XPay's FAQ is explicit that creating it as the page loads produces "expired or unused PIs". Mounting the element first (it needs no PI) also means a **CDN failure costs zero gateway calls and zero orphaned intents** (§8.5).
2. **Never clear the cart before `PAID`.** The backend clears the DB cart at order creation; the storefront keeps its local cart until the backend confirms payment, so a failed attempt doesn't strand the customer with an empty cart.
3. **Retry reuses the same order** — new intent, same `orderId`, no duplicate order and no double promo usage.
4. **One intent per click.** The Pay button disables while the intent request is in flight.
5. **Never render our own card fields.** The docs forbid merchant-controlled card number/expiry/CVV fields around the element (it would break PCI scope and confuse the customer).
6. **Method switching after a failed attempt creates a new intent** with the new method value — the previously created PI is abandoned (recorded server-side as an attempt).

---

## 3. Components

### 3.1 Modified components

| File | Change |
|---|---|
| `app/(protected)/checkout/components/PaymentStep.tsx` | Add the **"Pay Online"** radio option; widen the union to `'cod' \| 'bank_transfer' \| 'xpay'`; render the XPay panel host (no inputs of our own) instead of the account/receipt UI when `xpay` is selected; honour a `gatewayUnavailable` prop |
| `app/(protected)/checkout/CheckoutClient.tsx` | After a successful `placeOrder` for `xpay`, transition to the **payment panel** (instead of the plain success state); own the order context passed to the panel; handle `payment_failed`/`payment_cancelled` resumption; keep the local cart until `PAID` |
| `app/(protected)/checkout/components/ReviewStep.tsx` | XPay label + "you won't leave this page" reassurance |
| `app/(protected)/checkout/components/OrderSummary.tsx` | Verify the XPay label renders correctly (no structural change) |
| `app/(protected)/checkout/hooks/useOrderSubmission.ts` | **Do not clear the local cart** for XPay submissions; return `{ orderId, orderNumber, needsPayment }` so the caller opens the payment panel |
| `lib/csrf.ts` | Remove the `sessionStorage` signature write (**F3**) |

### 3.2 New components

| File | Type | Responsibility |
|---|---|---|
| `app/(protected)/checkout/components/XPayPaymentPanel.tsx` | Client | Owns the whole embedded payment experience: method toggle, element mount, Pay Now, confirming/success/failure states, retry |
| `app/(protected)/checkout/components/XPayElementMount.tsx` | Client | Thin wrapper around the XPay element mount + SDK readiness handling; keeps all imperative SDK calls in one place |
| `app/(protected)/checkout/hooks/useXPaySdk.ts` | Hook | Lazy-loads the SDK script from `XPAY_SDK_URL` (config-driven), exposes `{ ready, failed, retryLoad }`, memoises the load across mounts |
| `app/(protected)/checkout/hooks/useXPayPayment.ts` | Hook | Payment state machine: `initializing → ready → preparing → submitting → confirming → paid \| failed \| pending \| unavailable`, intent creation (on Pay Now only), `confirmPayment` invocation, status polling, retry |
| `app/(protected)/checkout/components/XPayFailureView.tsx` | Client | Curated failure message by `failureCode`, order number, **Try payment again**, "choose another method" fallback |
| `app/(protected)/checkout/components/PaymentStatusBanner.tsx` | Client | Dismissible banner for resumed checkout (`payment_failed=1`) with a **Resume payment** action |

### 3.3 Component tree (MVP)

```
checkout/
├── CheckoutClient.tsx                    ← panel orchestration + banners
├── components/
│   ├── PaymentStep.tsx                   ← 3rd option (modified)
│   ├── ReviewStep.tsx                    ← label (modified)
│   ├── XPayPaymentPanel.tsx              ← new (the payment step itself)
│   ├── XPayElementMount.tsx              ← new (SDK mount wrapper)
│   ├── XPayFailureView.tsx               ← new
│   └── PaymentStatusBanner.tsx           ← new
└── hooks/
    ├── useXPaySdk.ts                     ← new (lazy script loader)
    └── useXPayPayment.ts                 ← new (state machine)
```

### 3.4 Rendering approach: vanilla SDK vs React package

Two supported paths (both documented by XPay):

| Option | Pros | Cons | Decision |
|---|---|---|---|
| **Vanilla v5 script** (`https://js.xstak.com/v5/xpay-stage.js`) + `new XPay({...})` + `xpay.element(selector, options)` | No dependency changes; script loaded lazily at runtime; trivially environment-switchable via a config-driven URL | Imperative mount code | ✅ **Chosen for MVP** |
| **npm package** `@xstak/xpay-element-stage-v5` + `<XPay>` wrapper + `useXPayClient` | Idiomatic React | Adds a dependency whose **peer range targets React 18**, while this app runs **React 19.2**; the older `@xstak/xpay-element` (v0.2.1) pins React 17 | ⏸️ Revisit only if the vanilla path proves limiting |

> The vanilla path also keeps the environment swap honest: the script URL comes from our own config endpoint, so switching test↔live never requires a frontend dependency change or redeploy (§5.3).

### 3.5 Success state

Reuse the existing `components/OrderSuccess.tsx` **if** its prop contract fits; otherwise render an equivalent panel inside `XPayPaymentPanel`. Step 0 of implementation is to read `OrderSuccess.tsx` and confirm. Either way the content is fixed:

- Order number + amount paid
- "A confirmation email is on its way to …"
- Primary **Track order**; secondary **Continue shopping**
- Cart cleared here (and only here, for XPay)

---

## 4. SDK Loading & Element Lifecycle

### 4.1 Lazy, config-driven script loading

The SDK is loaded **only when the customer actually reaches the payment panel**, never on checkout mount or site-wide. This keeps a third-party script off every other page and means a CDN problem can never affect browsing, cart or COD/Bank-Transfer checkout (backend spec §8.5).

```ts
// useXPaySdk.ts — shape only
export function useXPaySdk(sdkUrl: string | null, enabled: boolean) {
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'failed'>('idle');

  useEffect(() => {
    if (!enabled || !sdkUrl || window.XPay) { setState(window.XPay ? 'ready' : 'idle'); return; }
    setState('loading');

    const script = document.createElement('script');
    script.src = sdkUrl;                 // comes from our config endpoint, never hard-coded
    script.async = true;
    script.onload = () => setState('ready');
    script.onerror = () => setState('failed');

    // Hard timeout: a hanging CDN must resolve to a failure, never to "pending payment"
    const timeout = setTimeout(() => setState((s) => (s === 'loading' ? 'failed' : s)), SDK_LOAD_TIMEOUT_MS);

    document.head.appendChild(script);
    return () => { clearTimeout(timeout); /* leave the tag; a second mount reuses window.XPay */ };
  }, [sdkUrl, enabled]);

  return state; // caller renders failed → fallback message + COD/Bank Transfer
}
```

**Rules:**

- **No Script tag in `app/layout.tsx`.** Loading it globally would put third-party JS on every page for no benefit and would fight the "fail safe" requirement.
- `sdkUrl`, `publishableKey` and `accountId` all come from **our own** `getXpayConfig()` server action (§5.3) — one source of truth, so an environment switch is a backend config change with no frontend deploy.
- Idempotent: if `window.XPay` already exists, skip the load and go straight to `ready`.
- `SDK_LOAD_TIMEOUT_MS = 10000`. On failure the panel shows the unavailable message; a script that loads *after* the timeout is ignored (we do not silently shift into a half-initialised state).
- The script tag is **not** removed on unmount (other mounts reuse it); only the timeout is cleared.

### 4.2 Initialisation and mount

```ts
// XPayElementMount.tsx — shape only
useEffect(() => {
  if (!sdkReady || !config || !containerRef.current) return;

  // Publishable credentials ONLY. The HMAC secret was removed in SDK v5 and must
  // never be passed here — the API signature secret is server-side only.
  const xpay = new window.XPay({
    publishableKey: config.publishableKey,
    accountId: config.accountId,
  });

  // Restrict the element to the method the customer chose (backend §2.7 mapping).
  xpay.element('#xpay-element', { paymentMethods: [sdkMethodFor(selectedMethod)] });

  xpayRef.current = xpay;
  return () => { xpayRef.current = null; };
}, [sdkReady, config, selectedMethod]);
```

**Lifecycle rules:**

| Rule | Reason |
|---|---|
| Mount as soon as the **SDK is ready** — the element does **not** need the PaymentIntent | The documented quickstart mounts the element before creating the PI; `clientSecret`/`encryptionKey` are only needed as `confirmPayment()` inputs. This is also what makes a CDN outage free of orphaned intents (§8.5) |
| Re-mount when the **method toggle** changes | `paymentMethods` is an init/element option; re-mounting is the documented way to switch between separately configured methods |
| `options.paymentMethods` uses **SDK values** (`card`, `jazzcash`) while the backend sent the **API value** (`card`, `jazzcash-wallet`) | Documented trap: the two value sets are not interchangeable (backend §2.7) |
| Never read, mirror, log or `postMessage` card values | They live only inside XPay's iframe; reading them would break our SAQ-A-EP scope |
| Do not add our own card number/expiry/CVV inputs around the element | Explicitly forbidden by the docs |
| Drop `clientSecret`/`encryptionKey` from component state on unmount/success | Minimises exposure (backend §7.6) |

### 4.3 Readiness callback → button enablement

The SDK's readiness signal means **"the form is complete and submittable"** — it is *not* a payment result (the docs say this explicitly).

- Pay Now is `disabled` until readiness reports `true`, then re-disabled if the form becomes incomplete.
- Helper text explains *why* it is disabled ("Enter your payment details") — never a silently dead button.
- A readiness flip must not affect the payment state machine: if readiness goes false during a `confirming` state, we keep showing `confirming` (the payment is already in flight).
- **Readiness belongs to the element, and the panel never clears it on its own** (change-log **2.2j**). The only two resets are the ones that genuinely replace the element — a method switch and a fresh mount after **Retry** — because those are the only paths where the previous verdict stops describing what is on screen. An *attempt* does neither: it re-mounts nothing (§4.2), so a reset there can never be undone by a report that will not come. That is how **Pay Now** came back greyed out on the form **Try payment again** hands back (§6.20 of `041-Progress.md`), in front of the very details the customer had returned to correct.

> **Confirmed against the artefact (2026-09-28 — §6.10 of `041-Progress.md`).** v5 has **no element-level
> `onReady`**: `onReady` occurs once per build, as the *static* `XPay.onReady` that calls
> `window.xpayIsReady`, and nothing invokes it. Readiness is therefore the element iframe's
> `xpay-ready` / `iframeLoaded` message — accepted by `XPayElementMount` only when the origin is
> `js.xstak.com` **and** the source is our own iframe, the check the SDK applies to its own messages — with
> `window.xpayIsReady` honoured as the SDK's own hook. Two consequences are now part of the design:
> **nothing that cannot be structured-cloned may appear in `element()` options** (the artefact
> `postMessage`s them into that iframe, so a function throws `DataCloneError` and the element never
> initialises — which is what produced a shimmering skeleton and a dead Pay Now), and an element that
> reports nothing inside `XPAY_ELEMENT_READY_BUDGET_MS` becomes the **unavailable** view (Retry / COD /
> Bank Transfer) rather than a shimmer that never ends. Pay Now is still gated on readiness; what changed
> is that the gate can no longer be a dead end.

### 4.4 `confirmPayment()` (v5 signature)

```ts
const result = await xpay.confirmPayment({
  paymentMethodType: sdkMethodFor(selectedMethod), // 'card' | 'jazzcash' (SDK value)
  clientSecret,
  customer: { name: customerName },                // the name the docs require
  encryptionKey,
});
// result: { error: boolean, message: string }
```

- **v5 takes a single options object.** The v4 positional form (`confirmPayment("card", clientSecret, customer, encryptionKey)`) is explicitly not to be used — see the official "Upgrade to XPay Web SDK v5" guide.
- 3DS is handled **by the SDK**, not by us: the challenge appears in an **overlay the SDK injects into our DOM** (anchored to `#xpay-element`, `z-index: 2`) with the authentication document in a **`srcdoc` frame** that POSTs to the card issuer's ACS. We never render OTP/3DS fields, never script into that frame, and the OTP never passes through our origin (observed 2026-09-30 — §7.4 and backend spec §7.9 record the CSP consequences).
- Wrap in `try/catch`: a rejected call means we could not submit (e.g. element incomplete, session problem) → show a customer-safe message and allow a retry.
- **Never** treat `error === false` as "paid". The docs are explicit: the reusable-token/result authority is the webhook; the SDK result is for UI only. We therefore move to `confirming` and let the status action decide.

### 4.5 Status resolution after confirmation

Because the SDK result is not authoritative, the panel resolves the outcome with our backend:

```
confirmPayment() resolves
   ├─ requires_action (3DS / bank or wallet prompt) → state = 'actionRequired' (G6),
   │                    then continue below once the prompt completes, times out or is aborted
   ├─ error === true  → immediately show the curated failure (this IS a definitive
   │                    submission failure for this attempt) + Try payment again
   └─ error === false → state = 'confirming'
                        poll getXpayStatus(paymentIntentId) every 2.5 s, up to ~60 s
                          ├─ PAID            → success view, clear cart
                          ├─ FAILED          → failure view + retry
                          └─ still PENDING   → one refresh=true attempt at ~20 s,
                                               then 'pending' view (never 'failed')
```

| Rule | Value |
|---|---|
| Poll interval | 2.5 s (webhook typically lands within seconds) |
| Attempt cap | ~24 attempts (~60 s), then the `pending` view |
| Escalation | one `refresh=true` call at ~20 s (asks the backend to query XPay directly) |
| Pause | stop polling while `document.hidden`; resume with an immediate poll on visible |
| Network errors | do **not** count as failures; keep polling until the cap |
| Stop conditions | `PAID`, `FAILED`, unmount (`AbortController`) |
| `pending` copy | "We're still confirming your payment. You'll get an email as soon as it's confirmed." + **Check again** + orders link |
| `requires_action` (3DS / wallet prompt) | → `actionRequired` (§6.2 G6): method-aware instruction, cancellable, same 90 s budget, `aria-live` announcement. **Never** a terminal outcome — completion, timeout and abort all fall through to `confirming` |

> "Never claim failure while a webhook may still arrive" is the single most important rule in this section. A false failure makes customers pay twice or abandon a paid order.

### 4.6 Web SDK v5 compliance checklist (from the official upgrade guide)

The docs' *Upgrade to XPay Web SDK v5* guide lists exactly what a v5 integration must and must not do. Our implementation is held to this list; the ⭐ items are asserted by automated tests (§10.1).

| # | Requirement | Why |
|---|---|---|
| 1 | Load `https://js.xstak.com/v5/xpay.js` (or `…/v5/xpay-stage.js` for the test account) — never a v4/v4.1 script | v5 is the current supported artefact |
| 2 | Vanilla: `new XPay({ publishableKey, accountId })` — a **single options object**, not positional arguments | v5 constructor signature |
| 3 | **No `hmacSecret`** anywhere in client configuration ⭐ | v5 removed it; the API signature secret is server-only |
| 4 | If the React package is ever adopted: `@xstak/xpay-element-stage-v5` / `@xstak/xpay-element-live-v5` and the `useXPayClient` hook (the v5 rename of `useXpay`) | The guide's React/Next.js section (we use the vanilla path for MVP — §3.4) |
| 5 | `confirmPayment()` called with **one options object** ⭐ | The v4 positional form is explicitly disallowed |
| 6 | PaymentIntent creation stays on the merchant backend ⭐ | Credential boundary |
| 7 | Test and production artefacts/credentials never mixed — one config source | Documented `Invalid credentials` cause |
| 8 | **BIN discounts are NOT implemented** — we never pass `piClientSecret` and never send `apply_bin_discount`/`tax_info` ⭐ | Deferred to a future phase; keeps the element config and the PI payload minimal |

---

## 5. Server Actions

All in `app/actions/payment.ts` (the existing file), following the established `apiClient` + `handleApiError` pattern (`ibd-frontend/CLAUDE.md`: **all backend calls via server actions**).

### 5.1 `createXpayIntent`

```ts
'use server';

export async function createXpayIntent(input: {
  orderId: string;
  paymentMethod: 'card' | 'jazzcash' | 'easypaisa' | 'googlepay' | 'bnpl' | 'rtp' | 'dqr';
  orderNumber?: string;          // guests
  guestEmail?: string;           // guests
  csrfToken?: string | null;     // guests
  csrfSignature?: string | null; // guests
}): Promise<
  ApiResponse<{
    paymentIntentId: string;
    clientSecret: string;
    encryptionKey: string;
    paymentMethod: string;
    amount: number;
    currency: string;
    piStatus: string;
  }>
>;
```

**Behaviour:**

- Determines guest vs authenticated exactly like `placeOrder` / `reUploadOrderReceipt` (`await auth()` → `session?.user`), forwarding `Authorization` for authenticated callers or the `X-XSRF-TOKEN` / `X-XSRF-SIGNATURE` header pair for guests.
- Calls `POST /payments/xpay/intent` and returns the safe payload (including `publishableKey`/`accountId` if the backend chooses to include them — otherwise they come from §5.3).
- **Never** logs `clientSecret`/`encryptionKey`; never writes them to storage.
- Passes through the backend's error codes so the UI can branch: `PAYMENT_GATEWAY_UNAVAILABLE`, `PAYMENT_GATEWAY_DISABLED`, `ALREADY_PAID`, `ORDER_NOT_PAYABLE`, `UNSUPPORTED_PAYMENT_METHOD`.

### 5.2 `getXpayStatus`

```ts
export async function getXpayStatus(input: {
  paymentIntentId: string;
  guestEmail?: string;
  refresh?: boolean;   // triggers a server-side retrieve from XPay
}): Promise<
  ApiResponse<{
    orderId: string;
    orderNumber: string;
    orderStatus: string;
    paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
    piStatus: string | null;
    paidAt: string | null;
    failureCode: string | null;
    failureMessage: string | null;
  }>
>;
```

- Calls `GET /payments/xpay/:paymentIntentId/status?guestEmail=&refresh=`.
- Must **not** be cached: use `cache: 'no-store'` in the underlying fetch — payment state must never come from a fetch cache.
- Maps 403/404 into user-safe messages.

### 5.2b `getOrderPaymentStatus` 🆕 (A5 / C1 — recovery path)

```ts
export async function getOrderPaymentStatus(input: {
  orderId: string;
  guestEmail?: string;      // guests
  orderNumber?: string;     // guests — BOTH required, matching the intent action
  refresh?: boolean;
}): Promise<
  ApiResponse<{
    orderStatus: string;
    paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
    piStatus: string | null;
    failureCode: string | null;
    attempts: number;
    hasLiveAttempt: boolean;   // → "still confirming"
    canRetry: boolean;         // → "Try payment again"
    attemptsRemaining: number; // → cap messaging (B1)
    lastAttemptAt: string | null;
  }>
>;
```

**Why it exists:** the PI id lives only in memory (§7.6), so **a refresh loses it**. This action is keyed by `orderId` (which the checkout state persists), so the panel can always answer "what happened to my payment?" — and power **Resume payment** (C1). It is the recovery path the PI-keyed action cannot provide.

- Guests prove with `guestEmail` **and** `orderNumber` here — the same pair the intent action sends (§5.2b / §9.4), not the email alone. The backend enforces both-or-neither at the edge (`422`) and then compares both values (`403` for either mismatch), so the action sends both for a guest and returns its own `UNAUTHORIZED` locally when either is missing rather than spending a request to be told the same thing.

### 5.2c Error surfacing (D2 / D4) — reference + countdown

All three actions must surface, when present:

- **`error.reference`** → rendered as *"Reference: req_…"* in the failure view (D2).
- **`error.details.retryAfter`** (and the `Retry-After` header already parsed by `lib/errors`) → rendered as a **live countdown** rather than a generic error (D4), reusing the existing rate-limit handling convention.

`createXpayIntent` additionally branches on the new codes so the UI can act correctly:

| Code | Panel behaviour |
|---|---|
| `ATTEMPT_LIMIT_REACHED` | Curated cap message + one-tap COD/Bank Transfer + countdown |
| `INTENT_IN_PROGRESS` | Treat as "still preparing" — keep the spinner, do **not** error |
| `INDETERMINATE_OUTCOME` | Move to `confirming` and poll by order — **never** offer Try again yet |
| `PAYMENT_GATEWAY_UNAVAILABLE` | Curated unavailable message + COD/Bank Transfer fallback |

### 5.3 `getXpayConfig`

```ts
export async function getXpayConfig(): Promise<
  ApiResponse<{
    enabled: boolean;
    unavailable: boolean;   // breaker OPEN
    publishableKey: string;
    accountId: string;
    sdkUrl: string;
    mode: 'test' | 'live';
    methods: string[];      // SDK values
    currency: 'PKR';
  }>
>;
```

- Called **once per checkout render** (cheap, server-cached ~60 s on the backend).
- Failure → **fail safe by hiding** the online option (checkout must never depend on this call succeeding).
- Consumed by `PaymentStep` (to show/disable the option) and `useXPaySdk` (for the script URL + publishable credentials).

### 5.4 Reuse (no new actions)

| Need | Existing action |
|---|---|
| Create the order | `placeOrder` (`app/actions/orders.ts`) — unchanged except `paymentMethod: 'XPAY_ONLINE'` |
| Order details for the panel/success view | `getOrderById` (authenticated) / `trackGuestOrder(email, orderNumber)` (guests) |
| Cart clearing | `useCartStore().clearCart()` — called only after `PAID` |

### 5.5 Rules

1. **No gateway secret in client code, ever.** Only `publishableKey` + `accountId` cross to the browser; the SDK no longer accepts an HMAC secret (v5 removed it) — and we would not pass one even if it did.
2. **No direct `fetch` to our backend from components** — server actions only.
3. Never echo raw backend/gateway error text to the UI; use the curated map (§8.3b).
4. After a confirmed payment, `revalidatePath` the orders route so the order appears without a hard refresh.

---

## 6. Types & Client State

### 6.1 Type changes

| File | Change |
|---|---|
| `app/(protected)/checkout/types.ts` | `PaymentFormData.method: 'cod' \| 'bank_transfer' \| 'xpay'`; `PaymentFormData.xpayMethod?: 'card' \| 'jazzcash' \| 'easypaisa'`; `OrderSubmissionResult` gains `needsPayment?: boolean`; add `XPayPanelState` |
| `types/api.ts` | `PaymentMethod` union gains `'XPAY_ONLINE'`; add `XpayIntentResponse`, `XpayStatusResponse`, `XpayConfigResponse`, `XpayFailureCode` |
| `types/api.ts` | Add the **named method union** `XpayMethod = 'card' \| 'jazzcash' \| 'easypaisa' \| 'googlepay' \| 'bnpl' \| 'rtp' \| 'dqr'` — these are **SDK** values (backend §2.7 / G3 registry `sdkValue`). The panel's state machine and the element options both use this type, and only methods the backend reports as `enabled && integrationMode === 'embedded'` may ever be offered, so the union can stay complete while the MVP exposes just `card` + `jazzcash` |
| `types/xpay.d.ts` (new) | Minimal ambient declaration for the global SDK surface: `declare global { interface Window { XPay?: XPayConstructor } }` with the methods we call (`element`, `confirmPayment`) — so the SDK stays untyped-but-checked at our call sites |

### 6.2 Payment state machine (`useXPayPayment`)

```ts
type XPayPanelState =
  | { kind: 'initializing' }                                  // lazy-loading the SDK (no PaymentIntent yet)
  | { kind: 'ready'; afterFailure?: boolean }                 // element mounted + readiness true · NOTHING charged
  | { kind: 'preparing' }                                     // Pay Now clicked → creating the PaymentIntent
  | { kind: 'submitting'; intent: XpayIntentResponse }        // confirmPayment in flight
  | { kind: 'actionRequired'; intent: XpayIntentResponse; method: XpayMethod }  // G6 — bank/issuer prompt is on screen
  | { kind: 'confirming'; intent: XpayIntentResponse }        // polling our status
  | { kind: 'paid'; intent: XpayIntentResponse; orderNumber: string }
  | { kind: 'pending'; intent: XpayIntentResponse; orderNumber: string }  // still unconfirmed (not a failure)
  | { kind: 'failed'; intent: XpayIntentResponse | null; failureCode: string; message: string }
  | { kind: 'unavailable'; reason: 'gateway' | 'sdk' };       // breaker open or SDK/CDN load failure
```

**Legal transitions:**

```
(panel opens)
   initializing ──sdk ready──▶ ready ──Pay Now──▶ preparing ──ok──▶ submitting ──▶ confirming
        │                                                          │                    │
        ├──load error / 10s timeout──▶ unavailable                 ├──503────▶ unavailable
        └──503 (config)────────────▶ unavailable                    └──4xx/5xx─▶ failed
                                                                                          │
                                                          confirming ──PAID──▶ paid        │
                                                                    ──FAILED─▶ failed ◀───┘
                                                                    ──cap────▶ pending
failed ──Try again──▶ ready            pending ──Check again──▶ confirming
submitting ──requires_action──▶ actionRequired ──prompt done / timeout / abort──▶ confirming
```

**Ordering guarantees (why this shape):**

- `ready` means *"the element is mounted and can be submitted"* — **no PaymentIntent exists and nothing has been charged**. That is what makes a CDN failure harmless (§8.5).
- The PaymentIntent is created only in the `preparing` step, i.e. on the explicit Pay Now click — **including on a retry**.
- **Try payment again** (`failed → ready`) reopens the form and sends **nothing** (change-log **2.2i**). The element is never unmounted, so the details the customer already entered are still in front of them to review or correct; only their own **Pay Now** click creates the next intent, and it is for the **same order** (§2.3 rule 3) — so a retry can neither send details the customer wanted to change nor produce a second order.
- `ready.afterFailure` is the flag that lets the form say why the failure view has been replaced. It is display-only: it gates no transition and no request.
- **Entering `preparing` does not clear `elementReady`** (change-log **2.2j**). An attempt never re-mounts the element (§4.2, §6.19), so nothing would report readiness back, and the form the retry hands back would keep a **Pay Now** the panel disabled itself — for the life of the panel. A double click still cannot create a second intent: `payNow` only runs from `ready`, and the button is disabled throughout `preparing` and `submitting`.

**Rules:**

- Only `useXPayPayment` writes panel state; components render from it (one writer, one place to reason about).
- `unavailable` is never `failed` — a gateway/CDN problem must not look like the customer's payment was rejected.
- `pending` is never `failed` — see §4.5.
- Transitions are guarded: e.g. a late `confirming` poll cannot overwrite a `paid` state.

**G6 — `actionRequired` is a first-class state, not a spinner (adopted from the reviewed plan §18)**

XPay's `requires_action` means the customer has been handed to their bank/issuer (3-D Secure challenge, or a wallet app/OTP step) and **we are waiting on a human**. Collapsing that into the generic `submitting` spinner is wrong in three ways: the spinner implies *we* are working (so a customer waits passively instead of completing the prompt), it hides the fact that the customer can abort, and a 3-D Secure popup that never appears looks identical to a hang.

What the panel does in `actionRequired`:

| Aspect | Behaviour |
|---|---|
| Messaging | Method-aware: card → *"Your bank needs to verify this payment — complete the prompt to finish."*; JazzCash → *"Approve the payment in the JazzCash app or enter the OTP you received."* |
| Primary affordance | **Do not** disable the panel's exit; keep the element visible. Show *Cancel* (returns to `ready` **without** claiming failure — the intent may still be in flight upstream, so cancelling routes to `confirming`) |
| Timeout | Uses the same 90 s D3 budget as `submitting`; on expiry → `confirming` (**indeterminate**, never `failed`) |
| Accessibility | The change is announced via `aria-live="polite"`; the focus target is the element/prompt, not the button |
| Abort/refresh | Identical to any other in-flight attempt: resolved by order via `getOrderPaymentStatus` (§8.3), because the PI id lives only in memory |

Entry/exit: `submitting ──requires_action──▶ actionRequired ──prompt completed──▶ confirming` (`──timeout/abort──▶ confirming`). It is a *display* state only — `actionRequired` never maps to a terminal outcome, exactly like `pending`.

### 6.3 State ownership

| State | Owner | Lifetime |
|---|---|---|
| Selected payment method (`cod` / `bank_transfer` / `xpay`) | `CheckoutClient` (existing form state) | Checkout session |
| Selected XPay method (`card` / `jazzcash`) | `XPayPaymentPanel` | Panel |
| Order awaiting payment (`orderId`, `orderNumber`) | Checkout form persistence | Survives re-render; no redirect to survive |
| `clientSecret` / `encryptionKey` | `useXPayPayment` memory only | Dropped on unmount/success |
| Panel state machine | `useXPayPayment` | Panel |
| Cart contents | `useCartStore` (persisted) | **Cleared only on `PAID`** |

### 6.4 Draft-order interaction

Spec 023/040's abandoned-checkout drafts are cleared **at order creation** (existing behaviour) — correct here too, because an order now exists and the customer can resume from it. The abandoned-payment recovery path is the backend's `PAYMENT_EXPIRED` email (backend §10), which links to **complete payment**, not "start over".

### 6.5 Cart-clearing rules (explicit)

| Moment | Cart action |
|---|---|
| Order placed for `xpay` | **Keep** the local cart |
| Payment `PAID` | Clear |
| Payment `FAILED` | Keep (the customer can retry or switch method) |
| `pending` | Keep until confirmed or the backend cancels the order |
| Customer chooses COD / Bank Transfer after a failure | Normal existing behaviour (cart cleared at order creation per current flow) |

> Rationale: the existing flow clears the cart at order creation because Bank Transfer always produces an order the customer will pay. For XPay, "order created but not paid" is a common intermediate state, and emptying the cart there makes failure recovery hostile.

---

## 7. Security — Frontend Requirements

### 7.1 F1 — Disable remote SVG optimization in `next/image`

**Finding:** `next.config.ts` sets `images.dangerouslyAllowSVG: true`. An SVG can carry inline scripts; routing untrusted SVG through the image optimizer can enable stored-XSS-class issues if any SVG becomes user- or admin-uploadable. **This matters more now:** a payment iframe lives on our checkout, so an XSS foothold on that page is far more valuable to an attacker.

**Fix:**

```ts
images: {
  formats: ['image/avif', 'image/webp'],
  dangerouslyAllowSVG: false,        // ← was true (audit F1)
  contentDispositionType: 'attachment',
  contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  // ...remotePatterns unchanged
}
```

**Impact review (expected: nil):**
- Product/category imagery is Cloudinary-hosted **raster** (jpeg/png/webp) — unaffected.
- Inline icon SVGs live in JSX (`<svg>` elements in `ProductCarousel`, `QuickViewModal`, `SearchModal`, …) — **not** processed by `next/image`.
- Icon *files* under `public/` served directly are unaffected — this option only governs SVG **optimized through `next/image`**.
- **Verification:** `npm run build` + a visual pass over home, product, category, cart and checkout. If an SVG genuinely needs optimizer treatment, convert it to raster rather than re-enabling the flag.
- `contentSecurityPolicy` / `contentDispositionType` stay (defence-in-depth).

### 7.2 F2 — Remove token/expiry logging from auth code

**Finding:** `auth.config.ts` logs flow steps, decoded token expiry and response shapes throughout `authorize`, the `jwt` callback, `refreshAccessToken` and `decodeJWT`. In production that writes auth-flow metadata to the browser console — noise plus a small information-disclosure surface, and it buries real errors.

**Fix:**

| Change | Detail |
|---|---|
| Delete debug `console.log`s | All `[NextAuth] …` lines logging flow steps, expiry dates, response shapes or user emails |
| Keep genuine error reporting | A single redacted `console.error('[NextAuth] <event>', { reason })` — **no email, no token, no expiry** |
| Dev-only traces | If a trace is still wanted in development, guard with `if (process.env.NODE_ENV !== 'production')` and never include token material |
| `decodeJWT` | Still returns `{}` on failure, without logging the raw error/payload |
| Consistency | Mirrors the backend log-redaction policy (backend §7.7) |

**Acceptance check:** `grep -n "console.log" auth.config.ts auth.ts` shows no token/expiry/email logging; no client file logs `accessToken`.

### 7.3 F3 — Stop persisting the CSRF signature in `sessionStorage`

**Finding:** `lib/csrf.ts:31-34` writes the CSRF **signature** to `sessionStorage`. That signature is the HMAC that makes the guest CSRF pair valid, and `sessionStorage` is readable by **any** script on the origin for the tab's lifetime. With XPay's SDK now running on the checkout page, an XSS anywhere (including a compromised third-party script) could harvest a live pair and forge guest actions.

**Fix — keep the pair purely in memory, and stop fetching it from the browser:**

```ts
// app/actions/csrf.ts  (server action — spec 039's pattern, reused here)
export async function getCSRFTokenPair(): Promise<{ token: string; signature: string } | null> {
  // …fetched server-side; the pair is returned to the caller, which hands it to the
  //  order/payment server actions, which attach it as headers ON THE SERVER
}

// lib/csrf.ts  (client module — no longer fetches anything)
export function purgeLegacyCsrfSignature(): void {
  sessionStorage.removeItem('csrf-signature');   // one-time cleanup, best-effort
}
```

> **Superseded 2026-09-30 (change-log 2.2l).** The fix above originally kept `fetchCSRFToken()` in the
> browser and only removed the `sessionStorage` write. That left the storefront's **last
> browser→backend call** in place, and it cannot work where this app is deployed: the Hugging Face
> Space free tier will not carry custom headers on a browser→backend request, and a credentialed
> cross-origin call must additionally clear the backend's CORS allow-list, which lists no Space
> origin. `app/actions/csrf.ts` had already documented the constraint for the receipt upload (spec
> 039); checkout simply never adopted it. The pair now comes from that server action, so **no client
> module calls the API at all** — see §7.4's `connect-src` row for the knock-on.

| Aspect | Before | After |
|---|---|---|
| Signature storage | `sessionStorage` (persisted, any-script readable) | React state only (`CheckoutClient` already holds it) |
| Reload behaviour | Survived reloads | Re-fetched via the **server action** (automatic, with the existing 50-minute auto-refresh) |
| Other consumers | Any module could read the key | If a non-React caller needs it, expose an **in-memory module accessor** — never persistent storage |
| `sendBeacon` draft path | Reads token/signature from refs (already memory-only) | Unchanged |
| Cleanup | — | `purgeLegacyCsrfSignature()` on mount — the stale key is removed for **every** visitor, because production still runs the pre-041 bundle that writes it |
| Who fetches the pair | The browser (`fetch(…/csrf-token, { credentials: 'include' })`) | **The server** (`getCSRFTokenPair()`) — no client module calls the API |

> The httpOnly `XSRF-SIGNATURE` cookie for same-domain double-submit flows is unchanged — F3 is about the **JS-readable copy**, not the cookie.

### 7.4 X5 — CSP & header work (capture origins first, then add)

Because XPay Element is embedded **on our page**, a CSP is ultimately required — but it is **sequenced after the origin capture** (product-owner decision, 2026-09-22), per backend §7.8:

| Item | Requirement |
|---|---|
| CSP `script-src` | Allow `https://js.xstak.com` (the SDK). **No `unsafe-eval` in the *enforced* policy, no wildcards.** ⚠️ **Corrected 2026-09-30 by the FE-12 *second* run:** the console reported *"Evaluating a string as JavaScript violates … `'unsafe-eval'` is not an allowed source of script"* against `react-server-dom-turbopack-client.browser.development.js` — React's **development** server-components client evaluates the module payload it receives; the production bundle loads `…client.browser.production.js` and does not. So `'unsafe-eval'` is now added **only when `NODE_ENV !== 'production'`** (`buildCspDirectives({ allowUnsafeEval: !IS_PRODUCTION })`) and the policy enforced in production never carries it. **Consequence for the rollout:** the zero-violation check must be run against a **production build** (`npm run build && npm start`), because a `next dev` console legitimately reports dev-only violations the shipped policy cannot produce. ✅ Confirmed 2026-09-30 — the **same** origin serves the element iframe, so one constant covers both. **`'unsafe-inline'` must stay allowed**, because the 3DS2 challenge auto-submit is an inline script inside the SDK's provider-generated `srcdoc` frame (which inherits our policy and cannot carry a nonce) |
| CSP `frame-src` | **`https://js.xstak.com`** — ✅ captured 2026-09-30: the element iframe document is `https://js.xstak.com/v5/core-stage/index.html` (stage). ⚠️ **Corrected 2026-09-30 by the FE-12 console:** the `srcdoc` overlay is not the only frame. The 3-D Secure challenge frames **`https://mtf.gateway.mastercard.com`** (Mastercard MTF/ACS) and **the XPay API host** (the ACS frames our return URL), so both are allow-listed here. Framing ≠ form targeting: see the `form-action` row |
| CSP `connect-src` | ⚠️ **`'self'` + the XPay API host(s) — corrected 2026-09-30 by the FE-12 console.** The original capture concluded `'self'` alone, because the element's card POST to `xstak-pay-stg.xstak.com` is issued *inside* the iframe. **That conclusion was incomplete:** the SDK also opens a **server-sent-events channel from our own document** — `https://xstak-pay-stg.xstak.com/public/v1/sse?pi_client_secret=…` — which is governed by *our* policy and logged as a violation. Both API origins are therefore listed (`https://xstak-pay.xstak.com`, `https://xstak-pay-stg.xstak.com`), since the SDK origin is identical in both environments while the API host is not. ⚠️ **Corrected *again* 2026-09-30 by the FE-12 *second* run:** the SDK is not the only thing that reaches a non-`'self'` origin — **our own API does**, at `http://localhost:5000/api/v1/csrf-token`, logged from `lib/csrf.ts:50`. The CSRF pair, the guest order submission and the order-status reads are plain **browser** `fetch`es to `NEXT_PUBLIC_API_URL`, so F5's *"server actions only"* premise was wrong. Enforcing without that origin would have broken **checkout as a whole** — Cash on Delivery included — for a reason that has nothing to do with XPay. The policy therefore **derives** the origin from `NEXT_PUBLIC_API_URL` (origin only: CSP matches origins, not paths), so it follows the deployment instead of being hard-coded. ⚠️ **And as of change-log 2.2l it is no longer load-bearing:** checkout now takes the CSRF pair from a **server action**, so the storefront makes no browser→backend call at all. The entry stays as **belt-and-braces** — it costs nothing, it keeps the policy correct if a feature ever does call the API from the browser, and removing it would be churn for no gain |
| CSP `frame-ancestors` | ⛔ **Absent 2026-09-30 — do not re-add, but the original reason was wrong and is corrected here.** I first read the console line *"Framing `https://mtf.gateway.mastercard.com/` violates … `frame-ancestors 'self'`"* **from inside the MTF frame** as the 3-D Secure documents **inheriting our policy**. They do not. The disproof is two-part: the violation **kept appearing after the directive was removed from our policy** (a policy without `frame-ancestors` cannot report one), and a header check shows our response carries none while the element document `https://js.xstak.com/v5/core-stage/index.html` serves **no CSP at all**. The policy being violated is **Mastercard's own report-only `frame-ancestors 'self'`** on the ACS document — not ours, and not relaxable by us. It blocks nothing: the run it appeared in completed the challenge and the payment, and the sibling `…/callbackInterface/cspViolationReport` `ERR_BLOCKED_BY_CLIENT` is an ad blocker refusing *their* reporting endpoint. Keeping it out of ours is still correct, on the simpler ground that `frame-ancestors` governs *who may frame us* while these violations concern *what we frame*; clickjacking is covered by `X-Frame-Options: DENY`, sent on every response |
| CSP `form-action` | **Deliberately omitted — do not set `'self'`.** ✅ Learned the hard way from the challenge DOM (2026-09-30): the 3DS2 challenge form posts cross-origin from a `srcdoc` frame that **inherits our CSP**, to an **issuer-chosen** ACS (`mtf.gateway.mastercard.com` in that run). Narrowing this directive breaks the OTP step for any card whose ACS differs; `https:` at most, never a single host |
| Redirect notification | `POST …/callbackInterface/cspViolationReport` appearing as `net::ERR_BLOCKED_BY_CLIENT` in the console is **not our policy** — `net::` errors come from the browser/extension layer, and the ACS's own report endpoint is outside our control (and unframed by our document) |
| `X-Frame-Options` | `DENY` stays (we embed XPay; we are not embedded) |
| `Permissions-Policy` | **Not set — and this is deliberate, not an omission.** The card iframe declares **`allow="publickey-credentials-get *"`** (WebAuthn/passkeys), so a Permissions-Policy header that lists features *without* `publickey-credentials-get` would leave that feature at its `self` default and **silently disable passkeys inside the payment frame**. If a header is added (e.g. to switch off `camera`/`microphone`/`geolocation`, none of which this storefront uses), it MUST include `publickey-credentials-get=(self "https://js.xstak.com")`. `payment` (Payment Request) is still not delegated — nothing observed requires it |
| Violation reporting | `report-uri`/`report-to` are **not wired yet** (no collector endpoint); in the report-only phase violations surface in the browser console, which is enough for a supervised staging run. Wire a collector before enforcing if unattended |
| Rollout | **Phase 1: no CSP** — ship the MVP as-is so nothing can block the element while we prove the integration. **Phase 2 — ✅ captured 2026-09-30, ✅ implemented 2026-09-30, ⚠️ corrected 2026-09-30 after the first supervised run (FE-12)** in `lib/csp.ts` + `proxy.ts` as **`Content-Security-Policy-Report-Only`** (named origin constants; `CSP_ENFORCE=true` switches to the enforcing header). The FE-12 console showed the violations the corrected directives now cover (`connect-src` for the SDK's SSE channel, `frame-src` for the MTF/ACS) and the `frame-ancestors` directive it proved harmful — all three fixed, **with no payment affected** precisely because the policy was report-only. Report-only **cannot block anything**, so it stays in place while M1–M28 runs: verify zero violations on a full staging payment (card **and** a 3DS2 challenge) = **FE-12**, then set `CSP_ENFORCE=true` for production. Keep `XPAY_ENABLED=false` as the instant escape hatch if a CSP change ever blocks the element |

> ✅ **Q4 was answered 2026-09-30** (backend §7.9 / change-log **2.2n**): the SDK **and** the element iframe are both `https://js.xstak.com`. **The production values are now known too** — the official XPay Go-Live Guide gives the production API base as `https://xstak-pay.xstak.com` and the production Web SDK as `https://js.xstak.com/v5/xpay.js`: **the SDK origin is identical in stage and production**, so this policy needs no per-environment variant. ⚠️ **The API host is *not* identical, and *is* needed** — the FE-12 run (change-log **2.2g**) showed the SDK opening its SSE channel to the API host from *our* page, so both API origins are listed as named constants (`lib/csp.ts`) rather than one derived value. The same pass settled **B7**: the element is **iframe-isolated**, so our scope is **SAQ-A-EP**, and the CSP is required by that scope rather than by a scope change.

### 7.5 Payment-specific client rules

| # | Rule | Why |
|---|---|---|
| S1 | Never pass `hmacSecret` to the SDK constructor — v5 removed it, and it is server-side-only regardless | The reference WooCommerce plugin localises `hmacSecret` to the browser; copying that would hand an attacker the signing key |
| S2 | Only `publishableKey` + `accountId` are client-side, sourced from our config endpoint | Publishable by design + required by the element |
| S3 | Never log/persist `clientSecret` or `encryptionKey`; drop them on unmount/success | Per-PI bearer-like credentials (backend §7.6) |
| S4 | Never read, mirror, `postMessage`-intercept or store card field values | Keeps our PCI scope at SAQ-A-EP |
| S5 | Never add our own card number/expiry/CVV inputs around the element | Explicitly forbidden by the docs |
| S6 | Don't echo the gateway's `message` from `confirmPayment`/failures — map `failureCode` to curated copy | Avoids leaking gateway internals |
| S7 | Don't send `guestEmail`, order numbers or payment data to analytics/third-party scripts | PII hygiene |
| S8 | Validate the SDK script URL against an allow-list (js.xstak.com hosts) before injecting it | A tampered config must not be able to load arbitrary JS into the checkout |
| S9 | Any external link rendered as `<a>` gets `rel="noopener noreferrer"` | Tab-nabbing protection |

### 7.6 Frontend audit register

| ID | Severity | Finding | Resolution |
|---|---|---|---|
| F1 | 🟡 Medium | `dangerouslyAllowSVG: true` allows script-bearing SVG through the optimizer | Set `false`; verify with a build + visual pass (§7.1) |
| F2 | 🟡 Medium | Auth-flow token/expiry `console.log`s in production | Removed/redacted with dev-only guards (§7.2) |
| F3 | 🟡 Medium | CSRF signature persisted in `sessionStorage` (XSS-harvestable) | Memory-only + stale-key purge, **and the pair is fetched server-side** (§7.3; change-log 2.2l) |
| F4 | 🟡 Medium | No CSP / no iframe allow-list | ✅ **Resolved 2026-09-30, then corrected by the first supervised run (FE-12, same day)** — the policy is `lib/csp.ts` + `proxy.ts`, shipped **report-only** until FE-12 passes (Suite M, **13** cases, incl. §Suite M-3). Final directives: `script-src`/`frame-src` incl. `https://js.xstak.com`; `connect-src 'self'` + **both** XPay API origins (the SDK's SSE channel is opened from our page) + **our own API origin**, derived from `NEXT_PUBLIC_API_URL` (*belt-and-braces since **2.2l** — checkout now takes the CSRF pair from a **server action**, so the storefront makes no browser→backend call at all*); `'unsafe-eval'` in the **dev** shape only (React's development server-components client evaluates its module payload — the enforced production policy never carries it); `frame-src` also allows **`https://mtf.gateway.mastercard.com`** and the API host (the 3DS challenge); **no `frame-ancestors`** (it answers *who may frame us*, not *what we frame*; the FE-12 line of that name is **Mastercard's own** report-only policy on the ACS, not ours — §6.23 / **2.2m** — and `X-Frame-Options: DENY` carries clickjacking); **no `form-action`**; `'unsafe-inline'` kept in `script-src` |
| F5 | ℹ️ Note | `NEXT_PUBLIC_API_URL` exposes the API origin | **Accepted — with the premise corrected 2026-09-30.** It was recorded as *"the browser never calls our API directly (server actions only; backend CORS allow-list)"*, and the FE-12 second run disproved that: `lib/csrf.ts:50` fetches `/csrf-token` **from the browser**, and the guest order submission and status reads are driven by client code talking to server actions. The exposure itself is unchanged — a public URL by design, with the backend's CORS allow-list as the real control — but the API origin must be in `connect-src` (§7.4) or enforcing the policy would break checkout. ✅ **Closed 2026-09-30 (2.2l):** the browser call that disproved the premise is **gone** — checkout now takes the pair from the `getCSRFTokenPair()` server action, so the storefront makes no browser→backend call at all and needs no CORS allowance; the only cross-origin browser interaction left is the Google sign-in `href`, a navigation |
| F6 | ℹ️ Note | NextAuth session exposes `accessToken` to client components | **Accepted (documented):** existing architecture, short token lifetime, server-side refresh. Revisit if tokenized cards arrive (Phase 2) |

---

## 8. Reliability & Error UX

### 8.1 Resilience rules

| Scenario | Frontend behaviour |
|---|---|
| `getXpayConfig` fails | **Hide** the online option (fail safe); checkout continues with COD/Bank Transfer |
| SDK script slow (> 5 s) | Element area shows a skeleton + "Loading secure payment form…" |
| SDK script fails / 10 s timeout | `unavailable: 'sdk'` → "Online payment is temporarily unavailable. Please choose Cash on Delivery or Bank Transfer." |
| `createXpayIntent` fails — network | "We couldn't reach the payment provider. Please try again." + re-enable Pay Now; cart and form intact |
| `createXpayIntent` → `503 PAYMENT_GATEWAY_UNAVAILABLE` | Curated unavailable message (not an error tone), suggest COD/Bank Transfer |
| `createXpayIntent` → `503 PAYMENT_GATEWAY_DISABLED` | Option hidden up front (no user-visible error) |
| `createXpayIntent` → fractional order total | **Not an error.** The backend rounds **up** to the whole rupee (product-owner decision). The panel displays the **rounded amount** (`amountSent`) so the customer sees exactly what will be charged |
| `createXpayIntent` → `ALREADY_PAID` | Success toast + navigate to the orders page |
| `createXpayIntent` → `ORDER_NOT_PAYABLE` | "This order can no longer be paid online. Please contact support or place a new order." |
| Element mount throws | Treat as `unavailable: 'sdk'`; never a blank panel |
| `confirmPayment` throws | **INDETERMINATE — never show failure.** Map to `confirming` and reconcile (A4/D1): the throw may be a network timeout *after* the payment was submitted. Only an `error === true` with a definitive validation code is a failure |
| `confirmPayment` returns `error: true` | Definitive failure for this attempt → curated message by mapped code + **Try payment again** |
| `confirmPayment` does not settle within 90 s (D3) | Treat as **indeterminate** → force the `confirming` state (we must not hang, and we must not guess) |
| `getXpayStatus` returns `INDETERMINATE_OUTCOME` / `INTENT_IN_PROGRESS` | Show "still confirming" and keep polling — **do not** offer Try again until the state is definite (A6) |
| `createXpayIntent` → `429 ATTEMPT_LIMIT_REACHED` | "Too many payment attempts for this order. Please choose Cash on Delivery or Bank Transfer." + one-tap switch + `retryAfter` countdown (B1/D4) |
| `429` from any limiter | Show the **countdown** from `retryAfter` ("Please wait 42 s"), not a generic error (D4) |
| Poll request fails (network/5xx) | Silent retry — keep showing `confirming`; do not increment failure count |
| Poll hits the cap | `pending` view + **Check again** (never `failed`) |
| Tab backgrounded during polling | Pause polling; on return, poll immediately once |
| Customer navigates away mid-payment | The webhook still resolves the order; the order page and email reflect the real state |
| Offline | Same toasts; nothing is ever assumed paid locally |

**Principle:** never show "payment failed" when the truth is "we don't know yet". Unknown → `pending`. Only a definitive SDK error (`error === true`) or a backend `FAILED` produces the failure view.

### 8.2 Gateway-unavailable handling

`getXpayConfig` is the single gate for showing the option:

| Config state | UI |
|---|---|
| `enabled: false` | Option hidden entirely |
| `unavailable: true` (breaker OPEN) | Option visible but **disabled**, with "Online payment is temporarily unavailable. Please use Cash on Delivery or Bank Transfer." |
| `enabled: true`, SDK load later fails | Option selectable; panel shows the unavailable state + fallback (the config was fresh when the page loaded — the CDN may have failed since) |
| Config call fails entirely | Fail safe: hide the option |

### 8.3 A4 / D1 — Definitive vs indeterminate (the single most important rule here)

The backend classifies every failure (backend §12.4). The frontend **must honour that split**, because the wrong branch charges someone twice or tells a paid customer their payment failed.

| Result | Classification | Frontend behaviour |
|---|---|---|
| `error === true` with a **validation/method** code (form invalid, unsupported method, decline) | **DEFINITIVE** | Failure view + curated message + **Try payment again** |
| SDK **throws** (any reason) | **INDETERMINATE** | → `confirming`, poll the status endpoint. **Never** the failure view |
| SDK **hangs** past 90 s (D3) | **INDETERMINATE** | → `confirming` |
| Network error on intent creation/status | **INDETERMINATE** | → `confirming` / keep polling; never "failed" |
| Backend `5xx` from XPay | **INDETERMINATE** | → `confirming` |

> **The rule stated plainly:** *we only ever say "failed" when we know nothing was charged.* Anything else becomes "confirming", which resolves via the status endpoint (or the backend's reconcile job) into paid / pending / failed. This is what prevents a customer from paying twice because we guessed.

**Recovery path (A5/C1):** because the PI id lives only in memory, a refresh loses it. The panel therefore resolves state by **order** (`getOrderPaymentStatus`) — and reads the view's **two** halves: the order's `paymentStatus` and the latest attempt's `failureCode` / `hasLiveAttempt` (§5.2b):

| Backend state | Panel shows |
|---|---|
| `paymentStatus: PAID` | Success view (cart cleared) |
| `PENDING` + `hasLiveAttempt` | "Your payment is still being confirmed" + **Check again** |
| `PENDING` + `failureCode` + **no** live attempt (**§6.15**) | The **failure view**, in our own words, with **Try payment again** — the attempt definitively failed while the order stays payable, because a failed *attempt* is not a failed *order* (backend §9.1). The button reopens the payment form with those details still in it (§8.4) rather than resubmitting them |
| `PENDING`, nothing in flight, no recorded failure (`canRetry: true`) | The **payment form**; Pay Now mints a new intent for the **same** order, so it *is* "Try payment again" and needs no separate affordance (§6.9 of `041-Progress.md`) |
| `canRetry: false` (cap hit / not payable) | COD / Bank Transfer switch, never a blind retry |

**Support reference (D2):** the failure view renders the backend's `error.reference` as *"Reference: req_…"* with a "quote this to support" hint — this is what turns an undiagnosable complaint into a one-line lookup.

### 8.3b Curated customer messages

| `failureCode` / cause | UI message |
|---|---|
| `AMOUNT_MISMATCH` | "We couldn't verify the payment amount, so the order wasn't confirmed. Our team has been notified." |
| `DECLINED` (issuer decline; test: expiry `05/39`) | "Your payment was declined. Please try another card or a different payment method." |
| `JAZZCASH_FAILED` | "The JazzCash payment wasn't completed. You can try again, check your payment details, or use another method." |
| `JAZZCASH_DETAILS_MISMATCH` (**§6.15**) | "JazzCash couldn't match your wallet details, so the payment wasn't completed. Check that your JazzCash mobile number and CNIC are correct, then try again." |
| `AUTH_FAILED` (3DS / wallet OTP; also `AUTHENTICATION_FAILED`) | "We couldn't verify your identity with your bank, so the payment wasn't completed." |
| `TIMED_OUT` | "The payment timed out before it completed. You can try again." |
| `PAYMENT_FAILED` (definitive, nothing actionable) | The generic copy below |
| `ATTEMPT_LIMIT_REACHED` | "Too many payment attempts for this order. Please choose Cash on Delivery or Bank Transfer." |
| `INDETERMINATE_OUTCOME` | "We're still confirming your last attempt. Please wait a moment and check again." |
| fractional total (rounded up) | No message — the panel simply displays the rounded chargeable amount |
| gateway/SDK unavailable | "Online payment is temporarily unavailable. Please choose Cash on Delivery or Bank Transfer." |
| unmapped | "Your payment couldn't be completed. Please try again or choose Cash on Delivery." |

**`JAZZCASH_DETAILS_MISMATCH` is the one failure where "try again" is not enough on its own.** It means the acquirer rejected the wallet details themselves (its bank code `156`), so the customer's CNIC and JazzCash mobile number have to match before any retry can work — which is why the message names what to check. The wording is **ours**: the gateway's own sentence names internal causes and is never rendered (rule S6), and the backend does not put it on any row an endpoint serves. Two properties of the mapping are deliberate and pinned by tests: the code is matched **explicitly** (the generic `jazzcash` substring match would answer it with the message above it and lose the actionable half), and no definitive failure is ever answered with the **decline** copy — "declined" sends a customer to their bank, the wrong runbook for a wallet that never reached one.

**The wallet failure copy names the review since §6.20** (change-log **2.2j**). §6.19 made the retry a *review*: the form comes back with the wallet number and CNIC still in it, so *"check your payment details"* is an action the customer can actually take — rather than a re-send of what the acquirer has just refused. `JAZZCASH_DETAILS_MISMATCH` already named *which* details; the general wallet failure now says that checking them is an option at all.

**Never** render the gateway's `message` verbatim (rule S6); in development only, log the raw code to the console for debugging.

**G1 — the backend's granular provider codes are internal, not customer-facing.** The backend now distinguishes `INVALID_AUTHENTICATION` / `INVALID_SIGNATURE` / `INVALID_REQUEST` / `PROVIDER_METHOD_NOT_ENABLED` / `INVALID_PAYMENT_INTENT` / `PROVIDER_RESPONSE_MALFORMED` / `PROVIDER_TIMEOUT` / `NETWORK_ERROR` / `INTERNAL_PAYMENT_ERROR` / `INTERNAL_ERROR` / `AMOUNT_REJECTED_BY_PROVIDER` (backend §12.1, §12.5), because *we* need to know which runbook applies. The customer must **not**: these are all our-side or infrastructure problems, so the UI collapses them into **two** outcomes only:

| Backend code (G1) | Frontend classification | Customer sees |
|---|---|---|
| `INVALID_AUTHENTICATION`, `INVALID_SIGNATURE`, `INVALID_REQUEST`, `PROVIDER_RESPONSE_MALFORMED`, `INTERNAL_PAYMENT_ERROR`, `INTERNAL_ERROR` | Definitive **for us**, but **not the customer's fault** | The generic gateway-unavailable message + COD / Bank Transfer switch. **Never** "your payment was declined" — they weren't declined |
| `PROVIDER_TIMEOUT`, `NETWORK_ERROR` | **INDETERMINATE** | → `confirming` (§8.3). The customer may already have been charged |
| `PROVIDER_METHOD_NOT_ENABLED`, `UNSUPPORTED_PAYMENT_METHOD` | DEFINITIVE | Hide/disable that method for this session and prompt another (a JazzCash gateway not enabled in XAP must not be offered) |
| `AMOUNT_REJECTED_BY_PROVIDER` | DEFINITIVE | The generic failure message + support reference; **alert-worthy** for us (a rounding/unit bug) |
| `INVALID_PAYMENT_INTENT` | DEFINITIVE (stale) | Silent re-mint on retry; no message unless it repeats |

> The distinction that matters: a **configuration or signing fault on our side must never be shown as a decline.** A customer who is told "declined" will go and call their bank, or try another card — both wrong, and both damaging. They get "try Cash on Delivery while we fix it", plus a support reference (D2) that lets us find the cause immediately.

**`INTERNAL_ERROR` is in that first row, and it is the one that matters most.** A `5xx` from our own API means the request died somewhere between us and the gateway: we cannot say whether money moved, so it must never render as "your payment failed, try again" — that copy invites a second charge for a payment that may already have succeeded. It classifies as `gateway-unavailable` with `canRetry: false` and the COD / Bank Transfer switch, exactly like the config and signing faults above.

### 8.4 Retry UX

- **Try payment again** → the **payment form**, not XPay. The click reopens the panel's form with the element still mounted and the details still in it, so the customer can review, correct or replace them — or switch method — before anything is sent. The retry click itself submits nothing.
- **Pay Now** is then the only click that creates a PaymentIntent: a **new** intent for the **same** `orderId`, with the method selected at that moment. Because the element was never unmounted (§4.2) the customer re-enters nothing, and because the order is reused they can never end up with a second order (§2.3 rule 3).
- **Pay Now on the returned form is live** (change-log **2.2j**): readiness is the element's to report and an attempt never re-mounts it, so nothing may clear it on the way into `preparing`. A greyed-out Pay Now behind the details the customer came back to correct is not a retry at all — it is the §6.20 defect.
- **Why the round trip** (change-log **2.2i**): submitting on the retry click re-sent the details sitting in the element's iframe — for a declined card, *the same card the issuer had just declined* (`05/39`: the same decline, twice), and for JazzCash the very details the acquirer had rejected, neither with any opportunity to correct. That is what the first supervised staging run of the §6.18 fix showed (M7, M10), one click after the dead end it had just closed.
- While `preparing`/`submitting`: spinner + disabled button; Pay Now is additionally gated on the element's readiness (§4.3).
- **D4 is unaffected in effect.** The failure view's **Try payment again** stays disabled until `retryAfter` has elapsed, so the form — and the Pay Now it leads to — cannot be reached early; the customer can meanwhile read the details, which a dead button would not have let them do.
- If the retried Pay Now returns `ORDER_NOT_PAYABLE` (order cancelled meanwhile): message + link to start a fresh checkout. `ATTEMPT_LIMIT_REACHED` offers the COD / Bank-Transfer switch only — no retry, the backend has already ruled one out.
- Address/draft state is preserved, so the customer never re-enters data.

### 8.5 `js.xstak.com` CDN outage — customer-facing playbook

| Moment | What the customer sees | What we must never do |
|---|---|---|
| Online option visible, panel not opened | Normal | Load the SDK eagerly on page load |
| Panel opens, SDK loading | Reserved-height skeleton + "Loading secure payment form…" | Show a blank/grey box |
| `onerror` or the 10 s timeout | "Online payment is temporarily unavailable. Please choose Cash on Delivery or Bank Transfer." + **Use Cash on Delivery** / **Use Bank Transfer** one-tap switches + **Retry** | Leave Pay Now enabled over a dead element |
| After switching method | The address/shipping form is **preserved** — only the payment method changes | Make them re-enter anything |
| Customer retries later in the session | A fresh SDK load attempt | Cache the failure for the whole session |

**Why this is financially safe:** the PaymentIntent is created on the **Pay Now click, after the element has mounted** (§2.1, §3.2), so a CDN failure happens *before* any XPay API call — no orphaned intents, no wasted gateway calls, and the failure is cosmetic rather than a data-cleanup problem.

**Detection & operations:** the panel reports `xpay.sdk.load_failure`, so an elevated rate alerts us (backend §13). A short outage needs no customer communication — the fallback is graceful. For a prolonged outage, set `XPAY_ENABLED=false` and the option disappears cleanly for everyone; COD and Bank Transfer keep working.

**What we cannot fix:** a customer mid-payment when the CDN dies simply cannot complete. No money moves, the PI stays non-terminal, and the backend's stranded-intent reconciler then the abandoned-order sweep close the order (`CANCELLED`, stock restored, retry email). We also do not self-host/mirror the SDK or pin SRI hashes (see backend §8.5) — both are open questions for XPay (**FE-Q8**).

---

## 9. Responsive Design, Accessibility & Motion

### 9.1 Responsive (per root `CLAUDE.md`: all pages responsive)

| Breakpoint | Behaviour |
|---|---|
| Mobile (≤ 640 px) | Payment options stack vertically, full-width tap targets (≥ 44 px); the element area is full-width; the Pay Now button is full-width; status cards are single-column |
| Tablet (641–1023 px) | Same single-column layout with wider padding; status cards centred `max-w-xl` |
| Desktop (≥ 1024 px) | The existing two-column checkout layout (payment panel left, order summary right) |
| Element sizing | The panel reserves a **stable minimum height** for the element area so mounting it does not cause layout shift (CLS) — the iframe loads asynchronously |
| Long content | Order numbers and curated messages wrap (`break-all` for ids); no horizontal scroll |
| Sticky action | On mobile, keep **Pay Now** reachable without hunting (sticky footer within the panel, not the page) |

### 9.2 Accessibility

| Requirement | Implementation |
|---|---|
| Method selection | Real `<input type="radio">` with an associated label for the third option — never a clickable div |
| Disabled (unavailable) state | `aria-disabled` + reason text linked via `aria-describedby` — never a silently dead control |
| Element container | Labelled region (`<section aria-labelledby="xpay-heading">`) with a visible heading like "Pay securely by card or wallet" so screen-reader users know the fields are third-party-hosted |
| Readiness-driven button | `disabled` + `aria-describedby` pointing at the helper text; announce the reason once, not on every keystroke |
| Status changes | `aria-live="polite"` announced **once per state change** (`initializing → ready → preparing → confirming → paid/failed`) — not on each poll tick |
| Failure | `role="alert"` (announced immediately); `pending` uses `role="status"` |
| Retry button | Real `<button>`, focusable, spinner `aria-hidden`, text conveys progress ("Trying again…") |
| Focus management | On state change, move focus to the status heading so the outcome is announced in context |
| Colour contrast | Curated messages meet WCAG AA; status never conveyed by colour alone (icon + text) |
| Reduced motion | Honour `prefers-reduced-motion` (skip transforms/fades) |
| Keyboard | Full tab order: method radios → element fields (inside the iframe) → Pay Now → status controls. No keyboard traps added by us |

### 9.3 Motion conventions

Follow the existing checkout patterns (module-level variants, e.g. `fadeUp` in `PaymentStep.tsx`):

| Element | Animation |
|---|---|
| New payment option / panel appearing | `fadeUp` on mount, 0.28 s (matching existing method panels) |
| Method toggle (Card ↔ JazzCash) | Cross-fade + re-mount the element; no layout jump (reserved height) |
| `initializing` → `ready` | Skeleton → element fade-in (0.2 s) |
| `ready` → `preparing` | Pay Now spinner + "Preparing secure payment…" |
| `confirming` | Subtle spinner; **no** looping/never-ending animation after a resolved state |
| Transition to paid/failed | Cross-fade via `AnimatePresence`, 0.2–0.3 s |
| Failure view | Gentle fade-up; no shake/bounce |
| Unavailable state | Static, informational — motion would imply activity that isn't happening |

All animation uses the project's `motion/react` package and must never block interaction.

### 9.4 Loading states summary

| State | Indicator |
|---|---|
| Config loading | Online option hidden until known (no flash of an option that then disappears) |
| SDK loading | Reserved-height skeleton + "Loading secure payment form…" |
| `initializing` | Reserved-height skeleton + "Loading secure payment form…" |
| `ready` | Element mounted; Pay Now disabled until readiness reports true, with helper text |
| `preparing` | Pay Now spinner + "Preparing secure payment…" |
| `submitting` | Pay Now spinner + disabled; label "Processing…" |
| `actionRequired` (G6) | **No** blocking spinner — method-aware instruction + element/prompt visible; *Cancel* available; announced via `aria-live` |
| `confirming` | Status card with spinner + "Confirming your payment…" |
| `pending` | Static status card (**no** spinner) + **Check again** |
| Retry | Button spinner + disabled |

---

## 10. Testing

### 10.1 Unit / component tests (Vitest + Testing Library — matches the existing `vitest.config.ts` setup)

| Target | Coverage |
|---|---|
| `PaymentStep` | Renders three options · selecting Pay Online shows the XPay panel and hides the receipt/account UI · `gatewayUnavailable` renders a disabled option with the reason · keyboard selection works · **COD and Bank Transfer behaviour unchanged** (regression) |
| `ReviewStep` | XPay label + "you won't leave this page" notice; summary values unchanged |
| `useXPaySdk` | Skips loading when `window.XPay` exists · injects the script once for concurrent mounts · `onerror` → `failed` · timeout → `failed` · a late load after timeout does not flip to `ready` · **rejects a non-allow-listed URL** (rule S8) |
| `XPayElementMount` | Initialises with `{ publishableKey, accountId }` only — **asserts no `hmacSecret` is passed** (S1 guard) · passes SDK-side `paymentMethods` values · re-mounts on method change · cleans up on unmount |
| `useXPayPayment` | Full state machine: `initializing → ready → preparing → submitting → confirming → paid/failed/pending` · **asserts the element mounts and reaches `ready` with NO PaymentIntent created** (CDN-outage safety, §8.5) · **A4/D1: a thrown `confirmPayment` goes to `confirming`, never `failed`** · **D3: a hang past 90 s also goes to `confirming`** · 503 → `unavailable` (not `failed`) · poll cap → `pending` (not `failed`) · `refresh=true` issued once · pauses while hidden · network errors don't count as failures · aborts on unmount · a late poll cannot overwrite `paid` |
| **G6** `actionRequired` | `requires_action` → `actionRequired` with the **method-aware** message · completing/timing out/aborting all lead to `confirming` (**never** `failed`) · *Cancel* does not claim a failure · the state is announced for screen readers and is not rendered as a blocking spinner |
| **G1** provider-code collapse | `INVALID_SIGNATURE` / `INVALID_AUTHENTICATION` / `INVALID_REQUEST` / `PROVIDER_RESPONSE_MALFORMED` / `INTERNAL_PAYMENT_ERROR` render the **gateway-unavailable** message (never a decline) · `PROVIDER_TIMEOUT` / `NETWORK_ERROR` route to `confirming` · `PROVIDER_METHOD_NOT_ENABLED` / `UNSUPPORTED_PAYMENT_METHOD` disable that method for the session · the raw provider/gateway message is never rendered (rule S6) |
| **A5/C1** `getOrderPaymentStatus` + Resume | After a simulated refresh (PI id lost) the panel resolves by **order** and renders the correct state (confirming / retry / success / cap-hit fallback) |
| **D2** reference | The failure view renders `error.reference`; it is **absent** when the backend sent none, and never fabricated |
| **D4** countdown | A `429` with `retryAfter` renders a live countdown, not a generic error; `ATTEMPT_LIMIT_REACHED` also offers COD/Bank Transfer |
| `confirmPayment` invocation | Uses the **v5 options object** (asserts the positional v4 form is never used) · maps the selected method to the SDK value |
| `XPayFailureView` | Each `failureCode` → its curated message · unmapped → generic · **never** renders the gateway's `message` (S6) · retry fires the callback and disables while pending |
| `PaymentStatusBanner` | Shows for `payment_failed=1`, dismissible, Resume fires the callback |
| `CheckoutClient` (XPay path) | `placeOrder` for `xpay` opens the payment panel (not the success view) · **cart is NOT cleared** before `PAID` (§6.5) · cart cleared on `PAID` |
| `lib/csrf` | `fetchCSRFToken` no longer writes to `sessionStorage` (F3 guard) · returns `null` on non-OK · stale key purged on load |
| `next.config` policy | Config assertion that `dangerouslyAllowSVG === false` (F1 guard) |
| `auth.config` hygiene | Source-scan test asserting no `console.log` of token/expiry in `auth.config.ts` (F2 guard) |

### 10.2 Manual / E2E checks

Backend test cards are in the backend spec §14.3. Frontend-specific checks:

| # | Check |
|---|---|
| FE-1 | Mobile (real device or 375 px): payment panel, element and status views usable; no horizontal scroll; Pay Now reachable |
| FE-2 | Keyboard-only run: select Pay Online → pay → reach the success view |
| FE-3 | Screen reader announces confirming → result **once** (not per poll tick) |
| FE-4 | Slow 3G: element skeleton shows; repeated Pay Now clicks do not create two intents |
| FE-5 | Offline mid-poll: no false failure; recovers on reconnect |
| FE-6 | Decline (`05/39`) → curated message → **Try payment again** → success on the same order |
| FE-7 | Method switch (Card → JazzCash) after a failure creates a new intent and the element re-mounts correctly |
| FE-8 | Block `js.xstak.com` in devtools → unavailable message + one-tap COD/Bank Transfer fallback; **no PaymentIntent created** (verify in the backend logs/DB); Retry works after unblocking |
| FE-9 | Existing COD order and Bank Transfer order (with receipt) still work end-to-end |
| FE-10 | `prefers-reduced-motion` honoured |
| FE-11 | No console errors/warnings through the flow; **no secrets** in the console, network tab or bundle (`grep` the build output for `xpay_sk_`, HMAC secrets) |
| FE-12 | CSP violations: zero in staging on a complete payment run | ✅ **PASSED 2026-09-30 (§6.24)** — run against a **production build** (`npm run build && npm start`) with `CSP_ENFORCE=true` **enforcing on the wire** (report-only header absent, `frame-ancestors` False, `unsafe-eval` False). Sandbox **Challenge** card run **twice** (M2 and M4), both **paid**, **zero violations of our directives**. The only console lines were Mastercard's own ACS `frame-ancestors 'self'` — third-party, and §6.23 established it is emitted by the framed document, not by us. The `unsafe-eval` report from the earlier report-only run did not reappear. Two defects were found and fixed on the way to the gate: the 404 `/contact` link and `UntrustedHost` on `npm start`. ⚠️ Trim `xstak-pay-stg.xstak.com` at go-live |

### 10.3 Test-case documentation

Per root `CLAUDE.md`, a **`041-xpay-payment-gateway-TEST-CASES.md`** will be created in `ibd-frontend/specs/` **after implementation**, recording executed cases (ID, steps, expected, actual, status). The tables above are its skeleton.

---

## 11. Implementation Phases

### Phase 0 — Prep (0.5 day)

- [ ] Read `OrderSuccess.tsx`, `ReviewStep.tsx`, `OrderSummary.tsx`, `useCheckoutForm.ts`, `CheckoutClient.tsx` and confirm exact integration points
- [ ] Confirm Q4 (XPay origins) so the CSP diff can use real values — otherwise implement with named constants and fill them in
- [ ] Backend Phase 3 (intent + status + config endpoints) available in staging

### Phase 1 — Audit fixes F1–F3 (0.5 day)

- [ ] `dangerouslyAllowSVG: false` + build/visual verification
- [ ] Auth logging cleanup (F2)
- [ ] CSRF signature memory-only + stale-key purge (F3)
- [ ] Regression tests for all three

### Phase 2 — Payment option & intent creation (1 day)

- [ ] `PaymentStep` third option (+ `gatewayUnavailable`)
- [ ] `ReviewStep` label; type changes (`checkout/types.ts`, `types/api.ts`, `types/xpay.d.ts`)
- [ ] Server actions: `getXpayConfig`, `createXpayIntent`
- [ ] `useOrderSubmission` cart-preservation change; `CheckoutClient` opens the payment panel
- [ ] `useXPayPayment` skeleton: `initializing → ready | unavailable` (element mounted, **no** PaymentIntent created)

### Phase 3 — Element & confirmation (1.5 day)

- [ ] `useXPaySdk` (lazy, config-driven, allow-listed, timeout)
- [ ] `XPayElementMount` (publishable creds only, method mapping, re-mount on switch)
- [ ] Readiness → Pay Now enablement + helper text
- [ ] `confirmPayment` (v5 options object) + `submitting` state
- [ ] **A4/D1 + D3** definitive-vs-indeterminate split: thrown/hung confirm → `confirming`, never `failed`; 90 s settle timeout
- [ ] `getXpayStatus` + `confirming` polling with cap/escalation/pause
- [ ] **A5/C1** `getOrderPaymentStatus` + **Resume payment** (order-scoped recovery after a refresh)
- [ ] **D2/D4** render `error.reference` and the `retryAfter` countdown; handle `ATTEMPT_LIMIT_REACHED`, `INTENT_IN_PROGRESS`, `INDETERMINATE_OUTCOME`

### Phase 4 — Result states & retry (0.5 day)

- [ ] Success view + cart clearing + orders revalidation
- [ ] `XPayFailureView` + curated messages (incl. the two new codes) + retry
- [ ] `pending` view + **Check again**
- [ ] `PaymentStatusBanner` for resumed checkout

### Phase 5 — Security & polish (1 day)

- [ ] F1 + F3 fixes first (they reduce XSS blast radius on the checkout page)
- [x] **Origins captured 2026-09-30** — SDK + element iframe are both `https://js.xstak.com`, so one constant covers `script-src` **and** `frame-src`; `connect-src` is **not** `'self'` alone — the SDK opens an SSE channel to the API host from our document (**2.2g**), *and* our own API origin was required because the browser fetched `/csrf-token` directly (**2.2k** — that call is now gone, so the entry is **belt-and-braces** rather than load-bearing, per **2.2l**). Both corrected by observed console output, not by reasoning (§7.4; evidence in `ibd-backend/specs/041-xpay-payment-gateway-TEST-CASES.md` §5d and the frontend record's §Suite M-2/§Suite M-3)
- [x] **CSP implemented 2026-09-30** in `lib/csp.ts` + `proxy.ts` with named origin constants, the two derived values (API origin, dev-only `'unsafe-eval'`) and the two deliberate omissions (`form-action`, `frame-ancestors`), sent as **`Content-Security-Policy-Report-Only`** — asserted by Suite M (**13** cases). ⬜ Set `CSP_ENFORCE=true` after zero violations on a full payment run **against a production build** (FE-12); `Permissions-Policy` stays unset until the WebAuthn grant is included (§7.4)
- [ ] Responsive, accessibility and motion pass (focus management, aria-live, reduced motion)
- [ ] PII/secret verification across console, network, bundle and analytics (S3/S7, FE-11)

### Phase 6 — Verification (0.5 day)

- [ ] Unit/component tests green; full manual FE-1…FE-12
- [ ] No regression in COD/Bank Transfer (existing test suite)
- [ ] `npm run build` + `npm run lint` clean
- [ ] Create `041-xpay-payment-gateway-TEST-CASES.md`

**Total: ~3.5–4.5 days** (frontend), running after or alongside backend Phases 1–5. The hardening pass (A4/D1, A5/C1, D2–D4) added ~0.5 day — it buys the recoverability and honesty of the payment outcome, which is where a checkout loses trust.

---

## 12. Rollback & Feature Flag

| Layer | Mechanism | Effect |
|---|---|---|
| **Server-side kill switch** | Backend `XPAY_ENABLED=false` | `getXpayConfig` returns `enabled: false` → the online option disappears (no frontend deploy) |
| Breaker degradation | `unavailable: true` | Option visible but disabled with the fallback message |
| Client-side hide | Config-driven rendering | Instant; fails safe if the config call fails |
| CSP rollback | Keep the previous header set behind a one-line revert in case the CSP blocks the element in production | Prevents a payment outage caused by a header change |
| Cart safety | Cart preserved until `PAID` | A rollback never leaves customers with an empty cart and an unpaid order |
| Redeploy | Revert the feature branch | Full reversion; no client-side payment state is persisted (no `localStorage`/`sessionStorage` writes) |
| Customer mid-payment | The webhook still resolves the order; order pages and emails reflect the truth | No orphaned state |

**Note:** keep the payment panel able to render a "check your orders" state even if the feature is later removed, so a customer mid-flow never hits a dead end.

---

## 13. Open Questions

**Resolved by the product owner (2026-09-22):**

- **Amount handling** — the backend rounds fractional totals **up to the whole rupee**; the panel shows the rounded chargeable amount. No client-side precision handling is needed, and there is no "unsupported amount" error path.
- **MVP method scope** — **Card + JazzCash**; Raast (RTP/DQR) and EasyPaisa follow after payment-test clearance.
- **FE-Q2 (stage SDK URL)** — use the URL XPay support supplied (`https://js.xstak.com/v5/xpay.js`); the SDK URL is **config-driven** (from `getXpayConfig`), so switching to `v5/xpay-stage.js` is a backend env change with **no frontend deploy**.
- **Backend credentials** — `XPAY_STAGE_API_KEY`, `XPAY_STAGE_PUBLIC_KEY`, `XPAY_API_SIGNATURE_SECRET` and `XPAY_API_WEBHOOK_SECRET` are configured; the frontend never sees them. It receives only `publishableKey`, `accountId` and `sdkUrl` from our own config endpoint.
- **Refunds** — Phase 2.

**Still open (verification tasks, none blocking):**

| # | Question | Impact |
|---|---|---|
| FE-Q1 | ✅ **Resolved 2026-09-30** — origins captured **and** the policy implemented: `script-src`/`frame-src` = `https://js.xstak.com` (iframe document `/v5/core-stage/index.html`; production is the same origin), `connect-src 'self'` (the element's API calls leave from inside the iframe), **no `form-action`**, `'unsafe-inline'` kept. Shipped **report-only** (`lib/csp.ts` + `proxy.ts`); Suite M pins all 8 decisions | ⬜ **FE-12 only:** watch a full staging payment + 3DS2 challenge for zero violations, then set `CSP_ENFORCE=true`. The Permissions-Policy header remains deliberately unset (WebAuthn delegation — §7.4) |
| FE-Q2 | **Q2 (backend)** — confirm the stage SDK URL (`xpay-stage.js` vs `xpay.js`); support supplied the live URL with a stage account | Decides `XPAY_SDK_URL`; a mismatch is a documented `Invalid credentials` cause |
| FE-Q3 | **Q10 (backend)** — if the customer may switch payment method, does the PaymentIntent need recreating with the new `payment_method_types`, or can one PI serve multiple methods? | Determines whether the method toggle re-creates the intent or just re-mounts the element |
| FE-Q4 | ✅ **Closed 2026-09-28 against the artefact** — **SDK API details**: the readiness signal is the element iframe's `xpay-ready` / `iframeLoaded` message (there is **no** element-level `onReady` in v5: it occurs once per build as the static `XPay.onReady` that calls `window.xpayIsReady`), and `element()` options are `postMessage`d into that iframe, so only structured-cloneable values may be passed | Needed for precise button enablement and error mapping |
| FE-Q5 | **Refund/cancellation copy** — what should the customer be told about refunds for online payments (manual at first)? | Copy only |
| FE-Q6 | **Bilingual copy** — should the payment option and failure messages be Urdu/English like other storefront areas where applicable? | Copy only |
| FE-Q8 | **CDN resilience for `js.xstak.com`** — is there a documented alternate host or self-host option for the v5 script, a status page/SLA, and are the element **iframe origins on the same host**? Also: does XPay publish an SRI hash / does the script URL change? | Determines whether we can add a second-host fallback loader or safely pin integrity (we currently do **neither** — §8.5, backend §8.5) |
| FE-Q9 | **Analytics** — do we want payment-funnel events (method selected, intent created, paid, failed, SDK load failure) in our own analytics, without PII? | Product decision; must respect rule S7 |

> Backend open questions Q1–Q13 are tracked in `ibd-backend/specs/041-xpay-payment-gateway.md` §17.1 and affect this spec's failure-code mapping, method list and CSP.

---

## References

- Backend spec: `ibd-backend/specs/041-xpay-payment-gateway.md`
- Superseded spec: `ibd-frontend/specs/037-payfast-integration.md`
- XPay Web SDK guide: `https://docs.postexglobal.com/guide/XPay-Web-SDK-35d392f1802181098efee23ee2bf944a`
- XPay v5 upgrade guide: `https://docs.postexglobal.com/guide/Upgrade-to-XPay-Web-SDK-v5-396392f1802180ad9ecfe2337a2ffb7f`
- Configure displayed payment methods: `https://docs.postexglobal.com/guide/Configure-displayed-payment-methods-35d392f18021818d8374c297ac388a04`
- Sample integration repo: `https://github.com/XStakCommerce/xpay-element-public-demo/tree/stage`
- Merchant credentials/test data: `XPAY_INFO.md` (repo root)
- Related: `039-online-transfer-payment.md`, `040-account-area-ui.md`, `029/032-checkout-refactoring-ux`, `027/028-guest-checkout`, `017-recaptcha-integration.md`, `034-cloudflare-turnstile-integration.md`
- Stack conventions: TailwindCSS v4, `motion/react`, Zustand (`useCartStore`), Next.js 16 App Router + Server Actions, NextAuth v5 (`auth.config.ts`)
- Next.js 16 note: read the relevant guide in `node_modules/next/dist/docs/` before writing code (per `AGENTS.md` — this version has breaking changes vs. training data)

---

## Change Log

| Date | Version | Changes | Author |
|------|---------|---------|--------|
| 2026-09-22 | 1.0 | Initial specification for a hosted **redirect** checkout (card form + OTP modal + return page + polling) | System |
| 2026-09-22 | **2.0** | **Rewritten for the embedded XPay Element model.** Redirect/return-page design withdrawn; XPay Web SDK v5 (lazy script, `new XPay`, `element()`, v5 `confirmPayment` options object) specified; publishable-only client credentials (no `hmacSecret`); config-driven SDK URL; payment state machine with `unavailable`/`pending` semantics; cart preserved until `PAID`; CSP/iframe hardening + F1–F3 promoted to MVP requirements; test, phase and rollback plans rebuilt | System |
| 2026-09-22 | **2.0a** | Decisions: MVP = **Card + JazzCash**; **BIN discounts → backlog** (never pass `piClientSecret`); element mounts **before** PI creation; CSP sequenced after origin capture with `js.xstak.com` CDN-outage playbook (§8.5); v5 compliance checklist (§4.6) | System |
| 2026-09-22 | **2.1** | **Security/flow/error hardening pass.** **A4/D1** definitive-vs-indeterminate split (a thrown or hung `confirmPayment` now goes to `confirming`, never `failed` — prevents double charges and false failures) · **D3** 90 s settle timeout · **A5/C1** order-scoped `getOrderPaymentStatus` + Resume payment (fixes the refresh-loses-the-PI-id dead end) · **D2** `error.reference` shown in the failure view · **D4** `retryAfter` countdown · new curated messages for `ATTEMPT_LIMIT_REACHED` / `INDETERMINATE_OUTCOME` · new tests, phases and references to the backend's A/B/C/D guards | System |
| 2026-09-22 | **2.2** | **Architecture-review adoption pass.** **G6** new first-class `actionRequired` panel state for `requires_action` (3-D Secure / wallet OTP) — method-aware messaging, cancellable, 90 s D3 budget, `aria-live` announcement, never terminal · **G1** the backend's new granular provider codes are collapsed **customer-side into two outcomes** (our fault → "try COD while we fix it" + support reference; transport fault → `confirming`), so a signing/config fault is **never** shown as a card decline · tests and loading/motion rows for both · cross-references to backend §3.5, §6.6–6.7, §12.1 and its §15 go-live checklist | System |
| 2026-09-29 | **2.2b** | **`INTERNAL_ERROR` joins the "our fault" set, and the order-status action sends the full guest pair.** The API's own `5xx` code was the one fault code missing from `GATEWAY_FAULT_CODES` (§8.3b table 2): a `500` therefore fell through to the generic branch — *"We could not complete your payment. Please try again."* with `canRetry: true` — which is the one thing §8.3b forbids, since a crash mid-payment leaves us unable to say whether money moved. It now renders the gateway-unavailable copy with the COD / Bank Transfer switch and no blind retry (§8.3b, G1 row 1). Separately, `getOrderPaymentStatus` (§5.2b) now sends `guestEmail` **and** `orderNumber` for guests — the pair the backend has always required on that route, and the pair the intent action has always sent (backend change-log **2.2j**); the action rejects a guest request with a missing half locally as `UNAUTHORIZED` instead of spending a request on a `422`. The PI-keyed action is unchanged: it takes the email alone, because the PI id is a capability that never left the tab (A5). Tests: `xpay-messages` asserts the new code through the client's own `ErrorCode.INTERNAL_ERROR` member (30 cases) | System |
| 2026-09-29 | **2.2c** | **The panel learns why a wallet payment failed — three new backend codes, and one that the substring pass could not reach.** Backend change-log **2.2m** (§6.15) now derives the failure reason from XPay's **transaction verdict** rather than mirroring `pi_status`, so a failed JazzCash attempt arrives as `JAZZCASH_DETAILS_MISMATCH` instead of the word *"requires_payment_method"* — which was both unactionable and, read literally, a statement that nothing had failed. `classifyXpayFailure` gets explicit cases for `JAZZCASH_DETAILS_MISMATCH` (definitive, retryable), `AUTH_FAILED` (also `AUTHENTICATION_FAILED`, so our enum spelling and the provider's own wording cannot diverge) and `PAYMENT_FAILED` (definitive, generic copy). Two of them **could not** have been handled by the existing substring pass: `AUTH_FAILED` does not contain "authentic", and `JAZZCASH_DETAILS_MISMATCH` contains "jazzcash" — so it would have been answered with the general JazzCash copy, silently losing the only sentence that tells the customer their CNIC and wallet mobile number have to match. The new copy is **ours** and names the fix, per §8.3b rule 1: *"JazzCash couldn't match your wallet details, so the payment wasn't completed. Check that your JazzCash mobile number and CNIC are correct, then try again."* No provider sentence is rendered or stored (the backend keeps that prose out of everything an endpoint serves). Tests: two new cases in `xpay-messages` (**32**), including a guard that no definitive failure code is ever answered with the **decline** copy — "declined" sends a customer to their bank, which is the wrong runbook for a wallet that never reached one. | System |
| 2026-09-30 | **2.2d** | **FE-Q1 answered — the CSP allow-list is known, and the PCI question underneath it is closed.** One staging checkout (DevTools → Elements/Network, two runs) showed the element rendering inside a **cross-origin iframe** at `https://js.xstak.com/v5/core-stage/index.html` (stable across both), with the card payload POSTed **from that iframe** — `Referer: https://js.xstak.com/` — to `xstak-pay-stg.xstak.com/public/v1/payment/intent/confirm` as **ciphertext**, while the only requests reaching our origin were Next.js server actions carrying `orderId`/`paymentIntentId`/`guestEmail`. **So the element is iframe-isolated and our scope is SAQ-A-EP — observed, not assumed** (backend §7.9, change-log **2.2n**, gap **G-5** closed; M27 done). For the CSP that leaves **one** third-party origin: `script-src` **and** `frame-src` allow `https://js.xstak.com` (one constant covers the SDK and the element), and `connect-src` is **`'self'`** — the element's API calls happen *inside* the iframe and are governed by its own policy, so the `xstak-pay-stg` host the earlier table listed does **not** belong in ours (§7.4, F4). Still to watch, deliberately recorded: whether a **3DS-challenge** adds a frame origin (check at M2/M4) and the **production** host names (`-stg` / `v5/core-stage/` are stage-specific). The CSP itself — named constants, **report-only first**, zero violations on a full staging run (**FE-12**), then enforce — is the last item in this phase | System |
| 2026-09-30 | **2.2e** | **The 3DS2 challenge, read off the DOM — and the two CSP directives it forbids us to harden.** The sandbox 3DS2 **Challenge** card rendered its OTP step as a **full-viewport overlay the SDK injects into our DOM** (`#3ds-popup-main__xpay-element`, `position: fixed; inset: 0; z-index: 2`, `data-dom-node="#xpay-element"`) wrapping a boxed iframe (`#3ds-iframe__xpay-element`, 40 % × 75 %) that is **`srcdoc`-based, not `src`-based** — its document is an inline form POSTing a `creq` field to `https://mtf.gateway.mastercard.com/acs/mastercard/v2/prompt`, plus an inline script that submits it. Three consequences, the first two of which would have been discovered in production otherwise: (1) **`frame-src` needs nothing extra** — a `srcdoc` frame has no third-party URL to allow, which is exactly why the SDK can build the challenge; (2) **`form-action` must stay unset.** A `srcdoc` document **inherits our policy**, so the challenge's cross-origin POST is governed by *our* `form-action` — the conventional `form-action 'self'` hardening would **break every 3DS2 challenge**, and pinning one ACS host is unsafe because the ACS is chosen **per issuer** (this card went to Mastercard MPGS); `https:` at most. (3) **`script-src` must keep `'unsafe-inline'`** — the auto-submit is an inline script inside the provider-generated srcdoc document, so a nonce/hash-only policy (the usual CSP goal) would silently block the OTP step; we cannot inject a nonce into a document the SDK writes. All three are recorded in §7.4 next to the CSP rows, and the challenge's own structure replaced the vaguer "3DS is handled inside the element" in §3, §4.3 and the flow diagram. **Scope is unaffected** — the OTP travels browser → ACS directly and never through our origin — but the **FE-4** wording was corrected to say what actually happens (an overlay anchored to the element, not a form inside the element's box), and the accompanying invariant is now written down: our markup around the element carries **no `z-index` or stacking context** (verified in `XPayPaymentPanel` / `XPayElementMount`), so nothing we own can cover an overlay that stacks at `z-index: 2` — change that and the challenge can hide behind our own UI. **Found in the same pass:** this spec's `FE-1…FE-12` (§10.2) and the **test record's Suite H** use the *same* IDs for **two different lists** (UX-robustness vs payment-outcome), so a bare "FE-4" is ambiguous; recorded in the test record's §Known gaps with the two options (renumber this suite to `FE-A…`, or publish one merged matrix) rather than renumbered unilaterally | System |
| 2026-09-30 | **2.2f** | **The CSP is implemented (report-only, as sequenced), and the site now tells customers the truth about card data.** **(1) `lib/csp.ts` + `proxy.ts`:** the policy is a named-constant module with the two deliberate omissions the staging evidence demands — no `form-action` (the 3DS2 challenge POSTs cross-origin from a `srcdoc` frame that inherits our policy, to an issuer-chosen ACS) and `'unsafe-inline'` retained in `script-src` (Next's inline bootstrap **and** the SDK's inline 3DS auto-submit, which cannot carry a nonce we inject) — plus `script-src`/`frame-src` = `https://js.xstak.com`, `connect-src 'self'`, `frame-ancestors 'self'`, `object-src 'none'`, `base-uri 'self'`. It ships as **`Content-Security-Policy-Report-Only`** so it cannot block anything while M1–M28 runs; `CSP_ENFORCE=true` switches to the enforcing header after a full staging payment + 3DS challenge shows zero violations (**FE-12**). Eight cases in `tests/unit/xpay-csp.test.ts` pin every value *and* each "must not contain" (`form-action`, `mastercard`, `xstak-pay`, `unsafe-eval`, wildcards, `http://`), because those are the silent-breakage cases. **`Permissions-Policy` is deliberately left unset** and documented: the card iframe declares `allow="publickey-credentials-get *"` (passkeys), so a header that omits that feature would leave it at its `self` default and disable it inside the payment frame — when the header is eventually added it must include `publickey-credentials-get=(self "https://js.xstak.com")` (§7.4). Production needs no variant: the Go-Live Guide confirms the same element/SDK **origin** in live (`xstak-pay.xstak.com` / `v5/xpay.js`). **(2) Customer-facing copy:** the Terms & Conditions (§5.2 payment methods, §5.4 payment security, §7.5 refunds, §11.2/§11.4 third parties), the Privacy Policy (§2.1, §2.3, new **§2.4 "Payment Data and XPay"**, §4.4, §5.2, §6.1) and a new About-page section now state plainly that online payments are processed by **XPay by PostEX**, a PCI-DSS certified Pakistani gateway with tokenization, 3-D Secure and XShield fraud protection, that card/wallet details are entered into XPay's own secure frame and **never reach our servers**, and that we store only the payment result and its reference. The pages also warn that we never ask for card details or OTPs by phone/email/WhatsApp, and that refunds are raised against the original transaction through XPay | System |
| 2026-09-30 | **2.2g** | **The first supervised run rewrote three directives and deleted one — and the payment still went through, which is the point of shipping report-only.** The FE-12 console from a real sandbox checkout (`orderNumber cmuo3otfm00060xzp1phh82lp`, "payment confirmed — checkout complete") logged four violation classes, and **two of them contradicted the capture this policy was built from**: **(1) `connect-src`** — the SDK opens a server-sent-events channel to `https://xstak-pay-stg.xstak.com/public/v1/sse?pi_client_secret=…` **from our own document** (the violation is attributed to `xpay-stage.js`, our page's script, not the iframe), so "the element talks to XPay from inside its iframe, therefore `'self'` is enough" was **incomplete**; both API origins are now allow-listed (`xstak-pay.xstak.com`, `xstak-pay-stg.xstak.com`) because the SDK origin is shared across environments but the API host is not. **(2) `frame-src`** — the 3DS challenge frames real third-party origins, `https://mtf.gateway.mastercard.com` (Mastercard MTF/ACS) and the XPay API host (the ACS framing our return URL), so the `srcdoc`-only reading needed completing. **(3) `frame-ancestors 'self'` was removed outright.** The console reported *"Framing `https://mtf.gateway.mastercard.com/` violates … `frame-ancestors 'self'`"* **from inside the MTF frame** — the 3-D Secure documents **inherit our policy**, so the directive was fighting the challenge instead of protecting anything, and it answered a question we never needed (`frame-ancestors` governs who may frame **us**; these violations are about what **we** frame). `X-Frame-Options: DENY` is unchanged and still carries clickjacking. **(4) Nothing else fired:** no `script-src` violation (so `'unsafe-inline'` is confirmed necessary and sufficient) and no `style-src` violation; `POST …/callbackInterface/cspViolationReport` as `net::ERR_BLOCKED_BY_CLIENT` is a client/extension block, not our policy. `tests/unit/xpay-csp.test.ts` was **rewritten to pin the corrected policy** — 10 cases, including `frame-ancestors` **and** `form-action` asserted *absent* — and the hosts are named constants (`XPAY_API_ORIGINS`, `MASTERCARD_3DS_ORIGIN`, `XPAY_SDK_ORIGIN`) so the next correction is one line. Verified at runtime, not just in tests: `next build` then `curl -sSI /terms-and-conditions` returns the new directive set under `content-security-policy-report-only`, and with `CSP_ENFORCE=true` the same set under the enforcing header. **Net effect on scope: none** — the added origins are framable/reachable hosts, not card-data surfaces, and none of them receives anything from us | System |
| 2026-09-30 | **2.2h** | **A declined payment now says so: the panel reads the *attempt's* verdict, not only the order's status.** The staging run sheet had filed two rows as failures with one customer-visible symptom — **M7** (card decline) and **M10** (JazzCash failure): *"It just stucks on loading and says 'Confirming your payment…'"*. The rows said otherwise: each attempt had `failureCode` set and its `Payment` row was `FAILED`, so the verdict was already on the wire and nothing read it. **`applyStatusView` keyed the failure case on `view.paymentStatus`, which is the *order's* field** — and backend §9.1 deliberately leaves the order `PENDING` when an *attempt* fails (the customer may retry, often with a different method; restocking belongs to the abandoned sweep), so only the `Payment` row moves to `FAILED`. The result was the worst of the three dead ends: the poll spent its full ~60 s budget and parked on `pending`, whose copy tells a customer whose card was just declined *"please don't try to pay again, as that could charge you twice."* The panel now settles on **`failureCode` + `hasLiveAttempt: false`** — the §6.15 pair, both already on the §5.2/§5.2b response — into the failure view with the curated message and **Try payment again**; `hasLiveAttempt` is required rather than implied, so a genuinely live attempt always wins and an outcome that may still become `PAID` is never pre-empted (§8.3). §8.3's recovery table now separates the four `PENDING` cases it had collapsed (one of which — "`PENDING` + `canRetry`" — had described a "Try payment again" affordance the panel has never had: the payment form *is* the retry, §6.9 of `041-Progress.md`). `tests/unit/xpay-panel-resume.test.tsx` gains **TC-041-FE-104/-105** (7 cases in that file), mutation-checked: gating the branch off turns exactly those two red and leaves the other five green. Backend §9.1 is unchanged — a failed attempt still leaves the order payable — as is the client's rule that we only say "failed" when a verdict says nothing was charged. | System |

| 2026-09-30 | **2.2i** | **"Try payment again" reopens the form instead of re-submitting.** The first supervised staging run of the §6.18 fix confirmed that both dead ends are gone (M7's card decline and M10's JazzCash failure now land on the failure view) and exposed the next defect one click later: the retry submitted by itself, and what it submitted was the details already sitting in the element's iframe — the element is deliberately never unmounted (§4.2), so a card the issuer had just declined (`05/39`) was sent again unchanged, and JazzCash details the acquirer had rejected were re-sent the same way, with no opportunity to review or correct anything. `tryAgain` now performs `failed → ready` (§6.2) through a shared `showPaymentForm`, and the form states why it is back (`ready.afterFailure`); **Pay Now** is the single click that creates a PaymentIntent, so the retry is a decision rather than an automatic re-charge — and still a **new** intent for the **same** order (§2.3). The element is not re-mounted, so nothing is re-typed: that is the point of the round trip. D4's countdown is unchanged in effect and now gates the click that actually spends the budget, since the failure view's button stays disabled until `retryAfter` elapses. §6.2's transitions and ordering guarantees, §8.3's recovery table and §8.4 are updated to match. `tests/unit/xpay-panel-resume.test.tsx` gains **TC-041-FE-106/-107** (9 cases in that file), mutation-checked: restoring the old `tryAgain` body turns **exactly those two** red and leaves the other seven green | System |
| 2026-09-30 | **2.2j** | **The form the retry hands back is *payable*, and the wallet failure copy names the review.** The same supervised sitting that confirmed §6.19 reported the next thing on the screen it returned to: *"Try payment again takes back to the input fields with previous details in them… but the Pay Now button is greyed out."* `startAttempt` cleared `elementReady` on the way into `preparing` — *"the new element/attempt must report readiness again before Pay Now re-enables"* — which is true only if something re-mounts the element. Nothing does: a retry reuses the mounted element by design (§4.2, §6.19), so no report was ever coming, and **Pay Now** (`disabled={isBusy || !elementReady}`) stayed greyed out for the life of the panel. The reset is **gone**; readiness is the element's to give, and the panel's only two clears are the paths that genuinely replace it (a method switch, a fresh mount after Retry). Double-intent safety is unchanged — `payNow` only runs from `ready` and the button is disabled throughout `preparing`/`submitting`. Separately, `JAZZCASH_FAILED` now reads *"…You can try again, check your payment details, or use another method."* (§8.3b) — the middle option being the one §6.19's round trip created. §4.3, §6.2 and §8.4 record the readiness rule. `tests/unit/xpay-panel-resume.test.tsx` gains **TC-041-FE-108** (10 cases in that file), and it deliberately **starts on the form and presses Pay Now**, because §Suite K-3's first two cases reach the failure view from a *recorded* verdict and never press it — which is exactly why they were green through this defect. Mutation-checked: restoring the reset turns **exactly that case** red, on `expect(payNow).toBeEnabled()` with the button's own `bg-gray-200 text-gray-400 cursor-not-allowed` in the failure output — the reported symptom, reproduced | System |
| 2026-09-30 | **2.2k** | **The second supervised CSP run found a violation that would have broken checkout entirely — and a `next dev` artifact that is not one.** The FE-12 console (card + 3DS2, `npm run dev`) reported two groups. **(1) `connect-src`:** *"Connecting to `http://localhost:5000/api/v1/csrf-token` violates … `connect-src 'self' https://xstak-pay.xstak.com https://xstak-pay-stg.xstak.com`"*, four times, attributed to `lib/csrf.ts:50` — i.e. **our own API was missing from the allow-list**. The CSRF pair, the guest order submission and the order-status reads are plain browser `fetch`es to `NEXT_PUBLIC_API_URL`, which also **disproves F5's recorded premise** (*"the browser never calls our API directly — server actions only"*). Had the header been flipped to enforcing on the strength of the first run's corrections, `connect-src` would have blocked those calls and taken **Cash on Delivery** down with the card flow — a regression with nothing to do with XPay, discovered only because the policy was shipped report-only (§7.4 rollout). `lib/csp.ts` now **derives** the origin from `NEXT_PUBLIC_API_URL` (`API_ORIGIN`, origin only — CSP matches origins, not paths) and lists it in `connect-src`, so it follows the deployment instead of being hard-coded. **(2) `script-src`:** six violations of *"Evaluating a string as JavaScript … `'unsafe-eval'` is not an allowed source of script"* from `react-server-dom-turbopack-client.browser.development.js` — React's **development** server-components client evaluates the module payload it receives; the production bundle loads `…client.browser.production.js` and does not. `'unsafe-eval'` is now added **only** when `NODE_ENV !== 'production'` (`buildCspDirectives({ allowUnsafeEval: !IS_PRODUCTION })`), so the enforced policy never carries it, and the two shapes are asserted to differ in **nothing else**. **The rollout instruction changes with it:** the zero-violation check must be run against a **production build** (`npm run build && npm start`), because a dev console legitimately reports violations the shipped policy cannot produce. `buildCspDirectives` became a function so both shapes can be asserted side by side — the enforced shape must contain no `'unsafe-eval'` and no plaintext origin, the dev shape may, and every other token must be identical so the difference cannot grow. §7.4's `script-src` / `connect-src` rows, F4, F5 and the Phase 5 checklist are updated. `tests/unit/xpay-csp.test.ts` gains **TC-041-FE-109/-110/-111** (**13** cases), all green, `tsc --noEmit` clean; evidence and the pre-existing "10 cases" derivation are superseded in the test record's **§Suite M-3** | System |
| 2026-09-30 | **2.2l** | **The storefront no longer calls the backend from the browser — which is what the HF Space deployment actually requires.** Asked why the app talks to the API at all, the answer turned out to be: *almost nowhere*. All 17 `apiClient` callers are server actions, the guest order submission and every XPay call are server actions, and the only cross-origin browser interaction left is the Google sign-in `href` — a navigation, which CORS does not govern. The **one** exception was `lib/csrf.ts:fetchCSRFToken()`, a credentialed `GET /csrf-token` from a `'use client'` component, and it was the storefront's last browser→backend call. It cannot work where this is deployed: the Hugging Face Space free tier will not carry custom headers on a browser→backend request (documented in `app/actions/csrf.ts` since spec 039, for the receipt upload), and a credentialed cross-origin call must additionally clear the backend's CORS allow-list, which lists no Space origin — so a failure here is not cosmetic, because `CheckoutClient` refuses to start guest checkout when the pair is missing. Checkout now calls the existing `getCSRFTokenPair()` server action instead; the pair is still held in memory and handed to the order/payment actions as an argument, and `lib/csrf.ts` keeps exactly one job — `purgeLegacyCsrfSignature()`, the F3 cleanup, now called on mount for **every** visitor rather than as a module side effect, because production still runs the pre-041 bundle that writes the harvestable key. `getCSRFTokenFromCookie()` went with the fetch: no callers, and a cookie reader in a client module is the shape of bug this removes. **TC-041-FE-112** pins it — `lib/csrf.ts` must contain no `fetch(` call, must not name the API base variable, and must not export the cookie reader — and it earns its keep: it caught this file's own doc comment, which had quoted the old `fetch(…/csrf-token, { credentials: 'include' })` line and named the env var, and a drift guard a comment can defeat is not one. Also deleted `app/(protected)/checkout/utils/clientOrderSubmission.ts` (`submitGuestOrder`), confirmed dead first: no caller anywhere, no dynamic `import()`, and it predates 041 — orphaned when the guest order moved to the `placeOrder` server action, and a live trap for the next person who reached for a client-side submit. That left the CSP test's drift-guard list naming two files that no longer call anything, so the list is now the two that do. §7.3's code sample and table, the F3 and F5 audit rows and §7.4's `connect-src` row are updated; **the backend needed no change** | System |
| 2026-09-30 | **2.2m** | **A correction, not a change: the `frame-ancestors` violation was never ours.** The third FE-12 console still reported *"Framing `https://mtf.gateway.mastercard.com/` violates … `frame-ancestors 'self'`"*. I had recorded that line (2.2g / 2.2k) as proof that **the 3-D Secure documents inherit our policy**, and wrote that reasoning into `lib/csp.ts` observation 4, §7.4, the test record's §Suite M-2 row 3, TC-041-FE-97 and a test name. **It was wrong**, and the disproof is cheap and conclusive: the violation **kept appearing after we removed `frame-ancestors` from our own policy** — a policy that does not contain the directive cannot report it — and two header checks confirm it. Ours, via `curl` on the running app, carries **no `frame-ancestors` at all**; and `https://js.xstak.com/v5/core-stage/index.html`, the element document, serves **no CSP whatsoever** (plain S3/CloudFront, `Accept-Ranges`/`ETag`/`X-Cache` and nothing policy-related). The policy being violated is therefore **Mastercard's own report-only `frame-ancestors 'self'`** on the ACS document: a response we neither serve nor control, so it cannot be relaxed from here, and it is harmless — that run completed the challenge and confirmed the order (`cmuoklex70001ngzp1miy4415`). The sibling `…/callbackInterface/cspViolationReport` `ERR_BLOCKED_BY_CLIENT` is an ad blocker refusing *their* reporting endpoint, likewise not us. **The directive stays out of our policy**, but on the correct and much simpler ground that `frame-ancestors` governs *who may frame us* while these violations concern *what we frame*; clickjacking remains covered by `X-Frame-Options: DENY`. All five places carrying the bad reasoning are corrected, and the assertion (TC-041-FE-97) is kept — the conclusion was right, the reason was not, and a right answer for a wrong reason is one edit away from being undone. **Practical upshot for FE-12:** this line is third-party noise to ignore, so a production-build run is clean for *our* policy when no other directive appears | System |

| 2026-09-30 | **2.2n** | **FE-12 passes: the policy is enforced, and the challenge is what proves it.** `CSP_ENFORCE=true` is now **live** — verified on the wire against `npm run build && npm start`, not read from source: `Content-Security-Policy` **present**, `Content-Security-Policy-Report-Only` **absent**, `frame-ancestors` **False**, `unsafe-eval` **False**, `X-Frame-Options: DENY`, `Permissions-Policy` absent, and `/` `/checkout` `/about` `/track-order` all 200. The sandbox **Challenge** card `5123450000000008` was run **twice** (M2 and M4) and **both paid**, with **zero violations attributable to our directives** — the only console lines were Mastercard's own ACS `frame-ancestors 'self'` (2.2m) and the ad-blocked `…/cspViolationReport`. Two things are worth recording because both had been misread. First, **a report-only console line on this page does not mean our policy is report-only**: a document keeps the policy it was served with, so a page loaded before the restart keeps reporting the old header, and a *third-party iframe* carries a report-only policy of its own. Ours and Mastercard's are independent — a violation of ours would quote `script-src`/`connect-src`/`frame-src` and read as a hard **"Refused to…"** with no report-only sentence. Second, **the ACS frame is the challenge succeeding, not failing**: Pay → `confirmPayment` → SDK injects an overlay into our own `#xpay-element` → that frames `mtf.gateway.mastercard.com` → the approve/reject modal appears. So had 2.2m's discarded reasoning been acted on and "fixed" the noise by adding `frame-ancestors`, **every 3-D Secure payment would have failed** — which is exactly why `frame-src` permits the ACS and `form-action` stays unpinned. The `unsafe-eval` line from the report-only runs **did not reappear** in either enforcing run, so it was a one-off of those runs and §6.21's hardening stands. **Two real defects surfaced on the way to the gate, both fixed:** (1) `OrderSuccess.tsx` linked to **`/contact`, which does not exist** — every order-confirmation page 404'd (Next's RSC prefetch logged `GET /contact?_rsc=… 404`); it now uses the same WhatsApp link as the footer. (2) **`UntrustedHost` on `npm start`** — root-caused in the installed `@auth/core` (`lib/utils/env.js`): `config.trustHost ??= !!(AUTH_URL ?? AUTH_TRUST_HOST ?? VERCEL ?? CF_PAGES ?? NODE_ENV !== "production")`, and all five were false because `.env.local` set the **v4** name `NEXTAUTH_URL`, which v5 never reads; `next dev` survived on the `NODE_ENV` term and Vercel on the `VERCEL` term, the classic "works on dev, dies on start" signature. Fixed with `trustHost: true` in `auth.config.ts` (in code, so it cannot be forgotten per environment — and because that `??` chain short-circuits on an **empty** `AUTH_URL=`, which would silently restore the error), with `.env.example` corrected to the v5 `AUTH_*` names. A third, quieter one: **`.gitignore`'s `.env*` also matched `.env.example`**, leaving the only file documenting the required production variables untracked and uncommitted; `!.env.example` added. ⚠️ **Left deliberately undone:** `xstak-pay-stg.xstak.com` is still in the enforced policy — required for the sandbox runs above — and **must be trimmed to `https://xstak-pay.xstak.com` alone at real go-live**; deferred so this validated build stays reproducible. `xpay-csp` 13/13 + `audit-fixes-f1-f3` 7/7 + `checkout-xpay-path` 6/6 = **26/26** and `tsc` clean, though **not re-run after** the `OrderSuccess.tsx` / `auth.config.ts` / `.gitignore` edits, none of which a 041 suite covers. |

---

## Approval

- [ ] Product Owner
- [ ] Tech Lead
- [ ] Security Review
- [ ] UX/Design Review
- [ ] QA Lead
- [ ] XPay origin/SDK confirmations received (FE-Q1, FE-Q2)
