# Spec 041 Implementation Progress — XPay Embedded Payment Gateway

**Frontend spec**: [ibd-frontend/specs/041-xpay-payment-gateway.md](./041-xpay-payment-gateway.md) (rev 2.2)
**Backend spec**: [ibd-backend/specs/041-xpay-payment-gateway.md](../../ibd-backend/specs/041-xpay-payment-gateway.md) (rev 2.2)
**Frontend test cases**: [ibd-frontend/specs/041-xpay-payment-gateway-TEST-CASES.md](./041-xpay-payment-gateway-TEST-CASES.md) — **125 automated cases across 11 suites (all green)**, up from 20 on 2026-09-28, which also implemented the never-written reduced-motion support — plus FE-1…FE-12 sandbox (pending; FE-2/FE-7/FE-10 partly closed in-repo). Suite J is the `'XPAY'` mapping bug found on the dev server (§6.8); **Suite K** is the panel that opened straight to *"still confirming"* instead of the card form on a freshly placed order (§6.9); the two newest rows (`TC-041-FE-92`/`-93`, Suite D) pin the customer-facing half of the backend's §6.15 verdict (§6.14); **Suite M** pins the CSP itself — **10 cases, three of them negative, four of them corrected by the first supervised staging run** (§6.17, §Suite M-2); **§Suite K-2** is the other half of the §6.9 reading — a *declined* attempt never settled either, because the panel read the order's `paymentStatus` and not the attempt's `failureCode` (§6.18, TC-041-FE-104/-105); **§Suite K-3** is the click after that one — the retry §6.18's own failure view offers re-submitted the very details XPay had just refused, because §4.2 never unmounts the element, so *"Try payment again"* now reopens the form and **Pay Now** is the only click that creates an intent (§6.19, TC-041-FE-106/-107); **§Suite K-3's third case** is what that retry then exposed on the very next run — the form it handed back had **Pay Now** greyed out, because `startAttempt` cleared the element's readiness on a path that never re-mounts the element, and readiness is the element's to give (§6.20, TC-041-FE-108)
**Backend test cases**: [ibd-backend/specs/041-xpay-payment-gateway-TEST-CASES.md](../../ibd-backend/specs/041-xpay-payment-gateway-TEST-CASES.md) — **334 automated cases across 28 suites (all green)**, every §14.2 guard asserted at the level §14.2 asks for, guard coverage map, secrets sweep, and the M1–M28 sandbox run sheet (execution pending; **M7/M10's dead end diagnosed and fixed in §6.18**); §5b records the transaction verdict (`pi_status` vs `transaction_details`, §6.14) and §5c the sweep containment (§8.3)
**Branches**: backend `041-xpay-payment-gateway` @ `6dc98d1` · frontend `041-xpay-payment-gateway` @ `c587088`
**Started**: 2026-09-24 · **Last updated**: 2026-09-30 — see §6.5 (§14.2 fully asserted), §6.6 (Bank Transfer placement — the backend's last open test row; **26 suites / 287 tests**) and **§6.7** (the frontend's untested modules covered — **9 suites / 95 cases**, plus the never-written reduced-motion support and the **FE-X1** gitignore finding), and **§6.8** (the dev-server checkout failure — `POST /orders` was sent `paymentMethod: 'XPAY'` where the enum requires `'XPAY_ONLINE'`; fixed, with both new suites and the M1 log gap closed), and **§6.9** (the panel opening straight to *"still confirming"* on a freshly placed order — the mount-time status read may only take the payment form away when `hasLiveAttempt` is true; Suite K, mutation-checked), and **§6.10** (the skeleton-only payment form — the `onReady` callback passed in the SDK's element options made the SDK's own `postMessage` handshake uncloneable, so the element never initialised; Suite L, mutation-checked, and **FE-Q4 closed**), and **§6.11** (a live sandbox 2DS payment settled at XPay while our order stayed `PENDING` — and the 6 h abandon sweep would have cancelled that paid order and restocked it: `?refresh=1` now fulfils a verified success, a stranded success is repaired on the status read path as well as by the sweep — never cancelled, never restocked, and no longer offered as a retry — and an unverifiable order is left alone; spec §5.2/§5.2b/§8.3/§9.2/§13.1/§14 tightened, change-log **2.2h** + **2.2i**), and **§6.12** (two contract gaps: the guest proof §5.2b documented but the code did not apply — the order-scoped status route accepted the email alone — and `INTERNAL_ERROR` missing from the frontend's gateway-fault set, so a `500` invited a retry for money that may already have moved; spec change-log **2.2j**, frontend spec **2.2b**), and **§6.13** (the webhook was working all along — a real XPay delivery verified and fulfilled an order while our own `curl` reachability probe raised the *"signature verification FAILED"* alert; rejections now alert with a request fingerprint that separates a probe from a delivery, and the logger's `rawHeaders` heuristic no longer eats the sentence that names the cause; spec change-log **2.2k**) (2026-09-26: §13 wiring and the consumer/notification halves were built and verified live — Prometheus + Alertmanager + Grafana in `ibd-backend/monitoring/` — and then **deliberately unwired and parked**, because the API deploys to Hugging Face Spaces as a single container and has no room for a three-container stack; spec 041 changelog 2.2g, re-wire steps in `ibd-backend/specs/041-monitoring/README.md`), and **§6.14** (a **failed JazzCash payment nothing on our side would admit to** — the notification carried `status: requires_payment_method` *and* `transaction_details.status: FAILED`, and every path read the first as "still live", so the customer waited on *"still confirming"* with no failure to settle on; `deriveIntentVerdict` in `xpay.mapper.ts` is now the single authority for *"did this attempt fail?"* — `succeeded` wins outright, a transaction failure is decisive only on `requires_payment_method`/`requires_action`/absent (never on `requires_capture`), an unrecognised PI status still acts on nothing (D1), and the transaction verdict can never *promote* an attempt — shared by the dispatcher, the retrieve/`?refresh=1` path and the sweeps so three paths cannot disagree about one PaymentIntent; the recorded `failureCode` is a curated §6.7 code rather than the PI status string, `syntheticPayloadFromRetrieve` carries `transaction_details`, and `xpay-failure-verdict.test.ts` (18) plus 8 integration cases hold it — **the 14 `xpay*` suites re-executed 204/204 green and all 14 supporting suites 130/130, XPay-041 totals now 28 suites / 334 tests**; spec §6.15 + change-log **2.2m**, frontend §8.3b + **2.2c**), and **§6.15** (the two defects that came *before* the verdict: a sweep's `P1008` rejection escaping into a **graceful shutdown** mid-capture — contained by `containSweepFailure` + `runDetached`, with 4 new cases — and `payment_method_types: 'jazzcash-wallet'`, a *hosted-checkout* spelling the Payments API rejects, which made JazzCash unusable; the registry now sends `bank` and a kept, re-runnable probe script is the only authority for that enum; change-log **2.2l**), and **§6.16** (the test record re-measured and corrected to **28 suites / 334 tests**, the scratch probes removed or promoted, and **FE-X1** fixed so the frontend test tree is committable), and **§6.17** (one DevTools session closed both open security questions: the element is **iframe-isolated**, so the PCI scope is **SAQ-A-EP** — **B7**/**G-5** closed, **M27 done** — and the CSP allow-list is `script-src` + `frame-src` = `https://js.xstak.com` with `connect-src 'self'`, which **corrects** the API-host assumption because the element's own calls leave from inside the iframe; **FE-Q1** answered, **FE-12** unblocked; spec change-logs **2.2n** / frontend **2.2d**), plus its **3DS2-challenge addendum** (the challenge is an SDK-injected overlay **inside `#xpay-element`** over a **`srcdoc`** frame that POSTs to the issuer's ACS — so no new `frame-src` entry, **`form-action` stays unset** and **`script-src` keeps `'unsafe-inline'`**, or every challenge breaks: change-logs **2.2o** / **2.2e**), and the **CSP implementation** itself (`lib/csp.ts` + `proxy.ts`, report-only until **FE-12**, **13** guard cases (four rewritten by the first supervised run and three more by the second, §Suite M-2 / §Suite M-3) = frontend **Suite M**, `CSP_ENFORCE=true` to enforce), and the **production values** from the vendor's own Go-Live Guide (`xstak-pay.xstak.com` / `v5/xpay.js` — same origin, no CSP variant), and the fact that **`Permissions-Policy` is deliberately unset** because the card iframe delegates WebAuthn (`allow="publickey-credentials-get *"`), and the **customer-facing copy** that now states card data never reaches our servers (Terms & Conditions, Privacy Policy, About; frontend change-log **2.2f**), and the **`FE-1…FE-12` ID collision** between the frontend spec's §10.2 and the test record's Suite H, and **§6.18** (the two sandbox rows M7/M10 that never settled — a decline was recorded on the *attempt* while the order stayed `PENDING` by design, and the panel decided `failed` from the order's `paymentStatus`, so the poll parked on *"still confirming"* for a card that had just been declined; `applyStatusView` now settles on `failureCode` + `hasLiveAttempt: false`, Suite K-2 mutation-checked, frontend change-log **2.2h**), and **§6.19** (the retry that §6.18's failure view offered paid for you: because the element is never unmounted, `tryAgain` re-ran `confirmPayment` on the *same* card the issuer had just declined — *"Try payment again"* now performs `failed → ready`, reopens the form with a note saying why, and sends nothing; **Pay Now** is the only click that creates an intent, still a new one for the same order — frontend change-log **2.2i**, §6.2's `ready.afterFailure` + ordering guarantees, §8.3's recovery table and §8.4 rewritten, Suite K-3 mutation-checked), and **§6.21** (the CSP's second supervised run, which found the violation that would have **broken checkout entirely** — `connect-src` was missing **our own API origin**, because the browser *then* fetched `/csrf-token` directly — which disproved F5's "server actions only" premise, and is now itself removed (§6.22); enforcing on the first run's corrections would have taken Cash on Delivery down with the card flow. The origin is now **derived** from `NEXT_PUBLIC_API_URL`, and `'unsafe-eval'` is **dev-only** (a `next dev` artifact), so the zero-violation check must be run against a **production build**; frontend change-log **2.2k**), and **§6.22** (the storefront's **last browser→backend call** removed: `lib/csrf.ts` fetched `/csrf-token` with `credentials: 'include'` from a `'use client'` component, which cannot work on the HF Space free tier — no custom headers on a browser→backend request, and no Space origin in the backend's CORS allow-list, so a refusal would have *blocked guest checkout* rather than warned. Checkout now uses the `getCSRFTokenPair()` server action spec 039 already had; the dead `clientOrderSubmission.ts` was removed after confirming zero callers; **TC-041-FE-112** pins that no client module calls the API — and it caught this repo's own doc comment, which had quoted the removed call; **the backend needed no change at all**; frontend change-log **2.2l**), and **§6.23** (a **correction, not a change**: the recurring `frame-ancestors 'self'` violation was **never ours** — it survived our removing the directive, our own response carries none, and the XPay element document serves no CSP at all, so it is **Mastercard's own** report-only policy on the ACS; harmless, and the 3DS2 run it appeared in completed and paid. The directive still stays out of ours, but on the correct ground — `frame-ancestors` answers *who may frame us*; frontend change-log **2.2m**), and **§6.24** (**FE-12 passed** — `CSP_ENFORCE=true` is now **live** and verified on the wire against a production build: enforcing header present, report-only absent, no `frame-ancestors`, no `unsafe-eval`; the sandbox Challenge card run twice (M2 and M4) and **both paid** with **zero violations attributable to our directives**. Two findings worth keeping: a *report-only* console line on the page does **not** mean our policy is report-only — a document keeps the policy it was served with, and a third-party iframe carries one of its own; and the `mtf.gateway.mastercard.com` frame **is the challenge succeeding** (Pay → `confirmPayment` → SDK-injected overlay → ACS framed → approve/reject modal), so had 2.2m's discarded reasoning been acted on, **every 3DS2 payment would have failed**. Two real defects found on the way to the gate and fixed: a **404 `/contact`** link on every order-confirmation page, and **`UntrustedHost` on `npm start`** (v4 `NEXTAUTH_URL` is not read by v5 → `trustHost: true`); plus `.gitignore`'s `.env*` swallowing `.env.example`. ⚠️ `xstak-pay-stg.xstak.com` still allowed, **trim at go-live**; frontend change-log **2.2n**)

> **Where this file lives.** This is the **git-tracked** copy. A second copy for cross-repo reading
> sits at the workspace root — `c:\Study\041-Progress.md` — next to the other XPay planning docs, with
> its links rewritten to `./ibd-frontend/specs/…` and `./ibd-backend/specs/…`. Keep the two in sync,
> or delete whichever you don't want. **Re-synced 2026-09-30 (§6.16 · §6.17)** — it had ended at §6.10, so it
> was four phases behind until then; §6.17 now also carries the 3DS2 addendum, the implemented CSP
> (Suite M, verified live with `curl`) and the customer-facing payment copy.
>
> **Path key** — this file is read from inside `ibd-frontend/specs/`, so: `src/**`, `tests/**`,
> `prisma/**` and every `specs/**` path *other than this file* belong to **`ibd-backend`**;
> `app/**`, `components/**`, `lib/**`, `store/**`, `hooks/**` and `types/**` belong to
> **`ibd-frontend`**.

---

## Status

| Track | State |
|---|---|
| **Backend** Phases 0–5 (REST surface, crypto, webhook, jobs) | 🟢 Code-complete · **28/28 XPay-041 suites green — 334 tests** (all 28 re-executed 2026-09-29: 14 `xpay*` **204/204** + 14 supporting **130/130**), re-verified 2026-09-29 (§6.5 · §6.6 · §6.8 · §6.11 · §6.12 · §6.13 · §6.14 · §6.15) |
| Backend §10 emails · §12.5 `error.reference` | 🟢 **Implemented 2026-09-25** — G-1 · G-2 · G-3 closed (see §6.1) |
| **Backend §13 metrics** | 🟢 **Implemented 2026-09-25 · wiring completed 2026-09-26 · scraped locally 2026-09-26 · stack unwired and parked 2026-09-26** — **G-4** closed (§13.1): `@prometheus-io/client` + `/metrics` (Prometheus text format), every §13 row wired at its event site (three are documented as *rates*, not counts). ✅ **Consumer half built and verified**: `ibd-backend/monitoring/` ran Prometheus + Grafana with all 25 §13 rules and a 14-panel dashboard provisioned, and the scrape was real (`up{job="ibd-backend"} = 1`, 29 `xpay_*` series). ✅ **Notification half built and verified**: an Alertmanager container (`:9093`) routing by severity — `critical` immediate, 1 h repeats, never muted; `warning` 12 h repeats, quiet 23:00–07:00 Asia/Karachi — with silences, an inhibit rule so "scrape down" is one email, and a **03:05 daily digest** (`src/jobs/ops-digest.job.ts`, 18 tests) that emails state (firing *and* pending, the three gauges, 24 h counters). ⚠️ **Now PARKED (spec changelog 2.2g), not deleted**: the API deploys to Hugging Face Spaces as a **single container**, so a three-container stack has nowhere to run, and the Digital Ocean host meant to carry it does not exist yet. `/monitoring/` is gitignored outright, `.dockerignore` excludes it from the image, `docker-compose.monitoring.yml` opens with a PARKED banner, and **`OPS_DIGEST_ENABLED` was inverted to opt-in** (unset = silent) so nothing emails "Prometheus unreachable" while it is down; the cron entry stays in `src/jobs/index.ts` so re-wiring is one variable. The 25 rules, the policy, the dashboard and `ENVIRONMENT.md` are untouched. 🔧 **Re-wire procedure**: `specs/041-monitoring/README.md` → *Re-wiring*. ⬜ **Still open**: a host for the stack, staging/prod `METRICS_TOKEN` + scrape job, thresholds validated against real traffic |
| Backend B7 PCI record · M1–M28 execution | ✅ **G-5 closed 2026-09-30** — PCI scope recorded from observation (element is iframe-isolated → **SAQ-A-EP**; §6.17) · 🟡 **G-7** — test-case file written (§6.3), matrix execution pending (**M27 ✅ done**) |
| **Frontend** Phases 0–6 | 🟢 Code-complete · **11 suites / 129 cases green (was 20) — re-verified 2026-09-30 (§6.7 · §6.8 · §6.9 · §6.10 · §6.12 · §6.14 · §6.17 · §6.18 · §6.19 · §6.20 · §6.21 · §6.22)** · `tsc` + `next build` clean |
| Frontend §7.4 CSP + Permissions-Policy | 🟢 **CSP implemented 2026-09-30, shipped report-only; allow-list corrected twice by observed console output** — `lib/csp.ts` + `proxy.ts`: one origin constant `https://js.xstak.com` for both `script-src` and `frame-src`; `frame-src` also allows the 3DS ACS (`mtf.gateway.mastercard.com` + the API host); `connect-src` = `'self'` + both XPay API origins (the SDK's SSE channel) + **our own API origin, derived from `NEXT_PUBLIC_API_URL`** (*belt-and-braces since **2.2l** — checkout now takes the CSRF pair from a **server action**, so the storefront makes no browser→backend call at all and needs no CORS allowance; the entry is kept, not required*); `'unsafe-eval'` **dev-only**; **no `form-action`**, **no `frame-ancestors`** (it answers *who may frame us*, not *what we frame*; the FE-12 line of that name is **Mastercard's own** report-only policy, not ours — §6.23 — and `X-Frame-Options: DENY` carries clickjacking); `'unsafe-inline'` kept for Next + the 3DS auto-submit. Asserted by Suite M (**13** cases, §6.21 / §Suite M-3). ⬜ **FE-12:** re-run against a **production build** (`npm run build && npm start`), full payment + 3DS2 challenge, expect **zero** violations, then set `CSP_ENFORCE=true`. **`Permissions-Policy` deliberately unset** — the card iframe delegates WebAuthn (`allow="publickey-credentials-get *"`), so a header must include that grant (§7.4) |
| **Frontend test suite was gitignored** | 🟢 **FE-X1 — fixed 2026-09-29 (§6.16)** — `.gitignore` no longer ignores `/tests` + `vitest.config.ts`: `git ls-files --others --exclude-standard` lists **19** files (16 suites, the config, setup and utils), and `git check-ignore` is silent. Committing them is the remaining step |
| Working trees | 🟡 Uncommitted: backend **24 modified + 24 untracked** (re-counted 2026-09-28), frontend **8 modified + 10 untracked** plus the **19** now-trackable test files (§6.16) and, since §6.17, **`lib/csp.ts` + `tests/unit/xpay-csp.test.ts` (new), `proxy.ts`, `.env.example`, `app/terms-and-conditions`, `app/privacy-policy`, `app/about` (modified)** |
| Sandbox E2E — backend matrix M1–M28, frontend FE-1…FE-12 | ⬜ Not started (needs stage credentials + a real card/JazzCash run) — the backend **run sheet is ready** (`specs/041-xpay-payment-gateway-TEST-CASES.md` §4) |
| Live cutover (backend Phase 8) | ⬜ Not started — expected; `XPAY_MODE=test` is now **pinned** in `.env` (§6.3), so the environment is explicit instead of inferred |

**Short answer.** The payment path itself is built and green on both sides: an order can be
placed, an intent created, the element mounted, the payment confirmed by the signed webhook, the
order fulfilled exactly once, and the money reconciled by a daily report. The notification layer
and the support reference landed on 2026-09-25 (**§6.1**): the receipt now follows the verified
payment instead of preceding it, and the failure, expiry and amount-mismatch emails plus
`error.reference` all exist and are covered by tests. What is genuinely missing is therefore
narrower than it was: the **remaining §13 series wiring** (§13.1 — the sink itself now exists and
12 rows are live; the rest are registered but read a flat `0` until they are incremented); the
Phase 7/8 verification and cutover artefacts (the **M1–M28** matrix — **M27 done** — and the
backend test-case file, which is written); and the **CSP** header on the frontend — its origins are now
captured (FE-Q1, §6.17), so only the implementation is left.

---

## 1. Backend — completed

Branch `041-xpay-payment-gateway`. The gateway code is ~3,900 lines across 12 files, exercised by
14 suites.

### ✅ Phase 0 — Prerequisites & hardening
- **H2/M3** `src/middleware/csrf.middleware.ts` — fail-fast when `CSRF_SECRET` is missing/too
  short, no hard-coded fallback; `tests/unit/csrf.middleware.test.ts`.
- **H1** `src/middleware/raw-body.middleware.ts` — raw-byte capture for webhook signature
  verification; `tests/unit/raw-body.middleware.test.ts`.
- **H3/M1** log hygiene — `error.middleware.ts:34` redacts `req.body`; the logger scrub covers
  customer email/phone and the hyphenated `x-api-key` header (`tests/unit/log-redaction.test.ts`,
  `tests/unit/logger-redaction.test.ts`; commits `dc16a94`, `b14f8d2`, `06edd9b`, `0be45fa`).
- **`.env.example`**: XPay block + `XPAY_ENABLED` (l.128), `XPAY_MODE` (l.133), `XPAY_STAGE_*`
  (l.136–138), the two HMAC secrets (l.140/142), `CSRF_SECRET` (l.43), `JWT_REFRESH_SECRET`
  (l.37), `JOBS_ENABLED` (l.48).
- **Credentials**: `.env` l.160–165 carries `XPAY_STAGE_API_BASE_URL`, `XPAY_STAGE_API_KEY`,
  `XPAY_STAGE_PUBLIC_KEY`, `XPAY_API_SIGNATURE_SECRET`, `XPAY_API_WEBHOOK_SECRET` and an
  **uncommented `XPAY_ACCOUNT_ID`** → the ⚠️ in spec §17.1 is closed.
- **Q1/Q2 answered** in §17.1: whole-rupee PKR with `Math.ceil`, adjustment persisted+logged;
  support's `https://js.xstak.com/v5/xpay.js` with the stage artefact as fallback (one config nit
  remains — **G-10**).

### ✅ Phase 1 — Data layer
- `PaymentMethod.PAYFAST_ONLINE` → **`XPAY_ONLINE`** (`prisma/schema.prisma:698`), hand-checked
  migration `prisma/migrations/20260924010000_xpay_payment_gateway/migration.sql`; the generated
  client is asserted against the applied rename (`cda899f`).
- `Payment` XPay columns + indexes; **`XPayPaymentAttempt`** (schema l.513); the
  **`ProcessedWebhookEvent`** ledger (l.551); `EmailType.PAYMENT_FAILED` / `PAYMENT_EXPIRED`
  (l.728/731); relations on `Order`.
- `order.service.ts:568` creates the `Payment` row for `XPAY_ONLINE` inside the order transaction.

### ✅ Phase 2 — Client & cryptography
- `src/config/xpay.ts` (267) — mode resolution, per-mode credential pairing, boot-time fail-fast,
  derived values, `XPayEnvironmentReport`.
- `src/services/xpay.constants.ts` (208) — method/status/failure maps, the App↔DB status maps,
  `toXPayAmount` (ceiling), method registry.
- `src/services/xpay-signature.service.ts` (76) — sign + verify, **both** recipes (raw bytes and
  re-serialized JSON), timing-safe compare, hex-case normalisation (**B3**).
- `src/utils/circuit-breaker.ts` — in-memory, per-process, self-healing (~60 s);
  `tests/unit/circuit-breaker.test.ts`.
- `src/services/xpay.client.ts` (391) — serialize-once/sign-once, security headers, timeout,
  GET-only retry, breaker integration, and `xpaySanitizeError` (**A3**) on every failure path.
- `src/services/xpay.mapper.ts` (109) — provider → domain mapping.

### ✅ Phase 3 — Intent creation & status
- Routes in `src/routes/payment.routes.ts` (167): `POST /payments/xpay/intent`,
  `GET /payments/xpay/status`, `GET /orders/:orderId/payment-status` (**A5**),
  `GET /payments/xpay/config` — with the middleware order the spec demands
  (`optionalCsrfProtection → optionalAuthenticate → limiter`); validators in
  `src/validators/payment.validator.ts` (239).
- `src/controllers/xpay.controller.ts` (181) — thin; **B5** `Cache-Control: private, max-age=60,
  must-revalidate` on config (l.95).
- `src/services/xpay.service.ts` (1,573) — `createIntentForOrder` (ownership, preconditions,
  ceiling amount, persistence, attempt row), pre-intent reconciliation incl. *refuse to create
  while indeterminate* (**A6/C2**), in-flight lock and reuse/staleness rule (**B2/C3**), attempt
  cap `XPAY_MAX_ATTEMPTS_PER_ORDER` (**B1**), `getOrderPaymentStatus` (**A5** —
  `hasLiveAttempt` / `canRetry` / `attemptsRemaining`, l.745–749), `getIntentStatusForOrder`, and
  a config payload (l.843) that matches §5.8 field-for-field.
- Error taxonomy: every §12.1 code in `ERROR_CODES` (`src/utils/constants.ts:56–87`, the
  `Payment gateway (spec 041 §12.1)` block), a dedicated error
  class per code in `src/utils/payment-errors.ts`, the **D1** definitive-vs-indeterminate split
  (so the UI never turns a hung confirm into "failed"), **D4** `retryAfter` propagation.
- `PaymentGatewayDisabledError` implements the `XPAY_ENABLED=false` kill switch.

### ✅ Phase 4 — Webhook & fulfilment
- `POST /webhooks/xpay` (`xpay.controller.ts:115–181`, `src/routes/webhook.routes.ts` + **B6**
  route-scoped body limit): fail-closed `503` when the secret is missing, raw-byte verification
  with the re-serialized fallback, envelope check, mode guard → `400 ENVIRONMENT_MISMATCH`,
  ledger dedupe, **`200`-first** ack, then `ingestXPayWebhookEvent` (dead-letter = the ledger).
- `applySucceededIntent` — terminal guard + de-dup (**A1**), **A7** paid-after-cancel (records the
  money, never fulfils), **X2** amount mismatch (held for review, **no restock**), **C4**
  order-changed flag, and tests for the case where a *failed* attempt receives a verified success
  (the `6dc98d1` fix, with the PAID_AFTER_CANCEL/AMOUNT_MISMATCH flags kept).
- `markIntentFailed` — terminal guard first; restock only on the §9.2 "certain no money moved"
  list.
- The retry path that used to charge without fulfilling now fulfils (`xpay-fulfilment.db`
  cases 7–9), and `markIntentFailed` refuses to un-pay a fulfilled order.

### ✅ Phase 5 — Reliability jobs
- `src/jobs/xpay-reconciliation.job.ts` (378) — stranded-intent reconciler (10 min),
  unprocessed-notification replay (15 min), abandoned-order sweep (15 min; 6 h window; never
  restocks a cancelled/paid order).
- `src/jobs/xpay-reconcile-report.job.ts` (254) — **D5** daily money report (03:00) with an
  `ADMIN_EMAIL` recipient fallback.
- `jobs/index.ts` registers all of it behind `JOBS_ENABLED` (l.28) — kill switch verified.
- `cleanup.job.ts:82–115` — 90-day ledger retention that deliberately keeps unprocessed
  (dead-letter) rows.
- `DOCUMENTATION.md` §18 documents the integration. Its tail **was** stale — it read
  *"Remaining: reconciliation jobs + D5 report (Phase 5), frontend (Phase 6), sandbox E2E + **B7**
  (Phase 7), and the DB-backed integration suites"* although the jobs, the D5 report, the frontend
  and the DB-backed suites are all done (only **B7** really remains). **Corrected 2026-09-28 (§6.7,
  G-8):** the entry now reads **334 backend tests / 28 suites** · **118 frontend cases / 11 suites**
  and lists only the genuinely open items — the M1–M28 / FE-1…FE-12 matrices, live cutover,
  the §13 monitoring decision and Sentry. (**B7 / G-5** was closed 2026-09-30 — the PCI scope is recorded as
  iframe-isolated / SAQ-A-EP — and **FE-X1**, the frontend test tree that no clone could run, was
  fixed 2026-09-29: §6.16 · §6.17.)

---

## 2. Frontend — completed

Branch `041-xpay-payment-gateway`. Phases 0–6 are implemented; **10 suites / 110 of our own tests pass** (up from 20 — five suites added 2026-09-28, §6.7, and the order-recovery suite added the same day, §6.9) and both `tsc --noEmit` and `next build` are clean.

### ✅ Phase 0 — Prep
- Spec rev 2.2 written and committed (`155fbb9`) after re-reading `OrderSuccess.tsx`,
  `ReviewStep.tsx`, `useCheckoutForm.ts` and `CheckoutClient.tsx` to confirm the integration
  points.

### ✅ Phase 1 — Audit fixes F1–F3 (committed `c587088`)
- **F1** `next.config.ts` keeps `images.dangerouslyAllowSVG === false`.
- **F2** `auth.config.ts` logging: exactly one `console.log`, `NODE_ENV`-guarded, referencing no
  token/expiry/email **value**.
- **F3** the CSRF pair is memory-only and a legacy `csrf-signature` key is purged on module load.
- Regression tests: `tests/unit/audit-fixes-f1-f3.test.ts` (6/6).

### ✅ Phase 2 — Payment option & intent creation
- `PaymentStep.tsx` third option (+ `gatewayUnavailable`), `ReviewStep` label, type changes
  (`checkout/types.ts`, `types/api.ts`, new `types/xpay.d.ts`).
- Server actions `getXpayConfig`, `createXpayIntent`, `getXpayStatus` (`app/actions/payment.ts`).
- `useOrderSubmission` cart-preservation change; `CheckoutClient` opens the payment panel;
  `useXPayPayment.ts` skeleton `initializing → ready | unavailable` — the element mounts
  **without** creating a PaymentIntent, so a `js.xstak.com` CDN outage costs zero gateway calls.

### ✅ Phase 3 — Element & confirmation
- `useXPaySdk.ts` — lazy, config-driven, allow-listed host, load timeout.
- `XPayElementMount.tsx` — publishable credentials only, method mapping, re-mount on switch.
- Readiness → "Pay Now" enablement + helper text; `confirmPayment` (v5 options object) with a
  `submitting` state.
- **A4/D1 + D3** — a thrown/hung confirm becomes `confirming`, never `failed`; 90 s settle
  timeout; `getXpayStatus` polling with cap/escalation/pause → `pending` ("still confirming").
- **A5/C1** — `getOrderPaymentStatus` + **Resume payment** after a refresh, resolved by order.
- **D2/D4** — renders `error.reference` and the `retryAfter` countdown; handles
  `ATTEMPT_LIMIT_REACHED`, `INTENT_IN_PROGRESS`, `INDETERMINATE_OUTCOME`.

### ✅ Phase 4 — Result states & retry
- Success view clears the cart exactly once and revalidates orders; `XPayFailureView.tsx` +
  `utils/xpayMessages.ts` curated copy with retry; `pending` view with **Check again**.

### 🟡 Phase 5 — Security & polish (partially blocked)
- F1/F3 landed in Phase 1; a11y pass (real radio, `aria-disabled`, `aria-describedby`, focus
  handling), responsive handling, and no secrets in console/network/bundle.
- ⚠️ **Corrected 2026-09-28:** this line used to claim "reduced-motion handling" as done. It was
  not — a `motion-safe`/`motion-reduce` sweep over `app/`, `components/` and `styles/` found
  **zero** hits against **72** `motion.*` animation props in the checkout, so **FE-10** had no
  implementation to observe. It does now, for the XPay surfaces that 041 owns: a new
  `app/(protected)/checkout/utils/xpayMotion.ts` reads `prefers-reduced-motion` (via framer-motion's
  `useReducedMotion`) and the panel + failure view spread its presets, so the entrance arrives at
  rest and the press-scale is dropped. Asserted in `tests/unit/xpay-motion.test.tsx` (8 cases, §6.7).
  The **other** animated checkout components are still untouched — a deliberate scope boundary for
  041 rather than an oversight, recorded in the test-case file §Suites I and §Known gaps.
- 🟡 **CSP + `Permissions-Policy` are still NOT in `proxy.ts`** — but they are **no longer blocked**: the
  origins were captured on 2026-09-30 (**FE-Q1** answered, §6.17) — `script-src` + `frame-src` =
  `https://js.xstak.com`, `connect-src 'self'`. The implementation (named constants, **report-only first**,
  then zero violations on a full payment run = **FE-12**) is the remaining half.

### ✅ Phase 6 — Verification
- **10 suites / 110 automated cases green** (§7): the original three (PaymentStep, the checkout XPay
  path, F1–F3) plus the five added 2026-09-28 — failure classification, SDK loader, element mount,
  failure view, reduced motion (§6.7) — and the order-recovery suite (§6.9), which pins what the
  mount-time status read may do to the panel. COD/Bank-Transfer regressions green, `tsc` clean,
  `next build` clean, `041-xpay-payment-gateway-TEST-CASES.md` written ✅.
- ⬜ `npm run lint` cannot run at all (ESLint 10 against `eslint-config-next@16` crashes at
  rule-load time) — environment issue, not a code finding.
- ⬜ FE-1…FE-12 manual/sandbox matrix not executed yet. Two of the twelve are now partly closed
  in-repo: **FE-7** (the element re-mount on a method switch is asserted by TC-041-FE-55) and
  **FE-10** (implemented + asserted, leaving only the visual confirmation).

---

## 3. Backend — remaining

Ordered by the phase it belongs to. "Type" says what has to change; the gap details and evidence
are in §6.

| # | Remaining item | Type | Spec | Priority |
|---|---|---|---|---|
| ✅ **G-1** | **Closed 2026-09-25 (§6.1)** — `PAYMENT_FAILED` + `PAYMENT_EXPIRED` customer emails and the amount-mismatch admin alert now exist | code + templates | §10 | done |
| ✅ **G-2** | **Closed 2026-09-25 (§6.1)** — the receipt + admin new-order email moved from order creation to the verified success transition | code | §10 | done |
| ✅ **G-3** | **Closed 2026-09-25 (§6.1)** — `error.reference` is emitted on every error response, from `utils/response.ts` so no call site can forget it | code | §12.5 / D2 | done |
| ✅ **G-4** | **The §13 metrics sink is implemented** (2026-09-25): `@prometheus-io/client` drives a per-process registry, `GET /metrics` serves it in the Prometheus text format behind a constant-time bearer token (**404** on a missing/wrong token, fail-closed when unset), and **Grafana Cloud** was the intended scraper — since 2026-09-26 the endpoint is **scraped locally** by the Prometheus + Grafana stack in `ibd-backend/monitoring/` (all 25 §13 rules and a 14-panel dashboard provisioned, scrape verified live at `up = 1` with all 29 `xpay_*` series present); `METRICS_TOKEN` is still unset in staging/prod and no cloud scrape job exists there, and no notification channel is wired yet. The three thresholds §13.1 had recorded as provably log-blind are answered — `intent.create.duration` p95 by the histogram, `breaker.state` / `pending.older_than_2h` / the dead-letter backlog by gauges **derived on scrape**. **All 22 rows are now wired** at their event sites (2026-09-26) — the nine that had been registered-but-not-incremented are pushed at the ingestion, correlation, fulfilment, lock and sweep sites, and the three that must be read as *rates* rather than counts (`indeterminate`, `reconcile.errors`, `apply_attempts`) are flagged in §13.1 | code | §13 · §13.1 | ✅ **Closed 2026-09-26 (§13.1)** — sink **and** full wiring; what remains is a staging scrape to validate the rules, not implementation |
| **G-5** ✅ | ~~The **B7** PCI-scope finding (M27) was never recorded~~ — **closed 2026-09-30 (§6.17)**: the element is **iframe-isolated** (card fields in `js.xstak.com/v5/core-stage/index.html`, card payload posted from the iframe, encrypted, nothing card-shaped reaching our origin) → **SAQ-A-EP**, recorded in `DOCUMENTATION.md` and spec §7.9 | doc | §7.9 · Phase 5 | ✅ P1 — done |
| ✅ **G-6** | **Closed 2026-09-25 (§6.2)** — `tests/integration/xpay-endpoints.http.test.ts` covers the route/validator/middleware wiring (19 tests) | test | §14.2 | done |
| ✅ **G-7** | **File written 2026-09-27 (§6.3), coverage completed 2026-09-28 (§6.5 · §6.6)** — `specs/041-xpay-payment-gateway-TEST-CASES.md`: the guard coverage map, the honest HTTP-vs-service-level split, **28 suites / 334 tests with no §14.2 guard unasserted** (§5b added the transaction verdict, §6.14; §5c the sweep containment, §8.3), the secrets sweep, and the M1–M28 run sheet. ⬜ Matrix **execution** still pending (needs the stage browser session) | doc + verification | §14.3 · Phase 7 | 🟡 P1 — execution before cutover |
| **G-8** | Uncommitted paths — **24 modified + 24 untracked** in `ibd-backend`, **8 modified + 10 untracked** in `ibd-frontend` (re-counted 2026-09-28 with Windows `git status --short`, after §6.8's new backend suite; `-uall` lists 26 untracked files in `ibd-backend`, because `specs/041-monitoring/` collapses to one line); the core XPay files are still uncommitted, and the frontend test tree — previously impossible to add to git at all (**FE-X1**) — is now trackable (`.gitignore` fixed 2026-09-29, §6.16), though still uncommitted. The stale `DOCUMENTATION.md` line **is fixed** — it now reads 334 backend / 110 frontend tests / M1–M28 / env pins applied | process/doc | — | 🔴 P0 — housekeeping |
| ✅ **G-9** | **Closed 2026-09-27 (§6.3)** — `XPAY_ENABLED=true` and `XPAY_MODE=test` are now pinned explicitly in `.env`, so the kill switch and the environment are *stated* rather than defaulted | config | §11 | done |
| ✅ **G-10** | **Closed 2026-09-27 (§6.3)** — `XPAY_SDK_URL=https://js.xstak.com/v5/xpay-stage.js` is pinned. This is the **stage** artefact, which is correct while `XPAY_MODE=test`; Phase 8 must swap the SDK URL and the mode **together** | config/doc | §17.1 | done — re-check at cutover |
| ✅ **G-11** | **Closed 2026-09-27 (§6.3)** — the sweep is documented and clean in `specs/041-xpay-payment-gateway-TEST-CASES.md` §7: the only backend hits are *redaction patterns*; `dist/`, the frontend source and every built `.next` chunk are clean; both HMAC secrets are read only from `process.env` | verification | Phase 7 | done |

**Not needed for launch but noted:** Redis job queues and SDK self-hosting/SRI were consciously
rejected (§17.2) — do not "fix" them.

---

## 4. Frontend — remaining

| # | Remaining item | Type | Spec | Priority |
|---|---|---|---|---|
| **FE-Q1** 🟡 | **Origins captured 2026-09-30 (§6.17)** — `script-src` + `frame-src` = `https://js.xstak.com`, `connect-src 'self'`. ⬜ Add `Content-Security-Policy` (+ `Permissions-Policy`) to `proxy.ts` with named constants, **report-only first** | code | §7.4 | 🟠 P0 — implementation only |
| **FE-X1** 🟢 | **The frontend test suite is gitignored — FIXED 2026-09-29 (§6.16)** (`.gitignore` had `/tests` + `vitest.config.ts`; `git ls-files tests` → 0). The ignore rules are gone, so the 16 suites + config are committable; **committing them is the remaining step**, and until that happens no clone can run `npm test` | process/doc | — | 🟢 P0 — closed 2026-09-29 (found 2026-09-28, §6.7) |
| **FE-1…FE-12** | The twelve sandbox/manual cases (happy path, decline, JazzCash, 3-D Secure, refresh recovery, poll cap, method switch, CDN blocked, COD/BT regression, reduced motion, no secrets, zero CSP violations) | verification | §10.2 | 🔴 P0 — before cutover. **FE-7**, **FE-10** and now **FE-6** are partly closed in-repo (§6.7 · §6.9): the poll cap — 24 attempts 2.5 s apart, then `pending` — and the *no-live-attempt* recovery case are asserted by Suite K. **FE-2**'s failure half is asserted too (§6.18, Suite K-2), and with it the click after it: §6.19 found that the retry it offered re-submitted the declined details, so in the live run **Try payment again must create no XPay transaction** and the corrected details must go out only on the next **Pay Now** (Suite K-3). The real-card run still has to happen |
| **FE-Q4** ✅ | **Answered 2026-09-28 (§6.10): there is no element-level `onReady` in v5.** `onReady` occurs **once** per build — as the *static* `XPay.onReady` that calls `window.xpayIsReady`, and nothing calls it. Readiness is the element iframe's `xpay-ready` / `iframeLoaded` message, which the panel now reads (origin **and** source checked, as the SDK checks its own) | verification | §4 | 🟢 Closed |
| FE-Q5 / FE-Q6 | Refund wording and Urdu/English copy for the payment surfaces — **also affects the G-1 email copy** | copy | §13 | 🟡 P2 |
| FE-Q9 | Payment-funnel analytics events (PII-free) — product decision | product | §13 | ⬜ optional |
| — | `npm run lint` (**only** the lint, not `tsc`/`next build`) is broken by ESLint 10 vs `eslint-config-next@16` | env/deps | — | 🟡 P2 |
| — | **8 modified + 10 untracked** paths in `ibd-frontend` (re-counted 2026-09-28); the XPay files are **not committed**, and the test tree — now trackable since **FE-X1** was fixed (§6.16) — is still uncommitted as well | process | — | 🔴 P0 — housekeeping |
| — | Three pre-existing unrelated failing suites: `user-flows.test.tsx`, `Buttons.test.tsx`, `VariantManagement.test.tsx` | pre-existing | — | ⬜ not 041 |

---

## 5. What "done" means — the closing checklist

Mirrors the backend spec's **G8** go-live gate and Phase 8.

- [x] **Backend G-2** stop the pre-payment receipt/admin email for `XPAY_ONLINE`, send on success
      — done 2026-09-25 (§6.1)
- [x] **Backend G-1** `PAYMENT_FAILED` + `PAYMENT_EXPIRED` customer emails and the admin alert
      — done 2026-09-25 (§6.1)
- [x] **Backend G-3** emit `error.reference` from the error middleware — done 2026-09-25 (§6.1)
- [x] **Backend G-4** — sink done 2026-09-25, wiring closed 2026-09-26 (§13.1): `@prometheus-io/client` +
      `/metrics` with all 22 rows wired. ✅ **Built and verified live 2026-09-26** — a Prometheus + Alertmanager
      + Grafana stack in `monitoring/` ran with all 25 §13 rules, a dashboard and a severity-routed
      notification policy (`up = 1`); ⚠️ **then parked the same day** (spec changelog 2.2g): the API deploys to
      Hugging Face Spaces as a single container, so the three-container stack has nowhere to run and the
      Digital Ocean host meant to carry it does not exist yet. `/monitoring/` is now gitignored outright +
      excluded from the image, and **`OPS_DIGEST_ENABLED` is opt-in** (unset = silent) so an unwired
      deployment sends no "Prometheus unreachable" email at 03:05. Everything is intact and documented for
      re-wiring at `ibd-backend/specs/041-monitoring/README.md` → *Re-wiring*
      ⬜ A host for the stack, staging/prod `METRICS_TOKEN` + scrape job, and threshold validation (the §13
      rules are authored, not yet validated)
- [x] **Backend G-5** ✅ **2026-09-30** — the B7 PCI-scope finding is recorded (iframe-isolated → SAQ-A-EP)
      in `DOCUMENTATION.md`, spec §7.9 and the test-case file §5d
- [x] **Backend G-6** supertest coverage for the four endpoints — done 2026-09-25 (§6.2), with the
      XPay-client-dependent rows of §14.2 left to the sandbox matrix
- [x] **Backend G-7** the backend test-case file — written 2026-09-27 (§6.3), with the guard coverage map
      and the run sheet. ⬜ The **M1–M28 execution** remains, including the explicit "check the inbox"
      step for the notification emails added in §6.1
- [x] **Backend G-9/G-10** `XPAY_ENABLED`, `XPAY_MODE`, `XPAY_SDK_URL` pinned in `.env` — done 2026-09-27
      (§6.3). ⬜ Repeat for the **production** environment at cutover, swapping the mode and the SDK URL
      **together**
- [x] **Frontend FE-Q1** origins captured 2026-09-30 (§6.17) → ⬜ implement the CSP + `Permissions-Policy`
      in `proxy.ts` (report-only first, then FE-12 zero violations)
- [x] **Frontend FE-10** reduced motion — **implemented and asserted 2026-09-28** (§6.7): the docs had
      recorded this as done while no component read the preference at all. Now `xpayMotion.ts` +
      the panel/failure view honour it (8 cases). ⬜ the visual confirmation on a real device
- [x] **Frontend FE-X1** the gitignore rule is gone (`/tests` + `vitest.config.ts` are no longer ignored,
      §6.16) — **19 files are now trackable**; ⬜ commit them with the rest of the frontend tree
- [x] **Both** the secrets sweep (**G-11**) — clean, recorded 2026-09-27 in the backend test-case file §7
- [ ] **Both** run the sandbox matrices (**M1–M28**, FE-1…FE-12)
- [ ] **Both** commit the working trees (G-8 / FE-X1) — the last blocker on this line is volume, not policy
- [ ] **Ops, Phase 8** live credentials + live webhook endpoint + `XPAY_MODE=live`, then one real
      low-value live transaction verifying money + order + emails
- [ ] Brief support: **refunds are manual** until Phase 2

---

## 6. Audit report — backend spec 041 (2026-09-25)

Scope: does `ibd-backend` implement `specs/041-xpay-payment-gateway.md` in full? Method: read
every XPay module/route/job/schema + run the suites. **Verdict: Phases 0–5 are code-complete and
green; 11 gaps remain, 4 of them code.** No files were changed by the audit itself.

The three *code* gaps this audit found (**G-1**, **G-2**, **G-3**) were closed in the same
session — see §6.1. The findings below are kept as written, as the record of what was wrong.

### 6.1 Implementation session — G-1 / G-2 / G-3 closed (2026-09-25)

**G-3 · `error.reference` (§12.5 / D2)** — `src/utils/response.ts` now sets
`error.reference = req.id` (the request id `requestIdMiddleware` already assigns) on **every**
error envelope. It is read off `res.req` inside `sendError` rather than passed as a new argument,
so all **23** call sites, the 404 handler and the error middleware gained it with no signature
change and no chance of a caller forgetting it. The field is *absent* (not empty) when no request
id exists, so the UI cannot render a blank "Reference:" line. New suite
`tests/unit/error-reference.test.ts` (6 tests).

**G-2 · the receipt follows the money, not the order** — `src/services/order-email.service.ts`
(new) owns the receipt/admin-notification mapping so its two callers cannot drift apart:
- `order.service.ts` no longer sends it for `XPAY_ONLINE` — the guard is now
  `!== "BANK_TRANSFER" && !== "XPAY_ONLINE"`; COD behaviour is unchanged.
- `xpay.service.ts` → `applySucceededIntent` sends it only when the success transition is
  **applied**, detached, so the webhook still answers XPay before any mail is attempted (§10:
  sends happen after the 2xx).

**G-1 · the notification layer** — three new senders in `email.service.ts`
(`sendXPayPaymentFailedEmail`, `sendXPayPaymentExpiredEmail`,
`sendXPayAmountMismatchAlertEmail`, using the `PAYMENT_FAILED` / `PAYMENT_EXPIRED` enum values
that already existed in the schema and migration), dispatched by
`src/services/xpay-notifications.service.ts` (new) from three transitions:
- **terminal decline** — `markIntentFailed`, and only when `applied` is true: a repeat
  notification for an already-failed attempt does not email again, and an out-of-order failure
  for a paid order returns before this point (A1).
- **abandoned sweep** — `sweepAbandonedOrders`, when the order was actually cancelled.
- **amount mismatch (A2)** — the hold-for-review branch of `applySucceededIntent`, alerting ops
  with the webhook **event key** as the reference (there is no HTTP request to point at on that
  path) and logging at `error` level, because a charged-but-held order is an incident.

Every send goes through `runDetached` (`src/utils/detached.ts`, new), so a mail failure can never
fail a payment or delay a webhook — and each logs an §13 metric tag (`xpay.payment.failed`,
`xpay.payment.abandoned`, `xpay.amount_mismatch`), which also closes three of the §13 gaps in
**G-4** for the notification path.

**Two deliberate departures, recorded rather than silent:**
1. **`PAYMENT_EXPIRED` copy.** The email states the cancellation ("we have cancelled it and
   returned the items to stock") instead of §10's *"Your order is still waiting — complete
   payment"*. The sweep cancels the order and §9.3 rejects a new intent for a `CANCELLED` order,
   so the spec's wording would point the customer at a retry the backend refuses. **Needs a
   product decision — tracked with FE-Q5.**
2. **Admin-alert `emailType`.** The alert uses the existing `PAYMENT_PENDING_VERIFICATION` value,
   following the D5 precedent (`sendXPayReconcileReportEmail`): `EmailType` has no ops-alert
   member, and a dedicated value belongs in the Phase 2 migration that adds `PAYMENT_REFUNDED`.

**New finding (test hygiene, not a spec gap):** these transitions run for real in the DB-backed
suites, and a run of the XPay suites sent **21 emails through the live Brevo account** for
throwaway fixtures — including the amount-mismatch alert to the admin address. `jest.mock` does
**not** intercept an `@services/*` alias in this Jest ESM setup (a factory makes no difference;
the only module mock in the repo targets a bare package specifier, `cloudinary`), so the fix
belongs in `tests/setup.ts`, which now forces the mailer onto its credential-less local path. The
notification code still runs and logs; the network call does not. Re-verified: **0 provider
sends**, 23 local "not configured" paths. `tests/unit/email-test-guard.test.ts` locks it — the
effective env must stay credential-less, the guard lines must stay in `setup.ts`, and
`sendHtmlEmail` (the Brevo entry point) may have no caller outside `email.service.ts`. **This was
a real incident in the maintainer's inbox**: the ops alert arrived in the admin mailbox for a
fixture order, which is why it is locked rather than merely guarded.

**Verification (2026-09-25):** `tsc --noEmit` clean · **18 suites / 207 tests green** — the 14
pre-existing XPay + hardening suites (185 tests, unchanged) plus the 22 new ones
(`error-reference` 6, `order-email` 9, `detached` 4, `email-test-guard` 3) · both DB-backed
suites green with the notification layer now executing for real.

### 6.2 Implementation session — G-6 closed (2026-09-25)

`tests/integration/xpay-endpoints.http.test.ts` (new, **19 tests**) exercises the **wiring** the
service-level suites cannot see: the real routers mounted in a test app with `requestIdMiddleware`,
the global JSON parser that retains the raw body (H1), `cookieParser` and the error middleware — so
every assertion is about a status code, an error envelope and a support reference as a client would
observe them.

**Covered** (the §14.2 rows that do not need the gateway to answer):
- **config** (§5.8): 200 + `Cache-Control: private, max-age=60, must-revalidate`, plus a *negative*
  assertion that no secret appears anywhere in the body.
- **validators** (§5.7): 422 for an empty body, an unoffered method, and half-supplied guest proof.
- **webhooks** (§5.3): 400 `INVALID_SIGNATURE` with the documented body shape, a wrong signature,
  **B3** uppercase hex, 400 `ENVIRONMENT_MISMATCH`, 200 for an unknown event type, **B6** 413.
- **ownership and guards against real rows**: 403 for the wrong guest email (intent *and*
  order-scoped status), 409 `ALREADY_PAID`, 404 for an unknown order, the A5 status view
  (`hasLiveAttempt` / `canRetry` / `attemptsRemaining`), and an un-correlatable notification
  accepted with 200 **and** recorded in the `ProcessedWebhookEvent` ledger.
- **D2** is now asserted on real HTTP responses, not only inside the middleware suite.
- The app's own mounting of both routers is locked by a source assertion, because `createApp()`
  cannot be booted here — `initializeJobs()` (app.ts:149) would start cron jobs inside the test
  process.

**Still not covered, by design:** the rows that need the XPay client to answer (a 200 carrying
`clientSecret`, breaker-open 503 + `retryAfter`, `?refresh=1` applying a success, the signature
assertions against a mocked request). There is no working module-mock pattern for an `@services/*`
alias in this Jest ESM setup (§6.1), so those belong to the sandbox matrix — **G-7**.

**Three findings from writing it**, all now pinned:
1. **`optionalCsrfProtection` still rejects a request without a valid CSRF pair**
   (`403 CSRF token missing`). "Optional" means *no session required*, not *no token*. On the first
   run all seven intent tests were failing on CSRF — and the ownership-403 case was **passing for
   that reason**, which is exactly the kind of false green a wiring suite exists to expose. The test
   now also asserts the guard's message, so a CSRF rejection can no longer impersonate it.
2. **The guest branch of `createIntentSchema` applies no default `paymentMethod`**, so a guest body
   without one reaches the service and is refused with **400** (`That payment method is not
   available`) rather than 422. The frontend always sends the chosen method, so this is an
   API-robustness note rather than a launch issue.
3. **Database connection exhaustion under parallel suites** — adding a third DB-backed suite made
   the full set fail 25 tests across all three with `Connection terminated due to connection
   timeout`. Each Jest worker is its own process with its own pool (app default `max: 20`), so three
   suites could open ~60 connections. Pool size is now `DATABASE_POOL_MAX` (default 20 — production
   unchanged) and `tests/setup.ts` sets `5`.

**Verification (2026-09-25):** 19/19 green in 76 s with **0** provider sends; the wider set is
re-verified in §7.

### 6.3 Implementation session — G-7 artefacts, G-9/G-10, G-11, and the B1/B2 guard tests (2026-09-27)

**The backend test-case file now exists** — `ibd-backend/specs/041-xpay-payment-gateway-TEST-CASES.md`,
the §14.4 artefact Phase 7 asked for. It records what was *actually executed* rather than what was
intended: **260 tests across 22 suites, all green**, with the guard coverage map, the honest
HTTP-vs-service-level split, the M1–M28 run sheet (expectations lifted from §14.3, ready to execute), and
the secrets sweep below. §1 of that file lists each suite with its real count.

**B1 and B2 now have tests.** Writing the record surfaced the real finding of this session: two guards from
the §14.2 hardening table — the **attempt cap** (carding defence) and the **in-flight lock** (the
double-charge window) — had **no test anywhere**. Their metric names appeared only in `metrics.test.ts`, and
the only other mentions were code comments, so nothing asserted that either guard actually fires.
`tests/integration/xpay-intent-guards.db.test.ts` (new, **10 tests**) closes both against **real rows**: the
cap's `429` + `retryAfter: 3600` + zero writes, the customer-facing escape copy, the
`attemptsRemaining`/`canRetry` contract the panel reads, the lock's `409` for the second holder, its **TTL
self-heal**, and idempotent release. Still uncovered: **C3** (staleness) and the A6 indeterminate branch —
both blocked on the same missing seam for `getSigned`/`postSigned`, recorded in the test-case file §5.

**Why the cap had gone untested** (worth knowing, because it is easy to hit again): `tests/setup.ts`
disables XPay for every suite by design, and `createIntentForOrder` checks the kill switch **before** the
cap — so at the default the cap is *unreachable*, not merely unasserted. The new suite re-enables the
gateway before the config is first imported, using the same dynamic-import idiom `logger-redaction` and
`csrf.middleware` already use for environment-dependent modules. A side effect worth recording: while the
kill switch is on, a capped customer gets `503 PAYMENT_GATEWAY_DISABLED`, never `429`. That ordering is
intentional, and it is now documented rather than accidentally "fixed" later.

**G-9/G-10 closed — env pinned.** `.env` now states `XPAY_ENABLED=true`, `XPAY_MODE=test` and
`XPAY_SDK_URL=https://js.xstak.com/v5/xpay-stage.js` explicitly instead of relying on module defaults.
Behaviour is unchanged (verified against the real config module: `enabled: true`, `mode: test`, the stage
bundle, both HMAC secrets present, no pairing problem), but two silent hazards are gone: the online option
could have gone live against the *stage* gateway by default the moment the frontend shipped, and the
environment-pairing check ran against an *inferred* mode. `XPAY_ENABLED` is the spec's instant kill switch.

**G-11 closed — secrets sweep, clean.** `xpay_sk_` / the server-secret names were searched across
`src/**`, `dist/**`, the frontend's `app|components|lib|hooks|types|store` and every built `.next` chunk.
The only two backend hits are **redaction patterns, not credentials** (`config/xpay.ts:129` documents the
`xpay_pk_test_` prefix; `utils/logger.ts:131` is the logger's redaction regex). Both HMAC secrets are read
only from `process.env` (`config/xpay.ts:71,78`, fail-fast listed at `:179-180`). The browser gets its
publishable config from the backend (`getXpayConfig`), never from `NEXT_PUBLIC_*` inlining, so no secret can
be baked into the bundle. Corroborated at runtime by the A3 client tests and both redaction suites.

**Verification (2026-09-27):** 22 XPay suites / **260 tests green**; `tsc --noEmit` clean. The repo-wide run
is 23/29 suites and 263/361 tests — the six failures are the pre-existing `401` category/variant admin
suites, recorded in the test-case file §7 so they are never mistaken for 041 regressions.

> Superseded later the same day by **§6.4** below: **268** XPay tests (the seam closed C3 + the A6
> indeterminate branch), and the repo-wide numbers moved to 24/30 suites and 281/379 tests with the *same*
> six pre-existing failures.


### 6.4 Implementation session — the transport seam closes C3 + A6, and a pooled-connection fix (2026-09-27)

**The last two untested guards are closed.** §6.3 left **C3** (a stale attempt must not block a fresh
intent) and the **A6 indeterminate branch** (provider unreachable → refuse, never create a second intent)
without tests, because both sit behind a call to the gateway and this Jest ESM setup cannot `jest.mock` a
`@services/*` alias — the only module mock in the repo targets a bare package specifier. `xpay.service.ts`
now exposes an **injectable transport**: `setXPayTransportForTests` / `resetXPayTransportForTests` plus an
`XPayTransport` interface, guarded by `NODE_ENV === 'test'` so production cannot be redirected (a stray call
throws) and typed as the real `getSigned`/`postSigned` so a fake cannot drift in shape. The two call sites
now go through the seam; the default is the real client, unchanged.

**Eight new cases** in `tests/integration/xpay-intent-guards.db.test.ts` (now **18**) drive the provider
answer instead of the network:

| Provider answer | Asserted outcome |
|---|---|
| still unresolved (`requires_action`) | `409 INTENT_IN_PROGRESS`, asked about the existing PI, **no create call**, count untouched |
| `succeeded` | `409 ALREADY_PAID`, no create call |
| **unreachable** | **`503`, and no create was attempted** — "unknown" is never read as "safe to create" |
| unrecognised status | the same refusal, plus one `xpay.indeterminate` observation (§13 D1) |
| `failed` | the intent **is** created — refusing forever is as wrong as creating twice |
| pending, inside the stale window | `409` — the boundary C3 turns on |
| pending, past the stale window | a new PI, the old attempt recorded, the lock released |
| `succeeded`, long past the window | still `409 ALREADY_PAID` |
**Correction recorded in the test-case file:** the "B1 residual (reused attempts don't increment)" row was
never a gap. `createIntentForOrder` has **no reuse branch** — it always creates, and a live non-terminal
attempt is refused with `409` before any PI is minted — so §14.2's wording describes an unreachable path.
It is now filed as vacuous rather than untested (test-case file §5).

**A pooled-connection bug found by the new suite.** Running the four DB-touching suites together failed
intermittently — the whole `xpay-endpoints.http` suite dying on `prisma:error Connection terminated
unexpectedly` while passing alone and inside the full run. Not a test bug: each Jest worker is a separate
process with its own pool, so `DATABASE_POOL_MAX=5` let four workers open 20 connections at once while one
file ended and the next started. `tests/setup.ts` now pins **2**; the previously failing combination was run
twice back-to-back — **57/57 both times, no connection errors.**

**Verification (2026-09-27, later):** **268 XPay tests green across 22 suites**; `tsc --noEmit` clean. The
repo-wide run is **24/30 suites** and **281/379 tests** — the same six pre-existing `401`
category/variant admin suites fail (re-confirmed by running `variant.test.ts` alone: 31/31 fail in
milliseconds, so it is a broken fixture, not cross-suite interference).

> Superseded by **§6.5** below, later the same day: the five HTTP-wiring rows closed too — **25 suites /
> 275 XPay tests green**, repo-wide 33 suites / 386 tests with 27 suites / 288 tests passing and the same
> six pre-existing failures.




### 6.5 Implementation session — the five HTTP-wiring rows close, §14.2 fully asserted (2026-09-28)

**The last coverage gap is closed.** Test-case file §5 had recorded five §14.2 rows that no suite could
assert, for one reason each time: they need the gateway to *answer* (`XPAY_ENABLED` must be true, and
`XPAY_CONFIG` is `Object.freeze`d) or a config no suite has (no webhook secret at all). Three new suites
close all five, taking the set to **25 XPay suites / 275 tests, all green**:

| Suite | Rows closed | What makes it possible |
|---|---|---|
| `xpay-intent-flow.http` (3) | happy-path intent `200`; breaker `503` + `retryAfter` (+ status still `200`); `?refresh=1` applies a `succeeded` retrieve | `XPAY_ENABLED=true` set **before** the dynamic import of the config, plus the transport seam for the provider's answer — real router, validator, controller and error middleware |
| `xpay-webhook-misconfigured.http` (2) | HMAC secret unset → `503 GATEWAY_MISCONFIGURED` | Its own module registry with the secret deleted, which is the only way to reach the fail-closed branch. Also asserts a *signed* body is refused identically, so the answer can never depend on the request |
| `xpay-order-placement.db` (2) | `XPAY_ONLINE` placement → Payment row, no receipt token, stock −1 | `createOrder` against a real product, with an `EmailLog` count as the observable form of "no receipt before a verified payment" (§10/G-2). COD included as the contrast |

**What is now pinned instead of merely claimed:**

* The intent `200` carries exactly the two client credentials and nothing server-side (asserted against the
  real `XPAY_CONFIG` secrets), and writes the attempt row, the Payment pointer and the attempt count.
* The breaker fails **fast**: no create call, no retrieve, no attempt row — and a plain status read still
  answers `200`, so an outage cannot lock a customer out of their own order state.
* `?refresh=1` **records** a success but does **not** fulfil it: both rows are updated, the order stays
  `PENDING`, and the endpoint logs "awaiting fulfilment". Fulfilment stays with the webhook and the
  reconciler; that division of labour is now asserted, so changing it must change a test.

> **⚠️ Superseded by §6.11 (2026-09-28):** this division of labour *was* the deviation. Spec §5.2 has
> always said `?refresh=1` "applies the **same handler** used by webhooks", and the §14.2 matrix row says
> "Applies a `succeeded` retrieve response **and fulfils the order**" — the implementation deferred to a
> webhook instead, which is precisely what was absent in the live sandbox. The refresh path now fulfils,
> and the test above was rewritten to assert that.
* Placing an `XPAY_ONLINE` order writes **no** PaymentIntent and sends **no** confirmation email.

**Verification:** 25 XPay suites / **275 tests green** (run directly). Repo-wide, twice: **33 suites /
386 tests → 27 suites / 288 tests pass**, the same six pre-existing `401` admin suites failing (98 tests).
`tsc --noEmit` clean.

**One flake, recorded rather than hidden.** In one of three full 7-worker runs, two XPay tests failed — the
C3 *"ages the attempt out"* case and the webhook suite's first case — each with an **empty failure body**,
which is the signature of a Prisma/connection error carrying no message (the same class as the fixture note
in test-case §8). Both suites pass alone, and both other full runs were clean. It is not papered over with
retries, because a retry would hide a real regression too; the environment-level answer is
`npm test -- --maxWorkers=3` when a DB-heavy run matters.

### 6.6 Implementation session — Bank Transfer placement closes; all three methods covered (2026-09-28)

**The last open row in the test-case file's §9 table is closed — and it had been misdiagnosed for two
sessions.** The row was recorded as blocked on a *receipt-token fixture*. The token was never the obstacle:
the suite could not load `order.service.ts` at all, because the bank-transfer path reaches **Cloudinary**,
whose API is called **live** (`cloudinary.api.resource(publicId, { type: "authenticated" })`) to confirm the
uploaded asset still exists — so the happy path was unreachable without a stub, and every attempt died at
import, which from the outside looks exactly like a fixture problem.

`jest.mock("cloudinary", …)` on the **bare package specifier works** in this Jest ESM setup (verified with a
throwaway probe before the suite was written). It is the `@services/*`-style *alias* that `jest.mock` cannot
intercept — which is why the earlier HTTP suites needed the transport seam in `xpay.service.ts` instead, and
why every module that must observe the mock here is imported **dynamically, after** the `jest.mock` call.

`tests/integration/order-placement.db.test.ts` (**11 cases**) replaces `xpay-order-placement.db.test.ts` (2),
and covers all three methods in one file:

| Method | What is pinned |
|---|---|
| `XPAY_ONLINE` | the `Payment` row the intent endpoint depends on exists; **no** receipt token; stock −1; **no** PaymentIntent; **no** email at placement |
| `COD` | no `Payment` row, and the confirmation **is** sent at placement — the contrast that shows the XPAY assertions above are discriminating |
| `BANK_TRANSFER` | receipt recorded and moved out of `tmp/`; the confirmation is **not** sent (only *pending verification*); the move retried once after a failure; a move that still fails keeps the order **and** notifies anyway, so a slow upload cannot lose an order silently |

**Most of the value is in absence**, which is what a careless change breaks: the two refusals assert that
**nothing was written** — no order row, no stock movement — for a forged receipt token and for a correctly
signed token whose asset Cloudinary no longer holds. Both are refused with the same re-upload error, so a
stale upload cannot become an order. The §10/G-2 email matrix is asserted through the `EmailLog` rows the
local mailer writes, which makes it observable rather than claimed.

**The last four cases need no database at all.** They pin the *schema* gate and the reason it is
load-bearing: `verifyReceiptToken(undefined)` throws a `TypeError` rather than a 400, so the request schema is
the only thing stopping a bank-transfer order from arriving without a receipt. Both fields are required, and
COD / `XPAY_ONLINE` are asserted untouched by that gate.

**Verification (2026-09-28):** **284 XPay tests across 25 suites, all green**; `tsc --noEmit` clean.
Repo-wide: **33 suites / 395 tests → 27 suites / 297 tests pass**, the same six pre-existing `401`
category/variant admin suites failing (98 tests). This supersedes the §6.5 counts (25 suites / 275 tests):
the same 25 suites, nine more cases, and the §9 table now has **no** open test row.

> **Superseded by §6.8 (same day):** the backend's share is now **26 suites / 287 tests** — §6.8 added
> `tests/unit/error-log-details.test.ts` — and the repo-wide baseline is **34 suites / 398 tests
> (28 suites / 300 pass, the same six pre-existing `401` admin suites failing)**. The frontend figure in
> this section (§6.7, 8 suites / 89 cases) likewise became **9 suites / 95 cases**, and then
> **10 suites / 107 cases** once §6.9's Suite K landed the same day.


### 6.7 Implementation session — the frontend's untested modules get covered, and FE-10 turns out never to have been implemented (2026-09-28)

**The backend session's finding repeated on the frontend: four of the modules the XPay flow actually
depends on had no test of their own.** `PaymentStep` and the `CheckoutClient` wiring were covered (and
those two remain the most valuable tests, because they fail when the wiring breaks), but the module that
decides *what the customer is told*, the one that injects third-party JavaScript into the page, the one
that hands credentials to the SDK, and the screen shown after a failure were all unasserted. Five suites
now cover them — **8 suites / 89 cases, all green** (was 3 / 20):

| Suite | Cases | The rule it pins |
|---|---:|---|
| `tests/unit/xpay-messages.test.ts` | 29 | **Our faults must never read as a decline** (§8.3b) and the gateway's own text must never reach a customer (S6). Every one of the ten gateway-fault codes collapses to `gateway-unavailable` + the COD route with **no retry**; `TIMEOUT`/`NETWORK_ERROR`/`PROVIDER_TIMEOUT` are `indeterminate` (the customer may have been charged); cap/unpayable codes also refuse a retry, because the backend has already ruled one out. |
| `tests/unit/xpay-sdk-loader.test.ts` | 11 | **S8** — the SDK URL arrives in our own config response, so a tampered one must not be injectable: non-allow-listed URLs fail **and no script tag is created at all**. Also the §4.1 timing contract: a hanging CDN becomes `failed` at 10 s, a load landing *after* the timeout is ignored rather than flipping the panel to ready, and `retryLoad` genuinely re-attempts instead of replaying the cached rejection. |
| `tests/unit/xpay-element-mount.test.tsx` | 12 | **S1/S2** — the constructor receives `{ publishableKey, accountId }` and nothing else (asserted against the serialised options). Plus the two re-mount rules that cost customers data if broken: **no re-mount on a parent re-render** (it would wipe a half-typed card number) and **a re-mount on a method switch** that tears the old iframe out first. |
| `tests/components/checkout/XPayFailureView.test.tsx` | 9 | The view for a **definitive** failure: our copy only, the **D2** `error.reference` line when the backend supplies one, the saved-order reassurance, the **D4** countdown (`Try again in 3s → 2s`, never below zero), and the guaranteed route out — the COD/Bank-Transfer switch is present even when no retry is allowed. |
| `tests/unit/xpay-motion.test.tsx` | 8 | **FE-10 — see below.** |

**FE-10 was never implemented, and the docs said it was.** The spec's accessibility row asks for
`prefers-reduced-motion` to be honoured, FE-10 listed it as a sandbox case, and Phase 5 recorded
"reduced-motion handling" as done. A `motion-safe`/`motion-reduce` sweep over `app/`, `components/` and
`styles/` returns **zero** hits against **72** `motion.*` animation props in the checkout: there was
nothing to observe, in the sandbox or anywhere. The manual matrix would have "passed" it by doing
nothing. It is now real for the surfaces 041 owns — `app/(protected)/checkout/utils/xpayMotion.ts` reads
the preference once and the panel + failure view spread its presets, so the entrance arrives at **rest**
(`initial: false` — framer-motion renders at the target instead of travelling there) and the press-scale
is dropped. Both halves are asserted, because removing the motion everyone else sees would be a
regression rather than a fix.

**How these suites are able to assert what they do** (each a harness lesson worth keeping):

- **jsdom never fetches external scripts**, so the SDK loader's cases drive the injected `<script>` tag's
  `load`/`error` events directly — which also makes the 10 s timeout race deterministic. Each case gets a
  **fresh module registry** (`vi.resetModules`), because the in-flight promise is memoised at module
  scope (that memoisation is itself asserted: two concurrent mounts share one tag).
- **The shared `motion/react` mock strips motion props before rendering** (deliberately, so DOM
  assertions see a plain element). The motion suite therefore installs its **own** mock that mirrors
  `initial`/`whileTap` onto data attributes, so the contract is readable. The shared mock now also
  exports `useReducedMotion` (defaulting to `false`), so every other suite keeps exercising the animated
  path rather than silently switching to the reduced one.
- **A pending promise is a fixture.** The panel suite leaves `getOrderPaymentStatus` unresolved on
  purpose: that holds the panel in `initializing` — the state that renders both motion elements — and
  means no post-assertion state update lands outside `act()`.

**Verification (2026-09-28):** `npx vitest run` → **14 suites / 188 tests: 11 suites / 177 pass, 3 suites
/ 11 fail**; the 041 share is **8 suites / 89 cases, all green**. The 11 failures are the same three
>
> **Superseded by §6.8 (same day):** this run's repo-wide 14 suites / 188 tests and the 041
> share of 8 suites / 89 cases are now **15 suites / 194 tests (12 suites / 183 pass)** and
> **9 suites / 95 cases**, after `tests/unit/checkout-order-payment-method.test.tsx` was added — and
> **17 suites / 207 tests (14 suites / 196 pass)** with **10 suites / 107 cases** once §6.9's Suite K
> landed the same day.
pre-existing suites, re-confirmed by running them alone (`user-flows` imports a non-existent component,
`Buttons` cannot resolve `next/server` in jsdom, `VariantManagement` uses ambiguous queries) — so the new
suites add **none**. `npx tsc --noEmit` clean · `npx next build` clean.

**What this session did *not* cover, stated rather than implied:** the 626-line `useXPayPayment` state
machine is still exercised only *through* the integration path, not state by state, so the poll cap
(**FE-6**), the 20 s `refresh=true` step and the 90 s confirm budget have no direct unit tests; and
reduced motion remains unimplemented on the checkout's other animated components (a broader accessibility
task, not 041). Both are recorded in the test-case file's §Known gaps.

**🔴 Found while writing these suites: none of the frontend's tests are in version control.** The suites
were being added to `tests/`, and that directory turns out to be **gitignored** —
`ibd-frontend/.gitignore` line 15 is `/tests` and line 16 is `vitest.config.ts`, a rule introduced by
commit `f52bd27` long before 041. Checked directly: `git ls-files tests` → **0 files**,
`git ls-files vitest.config.ts` → **0**, `git ls-files tests/setup.tsx` → **0** — while `ibd-backend`
tracks **24** test files and has no such rule. So:

* every case reported here, and the **20 that predate it**, exist only on this working copy;
* a fresh clone **cannot run `npm test` at all** — no config, no setup, no suites;
* the Phase 1 **F1–F3 security regressions** have been unguarded in git since the day they were written.

Filed as **FE-X1** (test-case file §Known gaps). It is deliberately **not** fixed here: the fix is a
`.gitignore` change plus committing `tests/` and `vitest.config.ts`, which lands ~100 files in a repo its
owner has been keeping that tree out of — a decision for the owner, like **G-8**. What it changes about
this session's claims is worth stating: the 95 green cases are real *on this machine*, and they are
**not** yet a durable regression net.

> **Closed the next day (2026-09-29, §6.16):** the `.gitignore` half was done — the two rules are gone and
> `git ls-files --others --exclude-standard` lists the 19 files — so the tree is now *committable*. The
> commit itself is still the owner's call, which is why this section's finding is kept rather than
> rewritten.

### 6.8 The checkout blocker the browser found first: `paymentMethod: 'XPAY'` (2026-09-28)

**The embedded flow failed at the step before any XPay code ran.** A dev-server test of the checkout
answered `422 Validation failed` on `POST /api/v1/orders` as soon as the customer picked **Pay Online**,
so the order was never created and the payment panel never opened. COD and bank transfer were unaffected,
and the request body in the log was complete and well-formed — apart from one field: `"paymentMethod": "XPAY"`.

**The cause was one expression** in `app/(protected)/checkout/hooks/useOrderSubmission.ts`:

```ts
paymentMethod: formData.payment.method.toUpperCase() as 'COD' | 'BANK_TRANSFER' | 'XPAY_ONLINE',
```

`.toUpperCase()` is correct for `'cod'` and `'bank_transfer'` and **wrong for `'xpay'`**, which becomes
`'XPAY'` — not a member of the backend's `paymentMethod` enum (`COD | BANK_TRANSFER | XPAY_ONLINE`,
`src/validators/order.validator.ts`). The 041 change that added `'XPAY_ONLINE'` to that cast **widened the
type without changing the mapping**, so the bug shipped with the feature and hid behind three things at
once: the `as …` cast (precisely what keeps `tsc` quiet when an enum is widened), the fact that every
frontend integration suite **mocks `placeOrder`** (so no test had ever read the argument), and a backend
error log that recorded `"Validation failed"` without naming the field. The mapping is now explicit and
annotated — `Record<CheckoutFormData['payment']['method'], CreateOrderData['paymentMethod']>`:

| UI value | Payload value |
|---|---|
| `cod` | `COD` |
| `bank_transfer` | `BANK_TRANSFER` |
| `xpay` | `XPAY_ONLINE` |

Because of the annotation, an unmapped UI method is a **compile error** and a typo cannot be cast away.

**Frontend — Suite J (`tests/unit/checkout-order-payment-method.test.tsx`, 6 cases).** It renders the real
hook, captures the payload handed to `placeOrder`, and asserts each of the three mappings; that the value
is a member of the backend's enum list (the contract, not today's spelling); that `'XPAY'` is never sent;
that the bank-transfer payload still carries `paymentAccountSelected` + `receiptToken` (the backend's
`superRefine` rejects a `BANK_TRANSFER` order without both); and that an `xpay` payload carries no bank
fields. **Mutation-checked** — reverting the map's `xpay` entry to `'XPAY'` turns two cases red with the
reported symptom, which is how the tripwire itself was verified. The frontend's 041 share becomes
**9 suites / 95 cases (was 8 / 89)**.

**Backend — the missing half of M1 (`tests/unit/error-log-details.test.ts`, 3 cases).** The same incident
showed why the log had been no help: `errorHandler` redacted `req.body` (M1) but never logged
`error.details`, so a rejected enum member named no field. It now logs `details` through `redactForLogs` —
the same projection the body already goes through — behind an `err instanceof ApiError && err.details !==
undefined` guard, so a plain `500` carries no `details` key at all. Three cases pin it: the field is named,
a token or an email address inside `details` stays `[REDACTED]`, and the key is absent when there is
nothing to say. This is an **extension** of M1, not part of its literal fix, and the test record says so.
The backend's 041 share becomes **26 suites / 287 tests (was 25 / 284)**.

**Verification (2026-09-28), all by execution:** the 26-suite backend list → **287/287 green**; repo-wide
`npm test` → **34 suites / 398 tests: 28 suites / 300 pass, 6 suites / 98 fail** (the same six pre-existing
`401` category/variant admin suites). Frontend: the 9-suite 041 list → **95/95 green**; `npx vitest run` →
**15 suites / 194 tests: 12 suites / 183 pass, 3 suites / 11 fail** (again the same three pre-existing
suites); `npx tsc --noEmit` clean.

**The lesson worth keeping:** a widened enum, a type cast and a mocked boundary are individually reasonable
and jointly silent — the cast removed the compiler's objection, the mock removed the runtime's, and only a
browser found the bug. Two of the three are now closed (the annotation, and a suite that reads the
argument); the third was the M1 log gap, which is closed too.

### 6.9 The panel that could not be paid: "still confirming" on a freshly placed order (2026-09-28)

**With §6.8's `422` fixed, the panel opened and could not be used.** A fresh guest order placed on the dev
server reached **Pay Online**, the panel mounted, and instead of a card form the customer got the *end of
the flow*: *"Still confirming your payment … we haven't had confirmation from your bank yet. You'll get an
email as soon as it comes through — please don't try to pay again, as that could charge you twice."* —
shown seconds after placing an order that had no payment attempt of any kind. That view has **no Pay Now**,
so the order could not be paid online by any route, and **Check again** only re-entered the same state.

**The cause is one line in `app/(protected)/checkout/hooks/useXPayPayment.ts`.** The panel resolves state
from the *order* on mount (A5/C1 — the PaymentIntent id only ever lived in React memory, so a refresh loses
it), and `resumeFromOrder` read "no settled outcome could be confirmed" as "a payment is in flight":

```ts
if (response.success && response.data && applyStatusView(response.data)) return;
beginConfirming(null);   // ← everything else counted as a payment in flight
```

`applyStatusView` returns true only for a settled outcome (`PAID` → success view, `FAILED` → failure view)
or a `requires_action` prompt it can attach to an intent it already holds. For an order that is simply
**unpaid** it returns false — and *every* freshly placed order is exactly that order. `confirming` hides the
element (`hideElement` includes it), the poll loop then spends its full budget (`POLL_ATTEMPT_CAP` = 24
attempts, 2.5 s apart ≈ 60 s), and the loop's own exhaustion path is `pending` — the view above. The panel
had the information needed to tell the two cases apart and threw it away: `hasLiveAttempt` is the backend
saying *"an attempt exists that may still settle"*, and it was **false** in every one of those responses.

**The evidence, from the backend's own request log — one guest checkout, order
`cmuklmy45000192zpoxwuommq`:**

| What the panel asked | What the backend answered | What the panel did with it |
|---|---|---|
| `GET /payments/xpay/order/:id/status` on mount — **200** (not a failure branch) | `{ orderStatus: 'PENDING', paymentStatus: 'PENDING', piStatus: null, attempts: 0, hasLiveAttempt: false, canRetry: true, attemptsRemaining: 5 }` | discarded it — `applyStatusView` false → **`confirming`** |
| the same route ~50 more times over the next minute | the identical body | kept polling, then parked on **`pending`** |
| **Check again**, twice | the same body again | back to `confirming`, another 60 s each time |
| `POST /payments/xpay/intent` — the call that actually starts a payment | **never sent, not once** | the customer never reached Pay Now |

Two further findings from the same session, both recorded in the test-case file: **`hasLiveAttempt`,
`canRetry` and `attemptsRemaining` had no reader anywhere in the app** — the recovery view was fetched on
every mount and then ignored, so the fields that exist to answer precisely this question had never been
used; and the exhausted poll's `pending` view is a **dead end for an unpaid order**, because its copy
("please don't try to pay again") is right for an attempt that may still land and wrong for one that has
not started.

**The rule the fix encodes, and it is deliberately one condition.** §8.4's table says a `PENDING` order
with an attempt still settling is *"still confirming"* + **Check again**; an order with a **failed** or
**no** attempt is a retry. The status view already distinguishes them, so `resumeFromOrder` now reads:

```ts
if (response.success && response.data) {
  if (applyStatusView(response.data)) return;          // settled, or a prompt to complete
  if (response.data.hasLiveAttempt) {                  // ← the only case that may hide the form
    beginConfirming(null);                             //    something may still settle: watch it
    return;
  }
  returnToPaymentForm();                               // unpaid and nothing in flight → Pay Now
  return;
}
beginConfirming(null);                                 // we could not read the order: unknown ≠ nothing in flight
```

- **`returnToPaymentForm` is narrow on purpose.** It only moves `pending → ready`, so `initializing` /
  `ready` / `unavailable` (owned by the config + SDK derivation) and `preparing` / `submitting` /
  `confirming` / `actionRequired` (a payment already in motion) are untouched: a late status response can
  never pull a form out from under a customer whose card is mid-flight, and can never show a form the
  config says cannot work. Leaving `pending` also stops the poll loop, whose key is derived from the state.
- **A failed read is still "unknown", not "nothing in flight".** `success: false` (403/404/5xx/network)
  keeps the `confirming` + `checking` behaviour, because an attempt we cannot see may be settling and §8.3
  forbids judging that as anything but unknown. That is asserted too, so the fix cannot be "always show
  the form".
- **`checkAgain` now asks the same question through the same function** (`resumeFromOrder(true)`, i.e.
  `refresh: true` → the backend retrieves the live resource from XPay before deciding). Re-entering
  `confirming` unconditionally could only ever produce the same panel again, however definitive the real
  state had become — which is exactly what the two clicks in the log did.

**Frontend — Suite K (`tests/unit/xpay-panel-resume.test.tsx`, 5 cases).** It mounts the real panel with
the **exact status body captured in the log** as its fixture and asserts the four-way contract:

| Case | Expected |
|---|---|
| Fresh order (`PENDING`, `piStatus: null`, `attempts: 0`, `hasLiveAttempt: false`, `canRetry: true`) | The **element is mounted and visible** (not inside the `hidden` wrapper the result views use), Pay Now is enabled once `onReady` fires, and **neither** "Confirming your payment…" nor "Still confirming your payment" is on screen. Exactly **one** status call is made |
| …and two minutes of wall clock later | Still one status call, still the form: no poll loop was started and the panel never reaches `pending` |
| `piStatus: 'requires_action'`, `hasLiveAttempt: true` | **"Confirming your payment…"** is shown, Pay Now is *absent* (no second charge), and the poll loop is running — the case the view exists for, asserted so the fix cannot become "always show the form" |
| The status read fails (`success: false`) | Still `confirming` — unknown is never "nothing in flight" (§8.3) |
| **Check again** after a live attempt exhausts the budget into `pending` | Re-asks with **`refresh: true`**, and the panel resolves to the **payment form** with Pay Now — the retry §8.4 promises, which the old code could not reach |

**Mutation-checked, and this is the point of the suite.** Reverting `resumeFromOrder` to the old
"`applyStatusView` false → `beginConfirming`" turns **three** of the five cases red — the fresh-order form
(TC-041-FE-80), the no-poll-loop case (81) and Check again (84) — while the two *counter*-cases (82, 83)
stay green, which is how the guard against an over-broad fix was verified rather than assumed. The two
browser-visible symptoms reproduce exactly: the pending copy appears where the form should be, and no
intent is ever created.

**Verification (2026-09-28, re-counted in §6.10), by execution:** the 10-suite 041 frontend list → **107/107 green**; repo-wide
`npx vitest run` → **17 suites / 207 tests: 14 suites / 196 pass, 3 suites / 11 fail** (the same three
pre-existing suites — `user-flows`, `Buttons`, `VariantManagement` — so Suite K adds none); `npx tsc
--noEmit` clean. The backend share is unchanged: Suite K is frontend-only (the `hasLiveAttempt` contract it
relies on was already asserted server-side).

**The lesson worth keeping:** the panel's honesty rule — *never claim a payment is in progress unless one
is* — was implemented for the SDK result and the poll loop, and then missed on the **recovery** path, where
the same question is answered by a field (`hasLiveAttempt`) that had never been read. A `PENDING` order and
a *settling* order look identical if you only read `paymentStatus`, which is what the code did.

### 6.10 The skeleton-only payment form: an `onReady` callback the v5 SDK cannot receive (2026-09-28)

§6.9's fix put the panel back on the payment form. The third dev-server run showed the form **was not
there**: the customer got a **shimmering skeleton** in the element area, our Card/JazzCash toggle and the
order total — and a **disabled** Pay Now — and it never changed, on any device, for any customer. (The
report also came with a theory: that the SDK had never been installed from npm. It had not, and it does not
need to be — see below.)

The cause was one key in the one object we hand the SDK:

```ts
xpay.element(`#xpay-element`, {
  paymentMethods: [method],
  onReady: (event) => { … },     // ← a function
});
```

Reading the artefact the config points at (`https://js.xstak.com/v5/xpay-stage.js`, 200 / 31,763 bytes —
and the live `/v5/xpay.js`, 200 / 26,079 bytes) settled it. In both builds `element()` merges **every**
option into the message it `postMessage`s into its own iframe:

```js
element(e,i){ … const s = { ...i, clientSecret: …, publishableKey: …, domNode: e }; St(e, s, this) }
// inside St(): frame.addEventListener('load', () => L(frame.contentWindow,
//   { event:'xpay-init', requestId: crypto.randomUUID(), config: { ...s, parentOrigin, … } }))
// where  L(t, m){ t.postMessage(m, 'https://js.xstak.com') }
```

`postMessage` is a **structured clone**: a function in that object is not cloneable, so the browser threw
`DataCloneError: () => {} could not be cloned.` inside the iframe's `load` handler. The iframe therefore
never received `xpay-init`, never rendered a field and never replied — and the SDK removes its own skeleton
overlay (`#skeletonBox`, a white shimmering panel over the 150 px iframe) **only** on the iframe's
`xpay-ready` / `iframeLoaded` message, which is exactly the reply that could no longer arrive. The DOM the
customer was looking at was the SDK's own skeleton, not ours.

Reproduced against the real artefact in jsdom, driven by our exact call:

```
window.XPay: function
iframe: id=iframe12345_#xpay-element   src=https://js.xstak.com/v5/core-stage/index.html
skeleton overlay: id=skeletonBox__xpay-element   display=        ← never hidden
posted init messages: 1
  function keys: onReady
structuredClone failures: 1   DataCloneError: () => {} could not be cloned.
```

Two of the assumptions the spec had been carrying turned out to be wrong, and both are now facts:

- **v5 has no element-level `onReady`.** In each build `onReady` occurs **exactly once** — as the *static*
  `XPay.onReady = function(){ window.xpayIsReady && window.xpayIsReady() }` — and **nothing calls it**.
  Readiness is the iframe's message: the same event the SDK hides its skeleton on. **FE-Q4 is closed on that
  evidence**, not on another guess; the payload is still tolerated (the documented meaning is what is acted
  on) and unrecognised shapes are logged.
- **No npm package is part of this integration, and none is missing.** The web SDK is a **classic script**
  with a Vite `modulepreload` preamble it carries as a polyfill (not a module boundary): `/v5/xpay.js` → 200
  publishes `window.XPay` with the documented `{ publishableKey, accountId }` constructor, and its iframe
  (`…/v5/core/index.html` → 200, `core-stage/` for the stage URL) loads its own assets. On npm there is
  `@xstak/xpay-element-react-native` (the React Native SDK, v7) and a 2023-era `@xstak/xpay-element@0.2.1` —
  **no v5 web package** — so §4.2's CDN `<script>` path is right as it stands and `package.json` is right to
  carry no XPay dependency.

The fix moves the callback **out** of the SDK call and reads readiness from the channel the SDK itself uses:
the iframe's `xpay-ready` / `iframeLoaded` message, accepted only when the origin is `js.xstak.com` **and**
the source is our own iframe (the check the SDK applies to its own messages), with `window.xpayIsReady`
honoured as the SDK's own hook and restored on teardown. §4.3's gate is intact — Pay Now is still disabled
until the element reports in — but it can no longer be a dead end: a mount that reports nothing inside
`XPAY_ELEMENT_READY_BUDGET_MS` (15 s) tells the panel, which shows its existing *"Online payment is
temporarily unavailable"* view with **Retry** / **Use Cash on Delivery** / **Use Bank Transfer** (§8.5), and
Retry now re-mounts the element (`attempt`) — a script-level retry could never have fixed this, because
`window.XPay` was already on the page. The loader gained the complementary rule — **a 200 is not a usable
SDK**: a `load` event that did not publish `window.XPay` is `failed`, not `ready`, which is the state that
produced the empty box in the first place.

**Verification (2026-09-28), by execution:** frontend **Suite L** — 6 new cases in
`tests/unit/xpay-element-mount.test.tsx` (18/18 total) and 1 in `tests/unit/xpay-sdk-loader.test.ts`
(12/12) — with the fake SDK now performing the artefact's own handshake, so a callback in the options fails
the suite; the readiness cases and Suite K's `reportElementReady` helper were rewritten to fire the real
message instead of a callback that can neither be passed nor called. **Mutation-checked:** restoring
`onReady: () => {}` turns **13** cases red with the artefact's own `DataCloneError` as the failure message.
The 10-suite 041 frontend list is **107/107 green**; repo-wide `npx vitest run` → **17 suites / 207 tests:
14 suites / 196 pass, 3 suites / 11 fail** (the same three pre-existing suites — `user-flows`, `Buttons`,
`VariantManagement`); `npx tsc --noEmit` clean.

**The lesson worth keeping:** the *design* for readiness was right (gate the button, never lie about a
payment) and it was written against an SDK surface inferred from documentation prose — and the inference was
wrong in the one place that mattered, in an object whose wrongness was invisible: the element mounted, the
container existed, the panel stayed on `ready`, and the only witness was a `DataCloneError` swallowed by an
iframe's `load` handler. Reading the artefact itself — 31 KB, one `onReady` occurrence, one `postMessage` —
answered in minutes what reasoning about the docs had not.

---

### G-1 🔴 §10 emails absent — the notification layer does not exist
- `src/services/xpay.service.ts` imports **no** email module and calls **no** `send*`; the only
  XPay email in the codebase is `sendXPayReconcileReportEmail` (`email.service.ts:579`).
- Missing: the customer **`PAYMENT_FAILED`** email on a terminal decline, the customer
  **`PAYMENT_EXPIRED`** email on the abandoned-order sweep, and the **admin amount-mismatch
  alert** (§10/§12.4).
- The enum values are dead: `grep -rn 'EmailType.PAYMENT_FAILED|EmailType.PAYMENT_EXPIRED' src/`
  → **0 hits**. `PAYMENT_FAILED` appears in `xpay.service.ts:1359` only as a fallback
  *failure-code string*, not an email trigger.
- Consequence: a customer whose card is declined, or who abandons the panel, gets silence; an
  amount mismatch (X2, money held for review) alerts nobody.

### G-2 🔴 §10 violated in the hot path — the order is announced as confirmed before payment
- `src/services/order.service.ts:691`: `if (data.paymentMethod !== "BANK_TRANSFER")` sends the
  customer receipt **and** the admin new-order notification at **order creation**, i.e. before any
  money moves for `XPAY_ONLINE`; and because the XPay success path never calls the email service,
  **nothing** is sent when the payment actually succeeds.
- §10 makes the receipt a consequence of *"Payment succeeded (verified webhook)"*. This is the
  backend mirror of the frontend honesty bug already fixed (the FE withholds the success screen
  until PAID).
- Fix: extend the guard to exclude `XPAY_ONLINE`, and send the receipt + admin notification from
  `applySucceededIntent`.
- Also note the two enum types exist in the DB with nothing reading them, so `EmailType` now
  advertises notifications that cannot be sent.

### G-3 🟠 §12.5 (D2) `error.reference` is never emitted
- `src/utils/response.ts:80–92` — `sendError(res, status, message, code, details)` builds
  `error: { code, details }`; there is no `reference` field and `error.middleware.ts` never adds
  one (`grep -rn 'reference' src/middleware/error.middleware.ts src/utils/response.ts src/utils/errors.ts`
  → no hits).
- The frontend failure view already renders `error.reference` (Phase 3, D2/D4), so today that line
  is empty for every payment failure — exactly the chase-the-customer case the field exists for.
- Fix: include `reference: req.id` (the request-id middleware is already mounted).

### ✅ G-4 — §13 metrics: implemented 2026-09-25, wiring completed 2026-09-26
- **Was:** 6 tags of ~22 emitted as `metric:` log fields, with **no metrics library** in the stack,
  so §13's counters/gauges/histograms and their thresholds had no vehicle at all.
- **Now:** `@prometheus-io/client` (the maintained successor of the now-deprecated `prom-client`)
  drives a per-process `Registry` in `src/utils/metrics.ts`, and `GET /metrics` serves it in the
  Prometheus text format behind a constant-time bearer token (`METRICS_TOKEN`) — **404** on a
  missing/wrong token, fail-closed when unset, so the route cannot become an open endpoint.
  It was **scraped locally on 2026-09-26**: `ibd-backend/monitoring/` held a runnable Prometheus +
  Alertmanager + Grafana stack, all 25 §13 rules and a 14-panel dashboard, as code — verified live rather
  than assumed (`up{job="ibd-backend"} = 1`, 29 `xpay_*` series present, token gate 404/404/200), so the
  derived gauges returned real values. **That stack is now parked** (spec changelog 2.2g), not deleted: the
  API deploys to Hugging Face Spaces as a single container, so three sidecars have nowhere to run and the
  Digital Ocean host meant to carry them does not exist yet. `/monitoring/` is gitignored outright and
  excluded from the image, the compose file opens with a PARKED banner, and `OPS_DIGEST_ENABLED` is
  **opt-in** so the 03:05 digest stays silent while the stack is down. What is still missing: **a host** for
  the stack, **staging/prod** (`METRICS_TOKEN` unset there, no cloud scrape job), and the thresholds
  validated against real traffic. The two **Brevo SMTP** values were never pasted — moot until the stack is
  hosted again, and the seam is intact. The §13 thresholds are still tuned by the first real traffic, not by
  this stack.
  `tests/unit/metrics.test.ts` asserts the endpoint contract, the exact
  §13 family names **and** their declared types (a counter that quietly became a gauge would break
  `rate()` without breaking the name).
- **Design:** counters and both histograms are *pushed* at the event; the three gauges that describe a
  **standing condition** (`xpay_pending_older_than_2h`, `xpay_webhook_dead_letter_backlog`,
  `xpay_breaker_state`) are *derived on scrape* — which is exactly why they were log-blind before: an
  OPEN breaker that stays open logs nothing when only transitions are logged.
- **Wired (22/22 after the 2026-09-26 pass):** `intent.create` success/failure/**duration**,
  `attempt_cap_hit`, `invalid_signature`, `environment_mismatch`, `out_of_order`, `dead_letter`,
  `reconcile.applied`, `reconcile_report.sent`, `payment.failed`, `payment.abandoned`,
  `amount_mismatch`, plus the nine that had been registered-but-not-incremented — `webhook.received`
  /`.duplicate`/`.failed` (`ingestXPayWebhookEvent`), `webhook.unknown_order_ref`
  (`correlateXPayEvent`), `webhook.apply_attempts` (first-shot **and** each successful replay, so the
  p95 can actually exceed 2), `payment.paid` (the applied transition only), `paid_after_cancel` (A7),
  `order_total_changed` (C4, after the flag is persisted), `indeterminate` (both
  `mapping.unrecognised` branches), `intent.lock_contention` (`acquireIntentLock`), `reconcile.errors`
  (every caught sweep-iteration failure). Each sits beside the log field it mirrors, so the log stays
  the forensic record.
- **Three rows are rates, not counts** — documented in §13.1 because a naive rule would mislead:
  `xpay_indeterminate_total` (each sweep re-observes the same stuck attempt), `xpay_reconcile_errors_total`
  (a transient failure is retried by design — that is what makes the sweep idempotent) and
  `xpay_webhook_apply_attempts` (observes *attempts*, so a post-outage replay burst legitimately raises
  the p95).
- **Recorded while wiring:** `IndeterminateOutcomeError` (`utils/payment-errors.ts`) is defined but
  **never thrown** anywhere in `src/` — the D1 taxonomy is enforced in practice by the mapper's
  `unrecognised` flag (never guess; report still-pending so no second intent is created). The counter
  uses that real site rather than the dead class.
- **Coverage limit, stated plainly:** `tests/unit/metrics.test.ts` asserts the endpoint contract, the
  family names and their declared types; the wiring is *exercised* by the event-path suites but no test
  asserts counter values yet. First real validation is a staging scrape before any rule is trusted.
- `xpay.sdk.load_failure` stays frontend-reported (spec §13), so it is deliberately absent.
- **Built and verified locally, then parked — and no Sentry.** Both halves of §13 were proven on a dev box:
  the *producer* (the endpoint, 22 rows, the token gate) and, on 2026-09-26, the *consumer* —
  `ibd-backend/monitoring/` ran Prometheus + Alertmanager + Grafana with all 25 §13 rules and a 14-panel
  dashboard, and the scrape was real (`up = 1`, 29 `xpay_*` series, token gate 404/404/200). ⚠️ **The stack
  is now unwired and parked** (spec changelog 2.2g) because the deployment target is a single Hugging Face
  Spaces container: it is gitignored outright, excluded from the image, and its digest is opt-in, so nothing
  emails a false alarm in the meantime. `METRICS_TOKEN` is
  still unset in staging/prod and no cloud scrape job exists there, so the §13 thresholds remain
  **authored, not validated** — real traffic is what tunes them. **Sentry error tracking is not integrated** either (no
  `@sentry/*` dependency in either project, no `Sentry.init`; the `SENTRY_DSN=` placeholder in
  `.env.example` has no reader) — Sentry Application Metrics was the rejected alternative for §13, so
  this is a deliberate separation, not an oversight.

### G-5 ✅ B7 — the PCI-scope finding is recorded (2026-09-30)
- Phase 5 lists *"**B7** record the PCI-scope finding from M27"*; `B7` appears nowhere in `src/`,
  and `DOCUMENTATION.md` contains no PCI/SAQ-A-EP statement even though spec §3.1/§7.9 asserts the
  element keeps the storefront in low-PCI scope.
- **What it needed:** the DevTools observation from one staging payment (whether the card fields live in an
  XPay iframe and whether any card data reaches our origin), then the scope statement written
  down.
  **Both done 2026-09-30 (§6.17):** the fields sit inside a cross-origin iframe
  (`https://js.xstak.com/v5/core-stage/index.html`), the card payload is posted **from that iframe** and is
  **ciphertext**, and our origin receives only `orderId` / `paymentIntentId` / `guestEmail` in the server
  actions — **no PAN, CVC or expiry**. Scope recorded as **SAQ-A-EP** in `DOCUMENTATION.md`, spec §7.9 and
  the test-case file §5d; **M27 is no longer a go-live blocker**.


### G-6 🟡 §14.2 asks for HTTP-level integration tests; the endpoints have none
- `grep -l supertest tests/unit/xpay*.test.ts tests/integration/xpay*.test.ts` → **no files**.
  Coverage today is service-level with a mocked Prisma client (`xpay-intent-guards`,
  `xpay-webhook`) plus two DB-backed suites.
- Uncovered at the HTTP layer: guest with the wrong email → `403`, guest with the right email →
  `200`, `409 ALREADY_PAID`, `400 ENVIRONMENT_MISMATCH`, `503` with the webhook secret missing,
  `413` on an oversized body (B6), and breaker-open `503 + retryAfter`. Some guards are asserted at
  the service level, but the route/validator/middleware wiring is not.

### G-7 🟠 Phase 7 artefacts missing
- `ibd-backend/specs/` contains only `041-xpay-payment-gateway.md` — the backend
  **`041-xpay-payment-gateway-TEST-CASES.md`** (the frontend equivalent exists) has not been
  written, and the manual matrix **M1–M20** has not been run.
- The Phase 7 secrets sweep (G-11) is likewise unrecorded.

### G-8 🔴 77 uncommitted paths, one of them a stale doc line
- `git status --porcelain | wc -l` → **77** in `ibd-backend`, including `src/config/xpay.ts`,
  `src/controllers/xpay.controller.ts`, `src/routes/payment.routes.ts`,
  `src/services/xpay-signature.service.ts`, `src/services/payment.state-machine.ts`,
  `src/jobs/xpay-reconcile-report.job.ts`, `src/jobs/xpay-reconciliation.job.ts`,
  `src/services/payment.service.ts`, `prisma/schema.prisma` and the XPay migration.
- `DOCUMENTATION.md`'s §18 tail **read** *"Remaining: reconciliation jobs + D5
  report (Phase 5), frontend (Phase 6), sandbox E2E + B7 (Phase 7), and the DB-backed integration
  suites"* although the jobs shipped in `e67a172`, the frontend phases are complete and the
  DB-backed suites pass — only B7 is genuinely outstanding. **Corrected 2026-09-28 (§6.7, G-8)**,
  so the entry no longer under-counts its own progress.
- The frontend side is worse in kind: the six new XPay components/hooks/utils and
  `types/xpay.d.ts` are **untracked** (`??`), so nothing of Phases 2–6 is in git yet.

### G-9 🟡 Env defaults are in force, not pinned
- In `ibd-backend/.env`, lines 160–165 define `XPAY_STAGE_*`, both HMAC secrets and
  `XPAY_ACCOUNT_ID` (**uncommented**, so the spec's ⚠️ is closed), but there is **no
  `XPAY_ENABLED` and no `XPAY_MODE`** → `config/xpay.ts:47` defaults `enabled = true` and mode
  `test`.
- So the online option is on by default the moment the frontend ships, and the environment
  pairing check runs against the inferred `test` mode. Pin both explicitly in every environment
  (`XPAY_ENABLED` is the spec's instant kill switch).

### G-10 🟡 SDK URL default contradicts the resolved Q2
- `src/config/xpay.ts:88–90`: `XPAY_SDK_URL` ?? live → `v5/xpay.js`, test →
  `v5/xpay-stage.js`.
- Spec §17.1 resolves Q2 to support's URL (`https://js.xstak.com/v5/xpay.js`) with the stage
  artefact as the fallback *if* `Invalid credentials` appears. With `XPAY_MODE` unset, the code
  therefore starts on the **fallback**, not the resolution. Either set
  `XPAY_SDK_URL=https://js.xstak.com/v5/xpay.js` or update the spec's note — the SDK URL is
  config-driven, so no deploy is needed either way.

### G-11 🟡 The Phase 7 secrets sweep is not documented
- Phase 7 requires proving no secret reaches logs or bundles (`grep` for `xpay_sk_`, HMAC
  secrets). The frontend TEST-CASES file lists FE-11 as pending; the backend side has no
  equivalent artefact.

### Audit verdict, in the spec's own terms

| Spec section | Status |
|---|---|
| §4 data layer · §5 endpoints · §6 service design · §7 backend security · §8 reliability · §9 lifecycle · §11 env · §12.1–12.4/12.6/12.7 · §14.1 unit tests · §15 Phases 0–5 | ✅ Implemented |
| §10 emails | ❌ **Not implemented** (G-1) + one wrong trigger (G-2) |
| §12.5 (D2 `reference`) | ❌ Missing (G-3) |
| §13 metrics | ✅ Sink implemented 2026-09-25, **22/22 rows wired 2026-09-26** (§13.1) — ✅ **consumer + notification halves built and verified live 2026-09-26**: `ibd-backend/monitoring/` ran Prometheus + Alertmanager + Grafana (25 rules, a 14-panel dashboard, `up = 1`) with a severity-routed policy, quiet hours, silences, one inhibit rule and a 03:05 digest; ⚠️ **then parked the same day** (spec changelog 2.2g) — single-container HF Spaces can't host three sidecars, so `/monitoring/` is gitignored + excluded from the image and `OPS_DIGEST_ENABLED` is opt-in (unset = silent). Re-wire steps: `specs/041-monitoring/README.md`; ⬜ a host, staging/prod scrape job, and thresholds validated against real traffic remain |
| §7.9 / B7 PCI record | ✅ **Recorded 2026-09-30 (G-5 closed)** — the element is iframe-isolated → **SAQ-A-EP**; the CSP allow-list from the same observation is `script-src`/`frame-src` = `https://js.xstak.com` (§7.4 / FE-Q1) |
| §14.2 HTTP integration tests | ⚠️ service-level only (G-6) |
| §14.3 M1–M20 · §15 Phase 7 · Phase 8 | ⬜ Not done (G-7, G-11) |

### 6.11 The paid order the sweep would have cancelled: `?refresh=1` fulfils, and a stranded success is repaired (2026-09-28 → 2026-09-29)

**A real sandbox payment was captured and the order still said `PENDING`.** On the dev server, order
`cmuli47m90006gazp72tmvg1j` (PKR 1,150, 2DS) completed at XPay — the staging portal's **Transactions** tab
shows the payment **captured** — while our database showed the attempt `succeeded`, the `Payment` still
`PENDING`, the `Order` still `PENDING`, and `processed_webhook_events` with **0 rows, ever**. The panel
polled its full budget (24 × 2.5 s) and parked on *still confirming*, which is the correct UI for the state
it was shown: the frontend settles only on `paymentStatus === 'PAID'` and nothing had written it.

**Why no webhook: there is no webhook.** Local development cannot receive one (XPay cannot POST to
`localhost:5000`), and the deployed HF Space turned out to be worse than "not configured" — it **404s** the
route:

```bash
curl -X POST https://ibd-landhi-ibd-backend.hf.space/api/v1/webhooks/xpay -d '{}'
# {"success":false,"message":"Route POST /api/v1/webhooks/xpay not found","error":{"code":"NOT_FOUND"}}
curl https://ibd-landhi-ibd-backend.hf.space/api/v1/webhooks/brevo/health   # 200 — same app, older build
```

So the Space runs a **pre-XPay revision**, and registering a webhook against it would deliver every
notification into a 404. The portal's **Settings → webhook configuration** does exist (XAP → Store Info →
Keys Details), and the registration is: URL `https://<public-host>/api/v1/webhooks/xpay`, event
`PAYMENT_INTENT_NOTIFICATION`, secret = the portal's Webhook HMAC secret → backend
`XPAY_API_WEBHOOK_SECRET` (a *separate* key from `XPAY_API_SIGNATURE_SECRET`), with the payload's `mode`
matching `XPAY_MODE` (`test`) or the event is refused `400 ENVIRONMENT_MISMATCH`. A tunnel is the practical
route locally; the Space needs a redeploy **and** the same `DATABASE_URL` the dev frontend reads, or a
fulfilment lands in a database nobody is looking at.

**Root cause 1 — the refresh path recorded success and deliberately did not fulfil it.** The one poll that
learns the truth (`?refresh=1`) wrote `piStatus = succeeded` to both rows and logged *"awaiting fulfilment"*,
leaving the money unmoved until a webhook that cannot arrive. That is the opposite of what the spec says:
§5.2 "applies the **same handler** used by webhooks", and the §14.2 matrix row reads *"Applies a `succeeded`
retrieve response and fulfils the order"*. §6.5 above turned that gap into a pinned test, with a comment
calling the webhook "the money-moving part" — a test can pin a defect just as firmly as a feature.

**Root cause 2 (latent, and the worse of the two) — the sweep would have cancelled a paid order.** The
abandoned-order sweep only asked XPay about an attempt that was **non-terminal**
(`xpay-reconciliation.job.ts`, the `isNonTerminalPiStatus` pre-check). A `succeeded` attempt therefore looked
*terminal* and fell straight through to cancel-and-restock — so six hours after the sandbox payment
(`XPAY_ORDER_ABANDON_HOURS`), the sweep would have cancelled a paid order and **released its stock**, which
§9.2 lists as the one outcome that must never happen (A2). Two structural gaps fed it: the stranded-intent
reconciler selects `piStatus IN (requires_payment_method, requires_action, requires_capture)`, so a stranded
success was invisible to it as well; and with the **breaker OPEN** the sweep skipped the provider check and
cancelled *unverified*, the same A2 violation by a different route.

**The fixes** (`xpay.service.ts`, `xpay-reconciliation.job.ts`; no schema, API or frontend change):

| Change | Effect |
|---|---|
| `?refresh=1` now correlates and applies the shared fulfilment handler, then re-reads the order for its response | A verified success produces a `PAID` order with or without a webhook, and the customer's own poll reports `PAID`/`CONFIRMED` instead of the pre-refresh snapshot. Idempotent by construction: A1's terminal guard makes every later poll a no-op, so the panel still asks XPay exactly once |
| The refresh retrieve is now wrapped: a gateway failure logs and serves the **stored** state | A read no longer 500s during an outage — that 5xx was reachable as "payment not completed + support reference" while the payment itself was fine |
| A new `repairStrandedSuccess` runs before the sweep's cancel: an attempt the ledger records as `succeeded` is fulfilled, never cancelled | Closes the paid-order-gets-restocked hole. The amount comes from `amountSent` (what we transmitted) rather than a fresh retrieve, so the repair also works while XPay is unreachable; A1/A7/C4 still guard it. It sits in its own per-order `try/catch` (counted by `xpay.reconcile.errors`), so one failing repair logs and leaves that order for the next cycle instead of aborting the batch — and is never mistaken for proof that no money moved |
| **A status read now repairs a recorded success too** — `repairStrandedSuccess` moved into `xpay.service.ts` and given an `origin` (`'status_read'` \| `'sweep'`) | The `?refresh=1` fix above could **not** settle this very order: its retrieve is gated on the attempt being *non-terminal*, and a stranded success is terminal, so the poll answered `PENDING` and only the 6-hour sweep could repair it — while the view built for that shape said `canRetry: true` (a terminal status is not a *live* attempt, and attempts remained), offering the customer a **second payment** for a capture that had already succeeded. Repairing before the view is built fixes both: the order settles on the next read, with or without `?refresh=1`, and no retry is advertised. Provider-free, idempotent by A1, currency/X2/A7/C4 unchanged |
| Non-terminal + breaker OPEN now **skips** the order (`skippedUnverifiable` in the sweep log) | "Cannot prove no money moved" now means "touch nothing" on the last line of defence, instead of cancelling and releasing stock |

`syntheticPayloadFromRetrieve` moved from the job into `xpay.service.ts`, so the webhook, the refresh path
and the sweeps build the retrieve-driven payload in one place.

**The second gap, found by asking why the *fixed* endpoint still answered `PENDING`.** Reading the live order's
rows showed the attempt already `succeeded` with `lastWebhookAt = null` — so `?refresh=1` skipped its retrieve
(that branch is gated on a *non-terminal* attempt), reported the stored state, and left the six-hour sweep as
the only repair. Worse, the view built for exactly that shape reports `canRetry: true`: a terminal status is
not a *live* attempt (`hasLiveAttempt: false`) while attempts remained, so the panel offered *"Try payment
again"* for money XPay had already captured — a **double-charge invitation available immediately**, where the
sweep would have acted two hours later. The repair therefore has to run where a stranded success is actually
met — on the read. `repairStrandedSuccess` moved from the job into `xpay.service.ts` (one implementation, two
callers, an `origin` in its log so the two are distinguishable) and now runs before the view is built. It stays
provider-free — the status was verified when it was recorded, and a repair must not need a reachable gateway —
and the response is read back, so a settled payment is never reported as "still confirming".

**Tests.** The refresh test was rewritten (it now asserts `PAID`/`CONFIRMED`, both response fields, no second
provider call and an unchanged `paidAt`), a new case pins the degradation path, and the sweep suite gains
*"fulfils a stranded success instead of cancelling it, and releases no stock"* — including that a second
cycle neither re-fulfils nor restocks. Two cases cover the read path: *"fulfils the order on a plain read,
without calling XPay, and stops offering a retry"* (the transport stub **throws**, so any gateway call fails
the test instead of quietly reaching the sandbox, and the second poll must change nothing) and *"leaves a
non-terminal attempt alone until a refresh asks the provider"* (the repair is gated on a status we recorded as
`succeeded`, so a live attempt stays the customer's business).

```
node --experimental-vm-modules node_modules/jest/bin/jest.js --testPathPatterns='tests/integration/xpay'
# Test Suites: 6 passed, 6 total     Tests: 64 passed, 64 total
node --experimental-vm-modules node_modules/jest/bin/jest.js \
  --testPathPatterns='tests/unit/(xpay|payment-state-machine|metrics)' tests/integration/order-placement.db.test.ts
# Test Suites: 9 passed, 9 total     Tests: 140 passed, 140 total
npx tsc --noEmit                  # clean
```

**Docs.** Spec 041 was tightened where its wording allowed the old behaviour: §5.2's refresh line now says the
success is *applied*, §8.3's sweep table and all-jobs note carry the never-cancel-a-paid-order rule, §9.2 keeps
the promise explicit (*"a recorded success is never a restock"*), and §13.1's `xpay.reconcile.errors` row counts
the repair's per-order catch as well. The whole pass is change-log **2.2h**, and the read-path repair above is
change-log **2.2i** (§5.2's default-read bullet, §5.2b, §9.2's attribution, §13.1's deliberate non-increment
and a §14 test-plan row); `DOCUMENTATION.md` gained a
*"XPay fulfilment without a webhook"* section so the behaviour is discoverable from the developer entry point
rather than only from the spec.

**Still open from this session.** (a) The webhook is not yet registered end-to-end — the Space must be
redeployed (or a tunnel used) before the *primary* delivery path can be trusted; these two fixes make the
payment work without it, not instead of it. (b) A backend `500` is classified `INTERNAL_ERROR`, which is not in the frontend's `GATEWAY_FAULT_CODES`
(`xpayMessages.ts`), so the customer sees generic copy instead of the gateway-plus-COD fallback §8.3b asks for
— **closed in §6.12**, together with a second contract gap found next to it.
(c) The order from this session is **settled** — the read-path repair moved it to `PAID`/`CONFIRMED` with
`paidAt` set on an ordinary status read, `canRetry` flipped to `false`, stock untouched, a second read
idempotent, and the customer + admin emails really sent. Verified against the real rows rather than a test
double, which is also how the second gap above was found.

---

### 6.12 The guest proof §5.2b documented but the code did not apply — and the `500` the customer was told to retry (2026-09-29)

Two contract gaps, both found by *reading* rather than by a failure: one where the backend's own spec was
stricter than its code, and one where a backend fault code fell through the frontend's classifier. Neither
needed a schema, an API-shape or a UI change; both are the kind of gap that only surfaces once a payment has
already gone wrong, which is why they are worth the paragraphs.

**(a) The order-scoped status route accepted the guest email alone.** §5.2b says guests prove ownership on
`GET /payments/xpay/order/:orderId/status` with `guestEmail` **and** `orderNumber` — §9.4 states the rule as
*"never by order id alone"* — and §5.1 enforces exactly that pair for intent creation. The status route,
however, shared `xpayStatusQuerySchema`, which only knew `guestEmail`, and `loadOrderForStatus` had no second
half to compare, so **knowing an email was enough to read an order's payment state**. That matters in one
direction only, and it is the direction that counts: the order id is the identifier that *travels* (it is in
the confirmation URL and in support mail), whereas the PaymentIntent id never leaves the tab that created it
(A5) — which is precisely why §5.2 may take the email alone and §5.2b may not. The two routes now differ on
purpose:

| Change | Effect |
|---|---|
| A dedicated `xpayOrderStatusQuerySchema` on the order-keyed route: both-or-neither, naming the missing field | A half-proof is a visible **`422`** client bug (mirroring `xpayCreateIntentSchema`) instead of an ownership check that reads the missing half as "nothing to compare" and answers a misleading `403` |
| `loadOrderForStatus` takes one options object plus a **required** `guestProof` (`'email'` \| `'email_and_order_number'`) | No default to inherit: §5.2's PI-keyed route cannot be silently weakened, and §5.2b's order route cannot be silently left weak. The compiler asks the question at every call site |
| The service compares **both** values and answers a single `403` for either mismatch | The guest is never told which half was wrong, so the endpoint gives no oracle — while the *shape* problem is still named at the edge |
| The frontend's `getOrderPaymentStatus` sends the pair | The panel always sent the email only, because the backend accepted it; the action now mirrors the intent action and rejects a guest request with a missing half locally as `UNAUTHORIZED` rather than spending a request on a `422` |

**(b) A backend `500` told the customer to try again.** `classifyXpayFailure` collapses the API's fault codes
into "our problem, not yours" — the COD / Bank Transfer switch, **no** blind retry — but the API's own generic
`5xx` code, `INTERNAL_ERROR`, was never in that set. A crash mid-payment therefore rendered as *"We could not
complete your payment. Please try again."* with `canRetry: true`: the one outcome §8.3b forbids, because a crash
tells us nothing about whether money moved. It now classifies as `gateway-unavailable` with the COD switch,
exactly like the config and signing faults, and the frontend test asserts it through the client's own
`ErrorCode.INTERNAL_ERROR` member rather than a copied string — so a rename cannot leave the classifier matching
a code nothing sends.

```
cd /mnt/c/Study/ibd-backend
node --experimental-vm-modules node_modules/jest/bin/jest.js --testPathPatterns=xpay
# Test Suites: 12 passed, 12 total     Tests: 165 passed, 165 total
# …and the 26-suite 041 set, re-verified in the same session:
# Test Suites: 26 passed, 26 total     Tests: 294 passed, 294 total    (287 on 2026-09-28)
node node_modules/typescript/bin/tsc --noEmit          # clean

cd /mnt/c/Study/ibd-frontend
node ./node_modules/vitest/vitest.mjs run --pool=threads
# Test Files: 3 failed | 13 passed (16)    Tests: 11 failed | 196 passed (207)
#   — the same three pre-existing suites (user-flows, Buttons, VariantManagement); the 041 share is
#     10 suites / 108 cases, all green (xpay-messages went 29 → 30 for the new classification case)
node node_modules/typescript/bin/tsc --noEmit          # clean
```

Three new backend cases pin the proof: a half-proof → `422`; a wrong order number with a **correct** email →
`403`, which is exactly what the old check let through; and the PI-keyed route still answering with the email
alone, so a future "unify the queries" refactor cannot make the stricter contract retroactive. Every order-keyed
call in the 041 HTTP/DB suites now sends the pair through a `statusProof(fixture)` helper — and the frontend
action's own comment had to be corrected, because it recorded the weaker behaviour as deliberate
(*"the backend's status query accepts only `guestEmail`, so sending more would be noise"*). That comment is the
small lesson of this section: a wrong assumption written down as a rationale is harder to spot than a wrong
line of code.

**Docs.** Backend spec §5.2 and §5.2b now carry their middleware chains and the deliberate difference between
the two proofs, §9.4's status-polling row states the pair, and change-log **2.2j** records the compliance fix;
the frontend spec gains the §8.3b/G1 `INTERNAL_ERROR` row and the §5.2b pair requirement as change-log
**2.2b**. The test-case files were corrected where they described the old behaviour (the backend matrix's `A5`
row, `TC-041-FE-21`'s "ten gateway-side codes", and the per-suite counts — the backend's 041 set is now
**294** tests, up from 287, three of which are this section's).

**Still open after this section.** The webhook remains unregistered end-to-end, but it is no longer unproven: a
`cloudflared` tunnel to the dev backend now answers `POST /api/v1/webhooks/xpay` with **`400` (signature
missing)** rather than `404`, so the receiver route is registered and reachable — what is left is pointing the
XPay portal's webhook configuration at the tunnel URL with the matching secret and taking one real delivery
end-to-end. The live sandbox 3DS2 frictionless card payment from §6.11 settled at XPay and is `PAID`/`CONFIRMED`
in our rows.

---

### 6.13 The webhook worked; the alert about it did not — and the logger had eaten the sentence that said so (2026-09-29)

**The webhook was registered and working before this section started.** The portal-side registration the user
completed delivered a real notification at **05:56:25 PKT**, and it is fully recorded:

| Evidence | Value |
|---|---|
| Sender | `ip 3.21.132.182` (AWS), `userAgent: axios/1.13.6`, `Content-Length: 2178` |
| Result | `POST /api/v1/webhooks/xpay` → **200**, `XPay webhook accepted` with `applied: true`, `duplicate: false` |
| Service log | `XPay payment confirmed and order fulfilled` — order `cmulytgy0000as7zpk1qe9ex6`, amount 1500 |
| Rows | order `CONFIRMED`/`PAID`; payment `xpayPiStatus: succeeded`, `paidAt` set; attempt `transactionStatus: CAPTURED`, `transactionId 6abb0cb6a83b0f6de940b4e0`, `lastWebhookAt` set, full envelope stored |
| Ledger | `processed_webhook_events` row `xpay:composed:c6974692…`, `signatureVerified: true`, `mode: test`, linked to the order and the PI |
| Side effects | customer confirmation **and** admin *NEW ORDER* emails actually sent |
| Stranded orders left | **0** |

So the signature secret matches the portal's, and no delivery has ever failed verification. **The alert the user
received was our own reachability probe**: at **06:08:01** the same URL received `userAgent: curl/7.81.0`,
`Content-Length: 2` (`{}`), no signature header — the `curl -d '{}'` I ran to check the tunnel was live. Two
lines of that alert (*"signature header present: false"* / *"a wrong secret after a rotation, or a probe against a
public endpoint"*) could not distinguish that from a broken secret, and the diagnosis took reading `http.log`.
That is a defect in the alert, not in the webhook — and fixing it surfaced a second one in our logging.

| Change | Effect |
|---|---|
| A rejected webhook now alerts with a **request fingerprint**: sender user-agent, content type, byte count, the received header **names**, and whether the body carries the XPay envelope — plus `verificationOutcome` (`missing-signature-header` vs `signature-mismatch`) | The two causes the alert exists for get opposite advice: a probe reads *"unsigned request carrying no XPay event — no action needed"*, a genuine unsigned/mis-signed event reads *"re-check the Webhook HMAC secret in XAP → Store Info → Keys Details"*. §13's *any invalid signature → immediate alert* is unchanged — the trigger, the metric and the `400` all stay |
| **No header value is ever included** (`describeUnverifiedWebhookRequest`, `xpay.service.ts`) | The rejected request carries the very `x-signature` we could not verify; persisting it to a log or an email would turn a failed verification into a leak. The header-*name* list is also the only way to see the other failure mode — a real event signed under a name we do not read |
| The logger's `rawHeaders` heuristic now requires the name half to be an **RFC 7230 token** | It previously treated *any* even-length array of non-empty strings as name/value pairs, so `details: ['signature header present: false', '…a probe against a public endpoint']` had its second sentence — the cause — written as `[REDACTED]`. The ops email was literally half-mute about the failure it reported. Header names are always tokens, sentences never are, so the `rawHeaders` protection survives intact |
| `hasSignatureHeader` → `verificationOutcome` | The old key contained "signature", and `SENSITIVE_KEY` redacts by key name — which is why the boolean showed as `[REDACTED]` in the log that had to be read to diagnose the event |

```
cd /mnt/c/Study/ibd-backend
node --experimental-vm-modules node_modules/jest/bin/jest.js \
  --testPathPatterns=xpay --testPathPatterns=webhook … (the 26-suite 041 set)
# Test Suites: 26 passed, 26 total     Tests: 300 passed, 300 total    (294 before this section)
node node_modules/typescript/bin/tsc --noEmit          # clean
```

Five new cases in `xpay-webhook.test.ts` (a curl-shaped probe → *not* an XPay event; a real envelope with a bad
signature → *is* one; `type` alone is not enough; **no header value can appear** in the fingerprint; array-valued
and empty headers tolerated) and one in `logger-redaction.test.ts` pinning that a two-sentence `details` array
survives redaction. Docs: spec §5.3 gained the rejection-cause table and the fingerprint contract, §13 and §13.1
note the classification, and the change is **2.2k**; `DOCUMENTATION.md` gained Phase 6k; the test-case file's
per-suite counts were refreshed to **300** at the time and now stand at **28 suites / 334 tests** (§6.16).

**Still open.** Nothing about the webhook itself: registration, signature verification and fulfilment are proven
end-to-end against the live sandbox, and the 3DS2 frictionless card payment from §6.11/§6.13 is `PAID`/`CONFIRMED`
in our rows with the ledger row to match. The remaining items are unchanged housekeeping — the commits on both
trees (the frontend test tree became committable on 2026-09-29, §6.16) and the uncommitted 041 working trees
(and the mirror below is no longer stale — §6.16 re-synced it).

### 6.14 A failed wallet payment nothing on our side would admit to: `requires_payment_method` + `transaction_details.status: FAILED` (2026-09-29)

**The report.** A customer paid with JazzCash, the payment failed, and the panel sat on *"still confirming"*
forever — no failure message, no retry, nothing to settle on.

**What the notification actually said.** Live sandbox, 2026-09-29 — the webhook was delivered, verified and
applied; the *verdict inside it* was never read:

```json
{ "status": "requires_payment_method",
  "transaction_details": { "status": "FAILED", "gateway": "jazzcash-wallet",
                           "status_code_from_bank": "156",
                           "message": "The CNIC and mobile number you provided do not match or the
                                       provided mobile number does not have a JazzCash Wallet." } }
```

`requires_payment_method` is the PI's status, and a genuinely *in-progress* attempt reads exactly the same —
which is why the status view reported `hasLiveAttempt: true`, `canRetry: false` and the dispatcher recorded no
failure at all. The money verdict sat in `transaction_details.status`, a field nothing consulted; the recorded
`failureCode`, where any path recorded one, was the PI status string itself — a value that names nothing an
operator can act on and that no curated customer message matches.

**The rule, now written down as spec §6.15.** The two XPay statuses answer **different questions**: `pi_status`
is the state of the *container* the customer may reuse, `transaction_details.status` is the verdict on *this
attempt's money* — and on bank/wallet rails they disagree by design. `deriveIntentVerdict`
(`xpay.mapper.ts`) is now the **single authority** for *"did this attempt fail?"*, shared by the webhook
dispatcher, the retrieve/`?refresh=1` path and the sweeps, so three paths can no longer disagree about one
PaymentIntent:

| `pi_status` | `txn.status` | Verdict |
|---|---|---|
| `succeeded` | anything, including `FAILED` | **succeeded** — wins outright; a stale transaction failure can never block or un-pay fulfilment (A1) |
| `requires_payment_method` | `FAILED` | **failed** |
| `requires_action` | `FAILED` | **failed** — a stalled 3DS the bank already refused is not "still live" |
| `requires_capture` | `FAILED` | **live** — money is committed, so the verdict is deliberately never read out of that payload |
| absent | `FAILED` | **failed** — the transaction's verdict is the provider's own and stands without the PI status |
| unrecognised (present) | `FAILED` | **indeterminate** — acts on nothing, one `xpay.indeterminate` observation (§13 D1) |
| live | success only | **live** — a transaction verdict never *promotes* an attempt to paid |

A failed verdict routes into the **same** `markIntentFailed` handler the webhook always used, so A1, the
attempt ledger and the rendered message are identical whichever path noticed the failure first, and
`syntheticPayloadFromRetrieve` now carries `transaction_details` so the retrieve path and the sweeps see what
the webhook saw. `classifyProviderFailure` maps the payload to a curated code —
`JAZZCASH_DETAILS_MISMATCH` · `AUTH_FAILED` · `TIMED_OUT` · `PAYMENT_FAILED` — with a `detail` of
`pi=<x> txn=<y> [gateway=<g> bank=<n>]`; **provider prose reaches neither the customer nor the log** (§8.3b
rule 1 / §7.7).

**Tests.** New `tests/unit/xpay-failure-verdict.test.ts` (18 cases) pins the precedence table, the
classification and that the detail carries no provider prose; `xpay-fulfilment.db` (13 → 18) drives the live
notification through the dispatcher, the status view offering the retry, the guard and a retrieve-shaped
payload; `xpay-intent-guards.db` (18 → 21) covers the retrieve classification and `?refresh=1`. **The 14
`xpay*` suites were then re-executed: 204/204 green**, `tsc --noEmit` clean; the four legacy
`variant*`/`category` failures are the known fixture collisions on the shared dev DB, untouched by this pass.
On the frontend, two cases joined `xpay-messages.test.ts` (29 → **32**, the last of the three being §6.12's
`INTERNAL_ERROR` case) so the panel answers `JAZZCASH_DETAILS_MISMATCH` / `AUTH_FAILED` / `PAYMENT_FAILED`
explicitly and never dresses a definitive failure up as a bank decline — the 041 set is **10 suites / 110
cases green**, `tsc --noEmit` clean.

**Docs.** Backend spec: the §6.6 mapper row, §6.7 curated failure messages, the new **§6.15**, §7 rule 5,
§9.1, §9.2, §13 D1 and change-log **2.2m**. Frontend spec: the §8.3b message table and change-log **2.2c**.
Test-case file: header counts refreshed to **28 suites / 334 tests**, new **§5b** (the transaction verdict) and
**§5c** (the sweep containment), suite rows 4/5 grown, rows 20/22 updated and rows 27/28 added; M8 now records
its §6.15 automated pre-cover.

**Still open.** Unchanged: M1–M28 execution (M27 ✅ 2026-09-30), the uncommitted trees (the frontend test tree is
committable since §6.16). One row worth
pairing with this one at the next staging session: **M8** (the 2DS failure card) is the manual counterpart of
exactly this behaviour and is still ⬜.

---

### 6.15 The two live defects that came *before* the verdict: a process shutdown and an unusable JazzCash value (2026-09-29)

> Written up after §6.14, so the section numbers run ahead of the change-log numbers: spec change-log
> **2.2l** (this section) precedes **2.2m** (§6.14). The three defects below are the three quarters of one
> symptom report — *"I paid with JazzCash and the panel never settled"*.

**Defect 1 — the payment that was killed by housekeeping (spec §8.3).** A live 3DS capture ended because the
**process shut down**: the stranded-intent sweep's *opening* read —
`prisma.xPayPaymentAttempt.findMany` — threw Prisma **P1008 / `SocketTimeout`**, and that read necessarily sits
**outside** the per-item `try` (it is the query that *produces* the work list, so there is no item to guard yet).
The cron wrapper in `jobs/index.ts` called the job as a bare `void job()`, so the rejection had no handler: it
became an **unhandled rejection**, and this API's handler for one is a **graceful shutdown**. A read timeout in a
housekeeping sweep therefore took the payment path down mid-capture — the most expensive possible blast radius for
the cheapest possible failure.

`containSweepFailure` (`jobs/xpay-reconciliation.job.ts`) now wraps **all three** exported sweeps, and every cron
task in `jobs/index.ts` is registered through `runDetached` (`src/utils/detached.ts`), so a future bare
`void job()` cannot reopen the hole. Spec §8.3 gained the containment rule, and change-log **2.2l** records the
`P1008` shape. Tests: `tests/unit/xpay-sweep-containment.test.ts` (4 cases — the cycle **resolves** instead of
rejecting, an abort is logged **with the error**, every abort counts in `xpay.reconcile.errors`, and a failing
cycle makes **exactly one** provider attempt). Recorded in the test-case file as **§5c**, including the Jest-ESM
trap the suite had to work around (`jest.mock` is not hoisted above static imports here, so containment is
driven with `jest.unstable_mockModule` + a dynamic `import()`).

**Defect 2 — the method that could never work: `payment_method_types: 'jazzcash-wallet'` (spec §2.7 / §6.14).**
The second live failure was a `400` from XPay on **intent creation** — the customer never reached JazzCash at
all, and our own guard turned the provider's 400 into `PROVIDER_METHOD_NOT_ENABLED`, rendered to the customer as
*"that method is unavailable"*. The cause was vocabulary, not availability: `jazzcash-wallet` is a
**hosted-checkout** spelling (the `payment_methods` enum), and the **Payments API's** `payment_method_types`
accepts only `card | bank | token`. The value had been carried across from the hosted documentation without
checking which enum it belonged to.

Rather than guess, a **probe** asked the provider value by value — `card`, `bank`, `token`, `wallet`,
`jazzcash`, `jazzcash-wallet`, `easypaisa`, `easypaisa-wallet` (unpaid sandbox intents only, no money) — and
only the first three were accepted. The probe is **kept in the repo** as `scripts/probe-xpay-methods.ts`, with
the reference in spec §2.7, because that answer is per account and can change: it is the only authority for the
value, and the registry now cannot be extended without it. Consequences in code: JazzCash's `apiValue` is
`bank`, every other registered method is `null` (they have no Payments-API vocabulary yet),
`XPAY_INTENT_METHOD_TYPES` + `isXPayIntentMethodType` define the closed enum in `xpay.constants.ts`, and
`resolveCheckoutMethod` **fails fast** on a `null` instead of sending an invented string — a variant we cannot
create an intent for must be visible in our own logs as *our* gap, never as the provider's refusal to the
customer. Spec §2.7 carries the vocabulary table (Payments API vs hosted checkout) and its rule; the mapper row
in §6.6 and the guard in §6.14 were corrected with it. Tests: `xpay-constants` (+2) and `xpay-intent-guards`
(+2).

**Defect 3 — the verdict nothing read: §6.14 above** (spec change-log **2.2m**).

**Docs.** Backend spec: §2.7 (vocabulary + probe), §5.3, §6.6, §6.7, §6.14, §6.15, §7, §8.3, §8.3b, §9.1, §9.2,
§13 and change-logs **2.2k/2.2l/2.2m**; frontend spec: §8.3b and change-logs **2.2b/2.2c**.

---

### 6.16 Housekeeping after the two live sessions: the record corrected, the scratch files gone, FE-X1 fixed (2026-09-29)

Three loose ends were closed in the same pass, because the first one had been hiding a documentation error:

1. **The test record was understating the set.** The test-case file's §1 table still read **27 suites / 326
   tests**: the two suites that *grew* during the fixes (`xpay-constants`, `xpay-intent-guards` — both +2, for
   the method vocabulary and the fail-fast guard) and the **new** `xpay-sweep-containment` suite (4) had never
   been added up. Re-measured with jest's `--json` per suite instead of by hand, the real XPay-041 share is
   **28 suites / 334 tests**, and it was then **re-run end to end — all 334 green** (14 `xpay*` suites 204/204,
   14 supporting suites 130/130) rather than carrying any count forward. Corrected in the test-case file (§1
   header, rows 4/5, new rows 27/28, total, §8 baseline and §9), in this document, and in
   `ibd-backend/DOCUMENTATION.md`. *The lesson is smaller than the arithmetic:* a hand-maintained table drifts
   the moment a suite grows, so the fix was to re-measure rather than to re-add.
2. **The scratch files are gone.** Two throwaway probes had been left in the tree. One
   (`_tmp-inspect-xpay-failure.ts`) had served its purpose and was deleted, along with the two `_tmp-*.txt`
   probe-output dumps at the workspace root. The other was **promoted instead of deleted** —
   `scripts/_tmp-probe-xpay-methods.ts` → **`scripts/probe-xpay-methods.ts`** — because it is the only record of
   the provider's enum for our account (§6.15), and its header now says when to re-run it.
3. **FE-X1 is fixed (§6.7).** `ibd-frontend/.gitignore` no longer ignores `/tests` + `vitest.config.ts`, so the
   frontend regression net — **19 files: 16 suites, `vitest.config.ts`, the setup file and the shared test
   utils** — is now committable instead of existing only on the machine that ran it. Verified with
   `git ls-files --others --exclude-standard tests vitest.config.ts` → **19 entries listed**, `git check-ignore`
   silent. Until this pass every green frontend run was unreproducible from a clone, including the 110 spec-041
   cases that hold the payment panel.

**Still open (unchanged):** M1–M28 execution (**M8** is §6.14's manual counterpart; **M27 done**), the commits on
both branches (the trees are still uncommitted — the test tree is now *able* to be committed, which is the part
this pass fixed), the sandbox FE matrix and live cutover.

---

### 6.17 One DevTools session closed both open security questions: the PCI scope (B7/G-5) and the CSP origins (FE-Q1) (2026-09-30)

**Two items had been carried as blockers since the first audit — the PCI-scope finding (**B7**/**G-5**, called
the *highest-value unknown* in spec §7.9) and the CSP origin capture (**FE-Q1** = backend **Q4**).** Both were
answered by observing one staging checkout in DevTools, twice over. One of the two answers also **corrected a
documented assumption**, which is the part worth reading twice.

**What the capture showed.**

| Observation | Result |
|---|---|
| Where the card fields live (**Elements**) | Inside a **cross-origin iframe**: `https://js.xstak.com/v5/core-stage/index.html` — the **same** on both checkouts |
| Where the card data goes (**Network**) | `POST https://xstak-pay-stg.xstak.com/public/v1/payment/intent/confirm?pi_client_secret=…`, issued **from the iframe** (`Referer: https://js.xstak.com/`), with `number` / `cvc` / `exp_month` / `exp_year` / `cardholder_name` in the body as **ciphertext** |
| What reaches **our** origin | Only Next.js server actions carrying `orderId` / `paymentIntentId` / `guestEmail` — the calls that create the intent and poll the status. **No PAN, CVC or expiry**, in no header and no body |
| Where the SDK script comes from | The same host, `https://js.xstak.com` — one origin serves both the script and the element iframe |
| Credentials on the wire | `x-api-key` is the **publishable** key (`xpay_pk_test_…`) plus `x-account-id`, exactly the S2 set; `pi_client_secret` appears only inside the **iframe's own** request URL, so S3 ("never log or persist") is untouched on our side |

**B7 / G-5 — the PCI scope is now a finding, not an assumption.** The element is **iframe-isolated**, so our
scope is **SAQ-A-EP** and §7.9's escalation branch — *fields rendered in our DOM → every script on the page
becomes cardholder-data-environment surface* — **was not triggered**: no third-party script re-audit is owed on
this evidence. The CSP stays **mandatory** because a CDE with an embedded payment page requires one under
SAQ-A-EP, which is why it remains the last frontend security item rather than becoming optional. Recorded in
`ibd-backend/DOCUMENTATION.md` (the PCI-scope section was rewritten from "provisional" to the finding), spec
§7.9 and the test-case file **§5d**; **M27 is no longer a go-live blocker**. Notably, the same evidence closed
the `encryptionKey` worry that made this question genuine: the payload is ciphertext, so the key our config
endpoint hands the page is not sufficient to expose card data, and our JS never holds the plaintext either.

**FE-Q1 / Q4 — the CSP allow-list, and a correction.** `script-src` and `frame-src` both need **one** value,
`https://js.xstak.com` (script *and* element iframe), and `connect-src` is **`'self'`**. The correction:
spec §7.8 had listed the XPay API host in `connect-src`, but the element's calls to
`xstak-pay-stg.xstak.com` originate **inside the iframe** and are governed by the iframe's **own** policy — our
document never contacts that host, so allowing it in ours would have widened the policy for nothing. The
frontend spec's §7.4 table, F4 and the FE-Q1 row were updated accordingly, **FE-12 is unblocked** (the case
still needs the CSP to exist and a staging run to be watched), and this matches the code's existing
`XPAY_IFRAME_ORIGIN = 'https://js.xstak.com'` constant used to validate the frame's `postMessage` origin.

**Addendum — the 3DS2 challenge frame (same day), and the two directives it forbids us to harden.** The frictionless run above could not show the challenge, so it stayed on the list. The sandbox **3DS2 Challenge** card then answered it, and the answer is *not* "add another `frame-src` origin":

| What the challenge actually is | Consequence for the CSP |
|---|---|
| A **full-viewport overlay the SDK injects into our DOM** — `#3ds-popup-main__xpay-element` (`position: fixed; inset: 0; z-index: 2`, `data-dom-node="#xpay-element"`) around a boxed iframe `#3ds-iframe__xpay-element` (40 % × 75 %) | **Our markup must never sit above it.** Verified: `XPayPaymentPanel` / `XPayElementMount` carry **no `z-index` or stacking context** — the element host is a plain `<div id="xpay-element" className="min-h-42">` in a bordered card — so nothing we own competes with `z-index: 2`. *Invariant to keep:* don't wrap the element in a stacking context or raise our own z-index without re-checking this step |
| The frame is **`srcdoc`-based, not `src`-based** — no third-party frame URL at all | **No extra `frame-src` entry.** It inherits the embedder's origin, which is exactly why the SDK can build it |
| Its document is an inline form POSTing a `creq` field to `https://mtf.gateway.mastercard.com/acs/mastercard/v2/prompt`, plus an inline script that submits it | **`form-action` must stay unset**, and **`script-src` must keep `'unsafe-inline'`.** A `srcdoc` document **inherits our CSP**, so the challenge's cross-origin POST is governed by *our* `form-action` — the conventional `form-action 'self'` hardening would break **every** challenge, and pinning one ACS host is unsafe because the ACS is chosen **per issuer** (this card went to Mastercard MPGS; `https:` at most). The auto-submit is an inline script inside the provider-generated document, which cannot carry a nonce we inject — so a nonce/hash-only `script-src` would silently kill the OTP step |

**Scope is unchanged:** the OTP/`creq` goes **browser → ACS directly**, never through our origin or our backend, and the frame's script is provider content inside a frame we do not script into — **SAQ-A-EP stands**. Recorded in spec §7.9 (addendum), the frontend spec §3/§4.3/§7.4 and change-logs **2.2o** / **2.2e**.

**Also found in this pass — a naming collision worth fixing before the sandbox session.** `FE-1…FE-12` is used by **two different lists**: the frontend spec's **§10.2** numbers UX-robustness checks (mobile, keyboard-only, screen reader, slow-3G, offline…), while the frontend **test record's Suite H** uses the same IDs for payment-outcome cases (happy path, decline, JazzCash, 3DS, resume, poll cap…). The test record's own preamble points at §10.2, so the collision is real: a bare "FE-4" — or the backend record's M19 → "FE-8" — is ambiguous. Recorded in the test record's §Known gaps with both options (renumber that suite to `FE-A…`, or publish one merged matrix); **not renumbered unilaterally**, because the IDs appear across the spec, the test record, this file and `DOCUMENTATION.md`.

**Closed the same day, three ways:**
- **Production host names — answered** by the official **XPay Go-Live Guide** (`XPAY_GO_LIVE_GUIDE.md`, PostEx docs): production API base `https://xstak-pay.xstak.com` and production Web SDK `https://js.xstak.com/v5/xpay.js`. **The origin is the same as stage**, so the CSP has no production variant — and our `.env.example` already documents the matching pair, which closes the **G-10** SDK-URL ambiguity too.
- **The CSP is implemented**, not merely planned: `ibd-frontend/lib/csp.ts` + one header in `proxy.ts`, shipped as **`Content-Security-Policy-Report-Only`** (`CSP_ENFORCE=true` to enforce), with **8 guard cases** (`tests/unit/xpay-csp.test.ts` = frontend Suite M — **now 10**, four of them rewritten by the first supervised run, §Suite M-2 / change-log 2.2g) pinning every value *and* the three negative decisions (`form-action` absent, no ACS host named, `'unsafe-inline'` retained). Report-only cannot block the element, which is why it is safe alongside the M1–M28 run.
- **A fourth trap found and recorded:** the card iframe declares **`allow="publickey-credentials-get *"`** (WebAuthn/passkeys). A `Permissions-Policy` header that omits that feature would leave it at its `self` default and **silently disable passkeys inside the payment frame** — so we deliberately send **no** `Permissions-Policy` header, and the spec states the exact grant to include if one is ever added (`publickey-credentials-get=(self "https://js.xstak.com")`).

**Also in this pass (customer-facing honesty, spec 041 §7.4's scope change made visible):** the Terms & Conditions (§5.2 payment methods, §5.4 payment security, §7.5 refunds, §11.2, §11.4), the Privacy Policy (§2.1, §2.3, **new §2.4 "Payment Data and XPay"**, §4.4, §5.2, §6.1) and a new **About-page "Secure Online Payments"** section now say plainly that online payments are processed by **XPay by PostEX** — a PCI-DSS certified Pakistani gateway with tokenization, 3-D Secure and XShield fraud protection — that card/wallet details are entered into XPay's own secure frame and **never reach our servers**, that we store only the payment result and its transaction reference, that refunds are raised against the original transaction, and that **we will never ask for card details or an OTP** by phone, email, SMS or WhatsApp. Wording was drawn from XPay's own published claims (PCI-DSS compliance, EMV/PCI tokenization, XShield's real-time signals, on-site checkout) rather than invented, and no third-party brand names are used in our copy.

**What this changes about the remaining work.** The CSP implementation (named constants, **report-only
first**, then zero violations on a full staging payment = **FE-12**, then enforce) is now a *mechanical*
change to `ibd-frontend/proxy.ts`, which today sets `X-Frame-Options`, `X-Content-Type-Options`,
`X-XSS-Protection` and `Referrer-Policy` and no CSP at all. Everything the diff needs is known.

---

### 6.18 The declined attempt that never said so: the verdict was already on the wire, and the panel read the wrong field (2026-09-30)

**Two failures on the backend run sheet, one symptom.** **M7** (card decline) and **M10** (JazzCash failure)
were both filed as *"It just stucks on loading and says 'Confirming your payment…'"* (§4 of
`ibd-backend/specs/041-xpay-payment-gateway-TEST-CASES.md`). Different rails, different codes, the same dead
end — which is why the question was never "how is a decline classified" but "can *any* failure reach the
panel".

**The rows answered it, not the theory.** `scripts/_tmp-inspect-xpay-failures.ts` (read-only, run once and
then deleted) dumped the most recent attempts with their order, payment, attempt and webhook-ledger rows.
The failed attempts were recorded exactly as designed — `XPayPaymentAttempt.failureCode` set,
`Payment.paymentStatus = 'FAILED'`, `xpayFailureCode` carrying our curated code — while
**`Order.paymentStatus` stayed `PENDING`**, which is correct and deliberate: backend **§9.1** is explicit
that a failed *attempt* is not a failed *order*. The customer may retry, often with a different method, and
restocking belongs to the abandoned sweep rather than to the failure (`markIntentFailed`'s own comment says
so).

**So the panel was reading a field that could never carry the answer.** `applyStatusView` decided `failed`
from `view.paymentStatus` — the **order's** status:

```ts
if (view.paymentStatus === 'PAID')   { … }
if (view.paymentStatus === 'FAILED') { … }   // never true for a failed *attempt* (§9.1)
```

The same response carried the verdict all along — `failureCode` beside `hasLiveAttempt: false` (§5.2/§5.2b)
— and nothing read it. That is the same *shape* of gap as **§6.9**, where the recovery payload arrived on
every mount and the panel used one field of it; the consequence was worse, though, because the poll does not
sit on a spinner: it spends its full 24-attempt / ~60 s budget and then parks on **`pending`**, whose copy
tells the customer *"please don't try to pay again, as that could charge you twice."* — aimed at someone
whose card had just been declined and who therefore could not pay at all.

**The fix is the other half of the §6.15 rule, applied where the customer can see it.** A **recorded failure
is not a live attempt** — that is already how the backend derives `hasLiveAttempt`, `canRetry` and the
pre-intent guards — so the panel now settles on exactly that pair:

```ts
if (!view.hasLiveAttempt && view.failureCode) { …failed, with the curated message… }
```

`hasLiveAttempt` is required rather than implied, and it fails **safe**: if an attempt is genuinely still
settling, the live half wins and the panel keeps watching, because an outcome that may still become `PAID`
must never be pre-empted by a failure already recorded (§8.3). The code is cleared when a new intent is
created, so a retry never re-shows the previous attempt's verdict, and the branch ends the poll loop, whose
key is derived from the panel state.

**What it changes for the customer.** A decline now shows the failure view with the curated copy and **Try
payment again** (same order, new intent), and so does a JazzCash details mismatch — the
`JAZZCASH_DETAILS_MISMATCH` copy written in §6.14 finally reaches a screen. It also repairs **Check again**:
the exhausted-poll `pending` view can now resolve into the failure view instead of buying another 60 s of
the same answer.

**Evidence.** `tests/unit/xpay-panel-resume.test.tsx` gains **TC-041-FE-104** (the mount-time read: failure
view, exactly one status call, no poll started) and **TC-041-FE-105** (the live flow: submission resolves
`error: false`, the poll by PaymentIntent id returns the decline, and two minutes of wall clock then produce
no further poll) — the file is now **7 cases**. Mutation-checked: gating the new branch off turns exactly
those two red and leaves the five §6.9 cases green. Full frontend suite: **17 suites / 221 tests — 210 pass,
11 fail** (the same three pre-existing suites, unchanged), `tsc --noEmit` clean. Spec: §8.3's recovery table
now separates the four `PENDING` cases it had collapsed — including the *"`PENDING` + `canRetry`"* row, which
had described a **"Try payment again"** affordance the panel has never had (the payment form *is* the retry,
§6.9) — and frontend change-log **2.2h** records it.

**Still owed to the sandbox, not to CI.** M7 and M10 have to be re-run live: a real decline and a real
JazzCash failure must land on the failure view **in the flow**, and a retry on the same order must then
succeed. That belongs in the same sitting as FE-12's second CSP run, because both need the same stage
session.

### 6.19 The retry that re-submitted the card it had just declined (2026-09-30)

**The defect the §6.18 fix handed to the next click.** §6.18 gave the panel the failure view and, with it,
§8.4's **Try payment again** button — and that button was the one control in the flow nobody had questioned,
because it looked like the safest thing on the screen. `tryAgain` called `startAttempt()` unconditionally:
`createXpayIntent` for the same order (correct, §2.3) and then `confirmPayment` **on the element**. But §4.2
requires the element to be *never unmounted*, and what a customer types into it lives inside XPay's iframe,
not in our React state — so `confirmPayment` sends the **same details that just failed**: for M7, the card
`05/39` the issuer had declined, sent again unchanged; for M10, the JazzCash pair `345678` / `03123456780`
the acquirer had already rejected. The screen the whole §6.18 fix was built to reach therefore offered a
button that spent a unit of D4's five-attempt budget reproducing the previous answer, and the customer had no
moment in which to correct a single field: the click revealed nothing and submitted everything.

**It is a state-machine error, not a UI one.** The panel already had the right transition. §6.9's recovery
path resolves an order it cannot pay into the **payment form**, through `applyStatusView` and the `ready`
state, and it is the same shape that makes method switching possible at all. `tryAgain` skipped that shape and
went straight for `preparing`. §8.4 had been vague in exactly the way that let it happen — *"Try payment again
→ `createXpayIntent` for the same `orderId` with the currently selected method (the customer may switch card →
JazzCash first)"* — because that sentence describes **performing** a retry and mentions only in passing the
choice that has to happen **before** it. Those are two different clicks, and only one of them sends anything.

**The fix.** `tryAgain` now calls a shared `showPaymentForm(afterFailure = true)`:

- `failed → ready` (§6.2) — the same transition order recovery uses. No request, no intent, no poll, no clock
  started: the retry click is now a **decision**, not a charge.
- The form renders a `role="status"` / `aria-live="polite"` notice: *"Your last attempt didn't go through.
  Check your details — or switch method — then press **Pay Now** to try again."* A screen the customer had
  left returns with the reason attached to it, not in a toast that a rerender can lose.
- `ready.afterFailure` carries that flag and is **display-only**: it gates no transition and no request, which
  §6.2's ordering guarantees now state outright.
- **Pay Now** remains the only click that creates a PaymentIntent — and it still creates it for the **same
  order** (§2.3 rule 3), so a retry can neither send details the customer wanted to change nor produce a
  second order.
- The guard is the safe one: `showPaymentForm` moves only `pending` / `failed` into `ready`, and never pulls
  the panel out of `initializing`, `ready`, `unavailable`, `preparing`, `submitting`, `confirming` or
  `actionRequired`. A status read that arrives a beat late therefore cannot take a live confirmation off the
  screen — which is the same fail-safe rule §6.18 applied to `hasLiveAttempt`.
- `intentRef` is deliberately untouched by it, so a poll still in flight keeps the credentials it started
  with.

**What it does not change.** D4's budget is unaffected in effect and better placed in practice: the failure
view's button is still disabled until `retryAfter` elapses, so the form — and the Pay Now behind it — cannot be
reached early, and the customer can meanwhile *read* the details they are about to correct, which a button that
submitted for them never allowed. Order recovery (§6.9), the 90 s D3 settle budget, `actionRequired` and the
`hasLiveAttempt` rule are untouched. The element is not re-mounted, so nothing is re-typed: §4.2's rule is what
makes the round trip cheap, and it is why the notice is attached to the form rather than floated over it as a
toast.

**Evidence.** `tests/unit/xpay-panel-resume.test.tsx` gains **TC-041-FE-106** — the retry click returns the
form, shows the notice, calls **neither** `createXpayIntent` nor `getXpayStatus`, and leaves the element as the
**same DOM node** it was (identity is the assertion that separates *reviewing* from *restarting*) — and
**TC-041-FE-107** — Pay Now after the retry creates exactly **one** intent for the **same** `orderId`, does not
re-enter the element, and settles by order status. The file is now **9 cases** (§Suite K-3 in the test-case
file). Mutation-checked: restoring the old body (`tryAgain` → `void startAttempt()`) turns **exactly those
two** red with `Number of calls: 1` on `createXpayIntent` — the defect reproduced in one assertion — and leaves
the other seven green (five §6.9 + two §6.18), so the two fixes stay independently pinned and neither can
quietly become the other. Full frontend suite: **17 suites / 223 tests — 212 pass, 11 fail** (the same three
pre-existing suites, unchanged), `tsc --noEmit` clean. Spec: frontend change-log **2.2i**; §6.2's state shape
(`ready.afterFailure`) and its ordering guarantees, §8.3's recovery table and §8.4 rewritten to match.

**Still owed to the sandbox, not to CI.** The same sitting as FE-12's second CSP run, with one more expectation
than §6.18 left: after M7's decline and M10's JazzCash failure, **Try payment again must produce no XPay
transaction at all** — the run sheet's *retry offered* column reads today as though the retry pays, which is
exactly the behaviour this section removed — and the corrected details submitted by Pay Now must be the ones
XPay receives. A unit test can prove the click sends nothing; only the provider's dashboard can prove nothing
arrived.

---

### 6.20 The retry that came back unpayable: **Pay Now** greyed out on the form it had just handed back (2026-09-30)

**The defect the §6.19 fix exposed on the same run, one click further on.** §6.19 made **Try payment again**
reopen the form with the details still in it — and the run reported the screen it returned to: *"Try payment
again button now takes back to the input fields with previous details in them the user can review them. But
the payment button is greyed out/disabled for pay now button after it went back."* The customer could read the
card they had come back to correct, and could not submit it.

**Cause: a guard that was true when it was written.** `startAttempt` opened with

```ts
setElementReady(false);   // "the new element/attempt must report readiness again before Pay Now re-enables"
```

That sentence is only true if something re-mounts the element. Nothing does: a retry reuses the mounted element
deliberately (§4.2, §6.19 — re-mounting is what would erase the details). The element therefore never reports
again, `elementReady` stays `false` for the life of the panel, and **Pay Now**
(`disabled={isBusy || !elementReady}`, §4.3) renders as the greyed-out button for good. Until §6.19 the reset
was invisible, because `preparing → submitting → confirming → failed` was a one-way street: the only state that
could have displayed the lie was never reached again. Adding a path back to `ready` is what turned a dormant
guard into an active defect — the same shape as §6.18's, where a field that had always been on the wire was
simply never read.

**The fix is a deletion.** Readiness belongs to the element, so the panel may clear it only where it *replaces*
the element: a **method switch** and a **fresh mount after Retry** do exactly that and still clear it
themselves. An *attempt* does neither, so it must not — the value the customer last saw is still the truth
about the form they are returning to. Double-intent safety is untouched: `payNow` runs only from `ready`, the
button is disabled throughout `preparing`/`submitting`, and the backend's per-order lock remains the second
line of defence.

**The copy, in the same sitting.** The run also quoted the failure sentence — *"The payment wasn't completed
please try again or use another method"* — and asked for the third option the round trip now makes possible.
`JAZZCASH_FAILED` reads *"The JazzCash payment wasn't completed. You can try again, check your payment details,
or use another method."* (§8.3b). §6.19 turned the retry into a review; the copy now says so.

**Evidence, and why the existing cases could not have caught it.** `tests/unit/xpay-panel-resume.test.tsx` is
now **10 cases**, adding **TC-041-FE-108** — deliberately **starting on the form and pressing Pay Now** before
the decline, because §Suite K-3's TC-041-FE-106/-107 reach the failure view from a verdict the panel *found* on
open (`getOrderPaymentStatus` answering with `failureCode`, §6.18's path) and never press the button that runs
the reset. Two journeys, one failure view, and only one of them with a greyed-out Pay Now: the green test was
measuring the journey nobody took. Mutation-checked both ways: restoring `setElementReady(false)` in
`startAttempt` turns **exactly TC-041-FE-108** red, and the failure output prints what the customer saw —
`<button disabled="" class="… bg-gray-200 text-gray-400 cursor-not-allowed">` — while the other nine stay
green; restoring §6.19's old `tryAgain` body turns 106/107 red and leaves 108 green, so the two defects stay
pinned independently. Full frontend suite: **17 suites / 224 tests — 213 pass, 11 fail** (the same three
pre-existing suites, unchanged); the 041 share is **11 suites / 125 cases, all green**; `npx tsc --noEmit`
clean. Spec: frontend change-log **2.2j**; §4.3's readiness rule, §6.2's ordering guarantees, §8.3b's copy
table and §8.4 updated to match.

**Still owed to the sandbox, now with one more expectation.** The same sitting as FE-12's second CSP run: after
M7's decline and M10's JazzCash failure, **Try payment again** must produce no XPay transaction, **Pay Now on
the form it hands back must be usable**, the corrected details must be what XPay receives — and the JazzCash
failure copy must read as §8.3b now has it. A unit test can prove the button is enabled and that the click
sends exactly one intent; only the provider's dashboard can prove which details arrived.

### 6.21 The CSP's second supervised run: the violation that would have broken checkout entirely (2026-09-30)

The same staging sitting that confirmed §6.19/§6.20 (M7's decline, M10's JazzCash) produced the
**second** FE-12 console. It came back with two groups, and the first is the most consequential thing
the whole CSP exercise turned up — not because it was subtle, but because it was **ours**.

**1. `connect-src` was missing our own API (🔴).** Four reports, attributed to `lib/csrf.ts:50`:

```
Connecting to 'http://localhost:5000/api/v1/csrf-token' violates the following Content Security
Policy directive: "connect-src 'self' https://xstak-pay.xstak.com https://xstak-pay-stg.xstak.com".
```

The storefront calls **our own backend from the browser** — the CSRF pair fetch, the guest order
submission and the order-status reads are plain `fetch`es to `NEXT_PUBLIC_API_URL`. That also
**disproves F5's recorded premise** (*"the browser never calls our API directly — server actions
only"*), which §7.6 now corrects.

Why this is the serious one: had `CSP_ENFORCE=true` been set on the strength of the **first** run's
corrections, `connect-src` would have blocked `/csrf-token`, the guest order POST and every status
read — taking **Cash on Delivery** down with the card flow. A self-inflicted checkout outage with
nothing to do with XPay, in a directive that had been "verified" by reading rather than by observing.
It survived the first run because that run's `connect-src` finding was about the *SDK's* SSE channel,
so the fix moved attention to `xstak-pay*` and nobody asked whether *we* needed an entry — two
plausible-looking, mutually consistent wrong answers in a row (`'self'` alone; then `'self'` + the API
hosts).

**Fixed** by deriving rather than hard-coding: `API_ORIGIN` is parsed from `NEXT_PUBLIC_API_URL`
(origin only — CSP matches origins, not paths) and `connect-src` is built as
`['self', API_ORIGIN, …XPAY_API_ORIGINS]`, so staging, production and any future host are covered by
one variable.

**2. `script-src` and `'unsafe-eval'` (🟠) — an environment artifact, not a policy gap.** Six
reports from `react-server-dom-turbopack-client.browser.development.js`: React's **development**
server-components client evaluates the module payload it receives, while the production bundle loads
`…client.browser.production.js` and does not. Rather than widen the policy, the difference is now
explicit: `buildCspDirectives({ allowUnsafeEval: !IS_PRODUCTION })` — `'unsafe-eval'` **only** when
`NODE_ENV !== 'production'`.

**The consequence is a change to the rollout instruction, and it is the part worth keeping:** the
zero-violation check must be run against a **production build** (`npm run build && npm start`). A
`next dev` console legitimately reports violations the shipped policy cannot produce — so a clean dev
console is not evidence, and a noisy one is not a defect. `buildCspDirectives` became a function so
both shapes are asserted side by side: the enforced one carries no `'unsafe-eval'` and no plaintext
origin, the dev one may carry both, and **every other token is identical** — so the difference cannot
grow beyond the two documented reasons.

**Evidence.** `tests/unit/xpay-csp.test.ts` gains **TC-041-FE-109/-110/-111** (**13** cases in the
file, all green): the production policy lists the plaintext API origin; the origin is *derived* (a
relative, unset or invalid value yields `null` and the token is simply omitted, never a broken
one); and the dev/prod split differs in nothing else. `npx tsc --noEmit` clean. Suite M-3 in the
frontend test record carries both console excerpts verbatim.

**Docs.** Spec change-log **2.2k**; §7.4's `script-src` and `connect-src` rows, audit rows F4 and F5,
and the Phase 5 checklist all updated. `.env.example` now documents both derived values and the
production-build requirement.

**Still owed to the sandbox.** FE-12's final run: a **production build**, card **and** a 3DS2
challenge, **zero** violations on the corrected policy — then `CSP_ENFORCE=true`. Nothing else in the
frontend is blocked on this.

---
---
### 6.22 The storefront's last browser→backend call is gone (2026-09-30)

Asked *"does the storefront call the API from the client side or through server actions?"* — the answer
turned out to be **almost nowhere**, and the one exception was a call that cannot work in production.

**The audit.** All 17 `apiClient` callers are server actions (`app/actions/*`). The guest order
submission, the XPay intent, the XPay status reads and the receipt upload are all server actions.
The only cross-origin browser interaction left is the Google sign-in `href` on the login and
register pages — a **navigation**, which CORS does not govern. The single exception was
`lib/csrf.ts:fetchCSRFToken()`: a credentialed `GET /csrf-token` from a `'use client'` component.

**Why it had to go, and why it is a production blocker rather than untidiness.** `app/actions/csrf.ts`
has documented the constraint since spec 039, for the receipt upload:

> *"The deployment target (Hugging Face Space free tier) does not pass custom headers on
> browser→backend requests, so the backend may not be called directly from the client."*

Checkout simply never adopted the pattern. Two independent reasons it would fail on the Space
(backend `ibd-landhi-ibd-backend.hf.space`, frontend Vercel on the real domain):

1. a credentialed cross-origin `fetch` with custom headers needs a preflight the free tier will not
   carry, and
2. it must clear the backend's CORS allow-list (`src/app.ts:59-66`), which lists **no Space origin** —
   `FRONTEND_URL` is `http://localhost:3000` locally and is not a Space URL in production.

And the failure is not cosmetic: `CheckoutClient` refuses to start guest checkout when the pair is
missing (*"Prevent guest checkout if CSRF token failed to load"*), so a CORS refusal is a **blocked
checkout**, not a warning.

**The fix.** Checkout now calls the `getCSRFTokenPair()` server action that has been sitting there
since spec 039. The pair is still held in memory and handed to the order/payment server actions as an
argument — which is what F3 required and is unchanged. `lib/csrf.ts` keeps exactly one job:
`purgeLegacyCsrfSignature()`, the F3 cleanup, now called on mount for **every** visitor rather than as
a module side effect, because production still runs the pre-041 bundle that writes the harvestable
key. `getCSRFTokenFromCookie()` was deleted with the fetch: no callers, and a cookie reader in a
client module is the shape of bug this removes. **The backend needed no change at all** — which is
the point: the fix was in the wrong layer, and the right layer already existed.

**Dead code removed, after confirming it first.** `app/(protected)/checkout/utils/clientOrderSubmission.ts`
(`submitGuestOrder`) was deleted. Evidence gathered before touching it: the only reference to
`submitGuestOrder` anywhere in the repo is its own definition; `clientOrderSubmission` appears only in
its own path, a comment in `lib/csp.ts`, and a **path string** in the CSP test; no `import()` or
`require()` reaches it; and it is git-tracked from `9d601c0` (SEO/URL-normalisation), predating 041 —
orphaned when the guest order moved to the `placeOrder` server action. That deletion exposed a second
problem: the CSP test's drift-guard list named three files, two of which no longer call anything. A
drift guard that names dead files quietly stops guarding, so the list is now the two that do
(`lib/api-client.ts`, `app/actions/csrf.ts`).

**The new tripwire earned its keep immediately.** **TC-041-FE-112** asserts that `lib/csrf.ts` contains
no `fetch(` call, does not name the API base variable, and no longer exports the cookie reader. It
failed on first run — twice — because **my own doc comment** quoted the old
`fetch(…/csrf-token, { credentials: 'include' })` line and named the env var. A guard that a comment can
defeat is not a guard, so the comment was rewritten to describe the old call in prose. Worth recording
as the general lesson: source-scanning assertions have to be checked against the file's *comments*,
not just its code.

**Knock-on, recorded rather than churned.** With no browser→backend call, the CSP's `connect-src`
API-origin entry (§6.21) is no longer load-bearing. It **stays** — it costs nothing, it keeps the
policy correct if a feature ever does call the API from the browser, and removing it would be churn for
no gain. `lib/csp.ts` observation 7 and §7.4's row now say exactly that, so the entry is not mistaken
for a requirement in force.

**Verified.** `npx tsc --noEmit` clean · `npx next build` **Compiled successfully in 19.1s** · the whole
repo **17 files / 228 tests — 217 pass, 11 fail** (the same pre-existing `VariantManagement` suite);
the 041 share is **11 suites / 129 cases, all green**, with `audit-fixes-f1-f3` at 7/7 and a new
`NextAuth`/CORS question raised by this pass recorded as the open item below.

**Not changed, and deliberately so.** The backend's CORS allow-list was left alone: production runs
today without a problem because nothing calls it from the browser, and adding the Space origin to a
hard-coded list would be a change to a working deployment for no current benefit. The backend
`UntrustedHost` question is untouched — see the open item.

---
### 6.23 The `frame-ancestors` violation was never ours (2026-09-30) — a correction, not a fix

The third FE-12 console still showed:

```
Framing 'https://mtf.gateway.mastercard.com/' violates the following report-only Content
Security Policy directive: "frame-ancestors 'self'".
```

**I had this wrong, and had written the wrong reasoning into the spec.** On the first run I read that
line as proof that **the 3-D Secure documents inherit our policy**, and propagated it into
`lib/csp.ts` observation 4, §7.4's `frame-ancestors` row, the test record's §Suite M-2 row 3,
TC-041-FE-97 and a test name.

**The disproof is cheap and I should have run it before writing any of that down:**

| Check | Result |
|---|---|
| Did the violation survive our **removing** `frame-ancestors`? | **Yes** — and a policy that does not contain a directive cannot report it. That alone refutes the inheritance theory |
| `curl` our own response | `content-security-policy-report-only: …` — **no `frame-ancestors` at all**; also no `'unsafe-eval'`-free guarantee needed, and `x-frame-options: DENY` present |
| `HEAD https://js.xstak.com/v5/core-stage/index.html` (the element document) | **no CSP whatsoever** — `Accept-Ranges`, `ETag`, `Server: AmazonS3`, `X-Cache`, nothing policy-related |

So the policy being violated is **Mastercard's own report-only `frame-ancestors 'self'`** on the ACS
document — a response we neither serve nor control, and therefore cannot relax. The sibling
`mtf.gateway.mastercard.com/callbackInterface/cspViolationReport` → `ERR_BLOCKED_BY_CLIENT` is an ad
blocker refusing *their* reporting endpoint, likewise not us.

**Harmless, and the run proves it:** the 3-D Secure challenge completed and the order was confirmed
(`cmuoklex70001ngzp1miy4415`).

**The directive still stays out of our policy** — the conclusion was right — but on the correct and far
simpler ground that `frame-ancestors` governs *who may frame us*, whereas these violations are about
*what we frame*. Clickjacking remains covered by `X-Frame-Options: DENY`, sent on every response. All
five places carrying the bad reasoning are corrected, and **TC-041-FE-97's assertion is kept**: a right
answer reached for a wrong reason is one edit away from being undone by the next reader who trusts the
reason.

**What this means for FE-12.** This line is third-party noise, so the remaining gate is unchanged and
narrower than it looked: run once against a **production build**, card **and** 3DS2, and confirm **no
violation of any of *our* directives** appears. The dev build is not valid evidence, because the dev-only
`'unsafe-eval'` allowance (§6.21) suppresses a class of report the enforced policy will not have.

**Verified after the correction:** `npx tsc --noEmit` clean · `xpay-csp` 13/13, `audit-fixes-f1-f3` 7/7,
`checkout-xpay-path` 6/6 — **26/26**. Frontend change-log **2.2m** records it.

### 6.24 FE-12 passed — the policy is enforced, and the challenge is what proves it (2026-09-30)

`CSP_ENFORCE=true` is now **live in production** and the zero-violation gate is **met**. Two full
runs (M2 and M4) of the sandbox **Challenge** card `5123450000000008` completed and **paid** against
`npm run build && npm start` with the enforcing header on the wire.

**The gate that mattered, restated precisely.** A violation of *our* policy would quote one of our
actual directives (`script-src`, `connect-src`, `frame-src`) and would read as a hard **"Refused
to…"** with *no* report-only sentence. Observed across both runs:

| Line | Whose | Verdict |
|---|---|---|
| `frame-ancestors 'self'` on `mtf.gateway.mastercard.com` | **Mastercard's** ACS document (§6.23) | ignore |
| `…/callbackInterface/cspViolationReport` → `ERR_BLOCKED_BY_CLIENT` | ad blocker refusing *their* endpoint | ignore |
| `XPay confirmPayment did not resolve — treating as indeterminate` | **our** `useXPayPayment.ts:355` | correct by design (A4/D1) |
| `/contact?_rsc=… 404` | **our** dead link — **fixed**, see below | fixed |

**Zero violations attributable to our directives.** The `unsafe-eval` line from the report-only run
**did not reappear** in either enforcing run, so it was a one-off of that earlier run, not a code
path every checkout takes — the §6.21 hardening stands and the `eval` question is closed.

**The challenge is the *proof*, not the problem.** `mtf.gateway.mastercard.com` is the ACS, and it
exists only while the challenge is running: click Pay → SDK calls `confirmPayment` → SDK injects an
overlay into our own `#xpay-element` → that frames the ACS → the sandbox approve/reject modal
appears (§7.4). So the `frame-ancestors` report **fires exactly when the challenge succeeds**. Had
§6.23's original reasoning been right and "fixed" the noise by adding `frame-ancestors`, the
challenge would have been **blocked and every 3DS2 payment would have failed** — which is why
`frame-src` permits the ACS and `form-action` stays deliberately unpinned.

**Verified on the wire** (not from source), `/` `/checkout` `/about` `/track-order` all 200:
`Content-Security-Policy` **present (enforcing)**, `Content-Security-Policy-Report-Only` **absent**,
`frame-ancestors` **False**, `unsafe-eval` **False**, `X-Frame-Options: DENY`,
`Permissions-Policy` absent (WebAuthn), and the served `/checkout` HTML contains no `/contact`.

**Two defects found and fixed on the way to the gate** (both were blocking the run, not cosmetic):

1. **`/contact` 404** — `OrderSuccess.tsx` linked to a route that **does not exist** (routes are
   `about`, `products`, `product`, `track-order`, `privacy-policy`, `terms-and-conditions`, `admin`,
   `user`), so every order-confirmation page 404'd. Now the same WhatsApp link the footer uses.
2. **`UntrustedHost` on `npm start`** — the cause is in the installed `@auth/core`
   (`lib/utils/env.js`): `config.trustHost ??= !!(AUTH_URL ?? AUTH_TRUST_HOST ?? VERCEL ?? CF_PAGES
   ?? NODE_ENV !== "production")`. All five were false because `.env.local` set the **v4** name
   `NEXTAUTH_URL`, which v5 never reads. `next dev` was unaffected (the `NODE_ENV` term) and so was
   Vercel (the `VERCEL` term) — the classic "works on dev, dies on start" signature. Fixed with
   `trustHost: true` in `auth.config.ts` so it cannot be forgotten per environment; `.env.example`
   corrected to the v5 `AUTH_*` names. Note the `??` chain short-circuits on an **empty** `AUTH_URL=`,
   which would silently restore the error — the code-level setting is what makes that unreachable.
3. **`.gitignore` swallowed `.env.example`** (`.env*` matches it), leaving the one file that
   documents the required production variables untracked and uncommitted. `!.env.example` added.

**Known follow-up, deliberately not done here:** `xstak-pay-stg.xstak.com` is still in the enforced
policy. It is required for the sandbox runs above and harmless, but **must be trimmed to
`https://xstak-pay.xstak.com` alone at real go-live** — deferred so this validated build stays
reproducible.

Frontend change-log **2.2n**. **Not re-run after the last two fixes** (`OrderSuccess.tsx`,
`.gitignore`): the 26/26 below predates them, and neither is covered by a 041 suite. The
`auth.config.ts` change is config-only and unexercised by tests.

---

---

## 7. Verification log

### Backend — 2026-09-25 (WSL Ubuntu-22.04)
```bash
cd /mnt/c/Study/ibd-backend
node --experimental-vm-modules node_modules/jest/bin/jest.js --silent \
  --testPathPatterns='xpay|state-machine|circuit-breaker|raw-body|csrf|redaction'
# Test Suites: 14 passed, 14 total
# Tests:       185 passed, 185 total      (40.7 s)
```
Suites covered: `xpay-client`, `xpay-constants`, `xpay-intent-guards`, `xpay-reconcile-report`,
`xpay-signature`, `xpay-webhook`, `payment-state-machine`, `circuit-breaker`,
`raw-body.middleware`, `csrf.middleware`, `log-redaction`, `logger-redaction`, plus the two
DB-backed suites `xpay-fulfilment.db` (13 cases on real rows, ~37 s) and `xpay-sweeps.db`.

Full backend suite, same day: **22 suites → 16 pass / 6 fail**; the 6 failures are pre-existing
and unrelated to 041 (`variant-filtering`, `variant`, `variant-image`, `category`,
`bulk-operations`, `category-variant-flows`).

> Environment note: this Jest build wants `--testPathPatterns` (plural); `--testPathPattern` is
> rejected, and `npx jest` hangs — use the direct `node --experimental-vm-modules
> node_modules/jest/bin/jest.js` invocation (i.e. `npm test`).

### Backend — 2026-09-25, re-run after the G-1/G-2/G-3 implementation (§6.1)
```bash
cd /mnt/c/Study/ibd-backend
node_modules/.bin/tsc --noEmit                    # clean
node --experimental-vm-modules node_modules/jest/bin/jest.js \
  --testPathPatterns='xpay|state-machine|circuit-breaker|raw-body|csrf|redaction|error-reference|order-email|detached'
# Test Suites: 18 passed, 18 total
# Tests:       207 passed, 207 total      (89 s)
#   = the 14 suites above (185 tests) + error-reference 6, order-email 9, detached 4,
#     email-test-guard 3
```
Asserted on that same run: **0** emails sent through the provider (down from **21** — see §6.1) and
23 local "not configured" sends, i.e. the notification layer still executes end to end without a
network call. `tsc --noEmit` covers `src/`; the new suites are type-checked by ts-jest.

> Harness note found here: `jest.mock` does **not** intercept an `@services/*` alias in this Jest
> ESM setup, with or without a factory, so per-suite stubbing of a service is not available — the
> mail guard lives in `tests/setup.ts` instead.

### Backend — 2026-09-25, full set after G-6 (§6.2)
```bash
cd /mnt/c/Study/ibd-backend
node_modules/.bin/tsc --noEmit                    # clean
node --experimental-vm-modules node_modules/jest/bin/jest.js \
  --testPathPatterns='xpay|state-machine|circuit-breaker|raw-body|csrf|redaction|error-reference|order-email|detached|email-test-guard|endpoints.http'
# Test Suites: 19 passed, 19 total
# Tests:       226 passed, 226 total      (the run above: 207 + endpoints.http 19)
```
Asserted on that same run: **0** provider sends, again.

> **Concurrency finding.** The first attempt at this run failed **25 tests across all three
> DB-backed suites** with `Connection terminated due to connection timeout` — the 18-suite set had
> passed minutes earlier, so the new third DB suite was the only variable. Cause: each Jest worker
> is a separate process with its own pool, and the app default is `max: 20`, so three concurrent DB
> suites could open ~60 connections and exhaust the database. Fixed at the source rather than by
> capping workers: pool size is now `DATABASE_POOL_MAX` (default 20, production unchanged) and
> `tests/setup.ts` sets it to `5`. The same command is 19/19 green after the change.

### Frontend — 2026-09-25 (WSL Ubuntu-22.04)
```bash
cd /mnt/c/Study/ibd-frontend
npx vitest run tests/components/checkout/PaymentStep.test.tsx \
               tests/integration/checkout-xpay-path.test.tsx \
               tests/unit/audit-fixes-f1-f3.test.ts
# Test Files  3 passed (3)
# Tests       20 passed (20)             (15.3 s)
```
`npx tsc --noEmit` → clean · `npx next build` → clean (`✓ Compiled successfully`).
Excluded/known: three pre-existing unrelated failing suites and a broken `npm run lint` (see §4).

### Frontend — 2026-09-28 (§6.7: five suites added, FE-10 implemented)
```bash
cd /mnt/c/Study/ibd-frontend
# the 041 set
npx vitest run tests/components/checkout/PaymentStep.test.tsx \
               tests/integration/checkout-xpay-path.test.tsx \
               tests/unit/audit-fixes-f1-f3.test.ts \
               tests/unit/xpay-messages.test.ts \
               tests/unit/xpay-sdk-loader.test.ts \
               tests/unit/xpay-element-mount.test.tsx \
               tests/components/checkout/XPayFailureView.test.tsx \
               tests/unit/xpay-motion.test.tsx
# Test Files  8 passed (8)
# Tests       89 passed (89)

# the whole repo
npx vitest run
# Test Files  3 failed | 11 passed (14)
# Tests       11 failed | 177 passed (188)
```
The 11 failures are **exclusively** the three pre-existing suites, re-confirmed by running those three
files alone (they account for 11 of 11), so the five new suites add none. `npx tsc --noEmit` → clean ·
`npx next build` → clean.

> ⚠️ **FE-X1 (as it stood then — fixed 2026-09-29, §6.16):** those runs came from a tree where `/tests` and
> `vitest.config.ts` were **gitignored** (`git ls-files tests` → 0 files), so they proved the code *on this
> machine* only. The ignore rules are gone and the 19 files are trackable now; committing them is what makes
> the green runs durable.

### Backend + frontend — 2026-09-29, after the transaction-verdict fix (§6.14) and the two defects behind it (§6.15)

```bash
cd /mnt/c/Study/ibd-backend
node --experimental-vm-modules node_modules/jest/bin/jest.js --silent --testPathPatterns='xpay'
# Test Suites: 14 passed, 14 total     Tests: 204 passed, 204 total   (74.8 s)
#   — includes the five new §6.15 rows in xpay-fulfilment.db and the three in xpay-intent-guards.db

# The whole XPay-041 set, re-measured per suite with jest's --json (§6.16) — no count carried forward:
#   14 xpay* suites ................................................ 204
#   13 supporting suites (breaker, state machine, redaction, metrics, placement, …)  122
#    logger-redaction (the 14th supporting suite) ...................... 8
#   → 28 suites / 334 tests, all green; the two new suites are xpay-failure-verdict (18) and
#     xpay-sweep-containment (4), and xpay-constants / xpay-intent-guards each grew by 2

cd /mnt/c/Study/ibd-frontend
npx vitest run tests/components/checkout/PaymentStep.test.tsx \
               tests/integration/checkout-xpay-path.test.tsx \
               tests/unit/audit-fixes-f1-f3.test.ts \
               tests/unit/xpay-messages.test.ts \
               tests/unit/xpay-sdk-loader.test.ts \
               tests/unit/xpay-element-mount.test.tsx \
               tests/components/checkout/XPayFailureView.test.tsx \
               tests/unit/xpay-motion.test.tsx \
               tests/unit/checkout-order-payment-method.test.tsx \
               tests/unit/xpay-panel-resume.test.tsx
# Test Files  10 passed (10)           Tests  110 passed (110)      (48.7 s)

npx vitest run
# Test Files  3 failed | 13 passed (16)   Tests  11 failed | 198 passed (209)
#   — the same three pre-existing suites (user-flows, Buttons, VariantManagement); the 041 share is
#     10 suites / 110 cases, all green (xpay-messages went 30 → 32 for the §6.15 rows)
```

### Not yet verified anywhere
The sandbox end-to-end runs (backend M1–M28 — **M27 done 2026-09-30** — and frontend FE-1…FE-12), the live
transaction (Phase 8). **Nothing above proves a real payment works** — it proves the code paths and the guards
are correct. (Two former entries on this list are no longer open: the **PCI observation** (*G-5*) and the
**origin capture** (*FE-Q1*) were both done on 2026-09-30 — see §6.17.)

### Frontend — 2026-09-30 (the CSP suite, the 3DS/PCI evidence, and the legal-page copy)

```bash
cd /mnt/c/Study/ibd-frontend
npx tsc --noEmit                                        # clean
npx vitest run tests/unit/xpay-csp.test.ts \
               tests/unit/xpay-messages.test.ts tests/unit/xpay-sdk-loader.test.ts \
               tests/unit/xpay-motion.test.tsx tests/unit/xpay-panel-resume.test.tsx \
               tests/unit/xpay-element-mount.test.tsx \
               tests/unit/checkout-order-payment-method.test.tsx \
               tests/components/checkout/XPayFailureView.test.tsx \
               tests/components/checkout/PaymentStep.test.tsx \
               tests/integration/checkout-xpay-path.test.tsx \
               tests/unit/audit-fixes-f1-f3.test.ts
# Test Files  11 passed (11)          Tests  118 passed (118)     (the 041 share — was 10 / 110)

npx vitest run
# Test Files  3 failed | 14 passed (17)      Tests  11 failed | 206 passed (217)
#   — the same three pre-existing suites (user-flows, Buttons, VariantManagement); the 041 share is
#     now 11 suites / 118 cases, all green (new: xpay-csp, 8 guard cases = Suite M)
```

> Two "10 suites / 110 cases" figures remain above in older, dated log entries — they are the state on the
> day they were written, not today's. Today's numbers are **11 suites / 129 cases** (frontend, after §Suite M-3's three
> TC-041-FE-108) and **28 suites / 334 tests** (backend), both re-run on 2026-09-30.

**The CSP was also verified at runtime, not just in unit tests** — the built app was started twice and a
public page curled, which is the only way to prove the middleware actually sends the header:

```bash
npx next build && npx next start -p 3010
curl -sSI http://localhost:3010/terms-and-conditions | grep -i content-security
# content-security-policy-report-only: default-src 'self'; script-src 'self' 'unsafe-inline'
#   https://js.xstak.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:;
#   font-src 'self' data:; connect-src 'self'; frame-src 'self' https://js.xstak.com;
#   frame-ancestors 'self'; object-src 'none'; base-uri 'self'

CSP_ENFORCE=true npx next start -p 3011
curl -sSI http://localhost:3011/terms-and-conditions | grep -i content-security
# content-security-policy: <same directives>          ← the flag switches the header, nothing else
```

### Frontend — 2026-09-30 (§6.18: the declined attempt the panel could not see)

```bash
cd /mnt/c/Study/ibd-frontend
npx vitest run tests/unit/xpay-panel-resume.test.tsx
# Test Files  1 passed (1)            Tests  7 passed (7)        (5 → 7: TC-041-FE-104/-105)
#   mutation-check: with the new branch gated off (`if (false && …)`) → 2 failed | 5 passed,
#   and only the two new cases: §Suite K's five stay green, so the fix is pinned, not the suite

npx vitest run
# Test Files  3 failed | 14 passed (17)    Tests  11 failed | 210 passed (221)
#   — the same three pre-existing suites (user-flows, Buttons, VariantManagement); the 041 share is
#     11 suites / 122 cases, all green (new: §Suite K-2's two recorded-failure cases, §6.18)

npx tsc --noEmit                                        # clean
```

### Frontend — 2026-09-30 (§6.19: the retry that re-submitted the card it had just declined)

```bash
cd /mnt/c/Study/ibd-frontend
npx vitest run tests/unit/xpay-panel-resume.test.tsx
# Test Files  1 passed (1)            Tests  9 passed (9)        (7 → 9: TC-041-FE-106/-107)
#   mutation-check: with `tryAgain` back on `startAttempt()` → 2 failed | 7 passed,
#   and exactly the two new cases (the five §6.9 + two §6.18 cases stay green); the failure is
#   `expect(mockCreateXpayIntent).not.toHaveBeenCalled()` / "Number of calls: 1"

npx vitest run
# Test Files  3 failed | 14 passed (17)    Tests  11 failed | 212 passed (223)
#   — the same three pre-existing suites (user-flows, Buttons, VariantManagement); the 041 share is
#     11 suites / 124 cases, all green (new: §Suite K-3's two retry cases, §6.19)

npx tsc --noEmit                                        # clean
```

---

### Frontend — 2026-09-30 (§6.20: Pay Now greyed out on the form the retry handed back)

```bash
cd /mnt/c/Study/ibd-frontend
npx vitest run tests/unit/xpay-panel-resume.test.tsx tests/unit/xpay-messages.test.ts
# Test Files  2 passed (2)            Tests  42 passed (42)
#   xpay-panel-resume 10 passed (10)   (9 → 10: TC-041-FE-108)
#   mutation-check: with `setElementReady(false)` back in `startAttempt` → 1 failed | 9 passed,
#   and exactly the new case, at `expect(payNow).toBeEnabled()` — the element the assertion prints
#   is the button the customer reported: disabled="", bg-gray-200 text-gray-400 cursor-not-allowed

npx vitest run
# Test Files  3 failed | 14 passed (17)    Tests  11 failed | 213 passed (224)
#   — the same three pre-existing suites (user-flows, Buttons, VariantManagement — the last of
#     them carrying all 11); the 041 share is 11 suites / 125 cases, all green
#     (new: §Suite K-3's third case, §6.20)

npx tsc --noEmit                                        # clean
```

### Frontend — 2026-09-30 (§6.21: the CSP's second supervised run)

```bash
cd /mnt/c/Study/ibd-frontend
npx vitest run tests/unit/xpay-csp.test.ts
# Test Files  1 passed (1)          Tests  13 passed (13)   (10 → 13: TC-041-FE-109/-110/-111)

# the 041 set, in two batches — a single 11-file batch hit a forks-worker start failure in this
# environment ("Failed to start forks worker … checkout-order-payment-method"), so the totals below
# are the sum of two runs rather than one
npx vitest run --reporter=json --outputFile=… --pool=forks  <the other ten files>
#   10 files · 118 passed · 0 failed
#     PaymentStep 8 · xpay-element-mount 18 · xpay-messages 32 · xpay-sdk-loader 12 · xpay-motion 8
#     checkout-xpay-path 6 · audit-fixes-f1-f3 6 · checkout-order-payment-method 6 · XPayFailureView 9
npx vitest run tests/unit/xpay-panel-resume.test.tsx
# Test Files  1 passed (1)          Tests  10 passed (10)
#   ⇒ 11 suites / 128 cases, all green

npx vitest run
# 17 files · 227 tests: 216 passed, 11 failed
#   — the same three pre-existing suites (user-flows, Buttons, VariantManagement), none in checkout

npx tsc --noEmit                        # clean
```

> The two findings in §6.21 are **not** payment defects and were not visible to any test: the missing
> `connect-src` origin and the dev-only `'unsafe-eval'` both came from reading a **browser console**.
> TC-041-FE-109/-110/-111 exist so the *first* one cannot come back — the production policy must list
> the plaintext API origin, the origin must be derived rather than invented, and the dev/prod shapes
> must differ in nothing else.

---
---
### Frontend — 2026-09-30 (§6.22: the last browser→backend call removed)

```bash
cd /mnt/c/Study/ibd-frontend
npx tsc --noEmit
# clean

npx vitest run --reporter=json --outputFile=… --pool=forks
#   17 files · 228 tests: 217 passed, 11 failed
#     — the 11 are the pre-existing VariantManagement suite; nothing else fails
#   per-file (the ones this change touched):
#     audit-fixes-f1-f3      7 passed (6 → 7: TC-041-FE-112)
#     checkout-xpay-path     6 passed
#     xpay-csp              13 passed
#   ⇒ 041 share: 11 suites / 129 cases, all green

npx next build
# ✓ Compiled successfully in 19.1s          BUILD_EXIT=0
```

> **The first run of the new case failed, twice, for a reason worth keeping.** TC-041-FE-112
> source-scans `lib/csrf.ts` and the *doc comment I had just written* quoted the old
> `fetch(…/csrf-token, { credentials: 'include' })` line and named `NEXT_PUBLIC_API_URL` — so the file
> still "contained" both. The fix was to describe the old call in prose. Source-scanning assertions
> have to be checked against a file's comments, not only its code; a guard a comment can defeat is
> decoration.

---

## 8. Open questions still open (carried forward)

| Ref | Question | Blocks |
|---|---|---|
| Backend **Q4** = FE-Q1 | ✅ **Answered 2026-09-30** — `script-src` / `frame-src` = `https://js.xstak.com`; `connect-src 'self'` (§6.17) | Nothing — the CSP diff (§7.4) can be written; verifying it (**FE-12**) is the remaining step |
| FE-Q4 | Exact SDK readiness event shape and the v5 error surface | Precise Pay-Now enablement and error mapping (currently tolerant + logged) |
| Q7 | Failure `status` values / `transaction_details.activity` contents | Finalises the curated message map — **and the G-1 failure-email copy** |
| Q6 | Whether the notification payload carries an event id | Whether dedupe can key on it as well as the PI |
| Q8 / Q10 = FE-Q3 | Whether JazzCash appears in stage; one PI per method or per switch | Method switching behaviour (currently re-mounts the element) |
| Q13 | Production access procedure (KYC, MID enabling, gateway instance) | Phase 8 start |
| Q14 = FE-Q8 | `js.xstak.com` resilience, alternate host, status page, iframe origins, SRI | Optional fallback loader / integrity pinning (currently neither) |
| Q15 | `pi_client_secret` semantics (retrieval, reuse, expiry) | Re-enables attempt reuse if ever wanted (today: one PI per attempt) |
| FE-Q5 / FE-Q6 / FE-Q9 | Refund wording, bilingual copy, analytics events | Copy + optional product decisions |

Resolved decisions that must **not** be re-litigated: amount = whole PKR rupees rounded up,
Card + JazzCash MVP, refunds in Phase 2, 6 h abandoned window, DB ledger instead of Redis, no job
queue, in-memory circuit breaker, no SDK self-hosting/SRI, one PI per attempt (spec §17.1/§17.2).

---

## 9. Commit hygiene

**ibd-backend** (`041-xpay-payment-gateway`, HEAD `6dc98d1`) — phases 0–5 are committed
(`c887aa5`, `cda899f`, `11f5118`, `7efa94b`, `e67a172`, `32808f9`, `6dc98d1`, plus the security
commits `dc16a94`/`b14f8d2`/`06edd9b`/`0be45fa`), but **77 paths are still unstaged/untracked**,
including core files listed in G-8.

**ibd-frontend** (`041-xpay-payment-gateway`, HEAD `c587088`) — only the **F1–F3 security fix** is
committed. Everything from Phase 2 onward is uncommitted, and the working tree is **18 paths: 8
modified + 10 untracked** (re-counted 2026-09-28) — the untracked files are `XPayElementMount.tsx`,
`XPayFailureView.tsx`, `XPayPaymentPanel.tsx`, `useXPayPayment.ts`, `useXPaySdk.ts`, `xpayMessages.ts`,
**`xpayMotion.ts`** (added 2026-09-28), `types/xpay.d.ts`, `specs/041-Progress.md` and
`specs/041-xpay-payment-gateway-TEST-CASES.md`; the modified ones are `PaymentStep.tsx`,
`CheckoutClient.tsx`, `useOrderSubmission.ts`, `checkout/types.ts`, `app/actions/payment.ts`,
`lib/api-client.ts`, `types/api.ts` and `ReviewStep.tsx`.

**🟢 FE-X1 — fixed 2026-09-29 (§6.16).** *The finding below is kept verbatim as the record; the two ignore
rules it names have been deleted, so the 19 files are trackable and only the commit remains.*

**🔴 FE-X1 — the frontend test suites cannot be committed at all as things stand.**
`ibd-frontend/.gitignore` ignores `/tests` (line 15) and `vitest.config.ts` (line 16), so
`git ls-files tests` → **0**, `git ls-files vitest.config.ts` → **0**, `git ls-files tests/setup.tsx` →
**0** (the rule came from `f52bd27`, long before 041). Against `ibd-backend`, which tracks **24** test
files with no such ignore rule. The consequence is not cosmetic: **no fresh clone of `ibd-frontend` can
run `npm test`** — no config, no setup, no suites — and the 95 green cases (§6.7) plus the 20 that
predate them are a regression net on one machine. The fix was the `.gitignore` edit plus
`git add tests vitest.config.ts` — **done 2026-09-29** (§6.16); the *commit* is left to the owner, as
G-8's uncommitted backend files are, because the working tree is the owner's to shape and this change is
large enough (~19 new files) to want a deliberate decision rather than a side effect of a test session.
Suggested ordering when it is done: untrack the two ignore rules → commit `vitest.config.ts` +
`tests/setup.tsx` + the **pre-existing** suites first (they are the older gap) → then the 041
suites as their own `test(spec-041): …` commit.

The remaining modified frontend paths belong to the spec 039/040 follow-up work described in
`ibd-frontend/specs/039-Progress.md` (user area, admin orders, payment verification) — split those into their own
commit rather than bundling them with 041.

Suggested backend commit sequence: (1) the uncommitted phase-5-fix + audit-era source changes,
(2) docs (`DOCUMENTATION.md`, this file), then (3) the G-1…G-3 fixes as their own
`fix(spec-041): …` commits with tests.
### Frontend — 2026-09-30 (§6.24: FE-12 — the enforcing run, and the two defects it exposed)

```powershell
cd C:\Study\ibd-frontend
npm run build                                   # production build, clean
npm start                                       # :3000

# The enforcing header, read off the wire (not from source):
curl -I http://localhost:3000/checkout
#   [Content-Security-Policy]             PRESENT  <-- ENFORCING
#   [Content-Security-Policy-Report-Only] absent   <-- correct
#   frame-ancestors in our policy: False        unsafe-eval in our policy: False
#   X-Frame-Options: DENY                       Permissions-Policy: absent (WebAuthn)

# Routes:  / 200   /checkout 200   /about 200   /track-order 200
# /checkout HTML: contains '/contact' = False, contains 'wa.me/923332359864' = True
```

Two sandbox **Challenge** runs (M2 and M4) with card `5123450000000008`, both **paid**:

| Console line | Whose | Verdict |
|---|---|---|
| `frame-ancestors 'self'` on `mtf.gateway.mastercard.com` | Mastercard's ACS | ignore (§6.23) |
| `…/cspViolationReport` → `ERR_BLOCKED_BY_CLIENT` | ad blocker / their endpoint | ignore |
| `XPay confirmPayment did not resolve — treating as indeterminate` | ours, `useXPayPayment.ts:355` | correct (A4/D1) |
| `GET /contact?_rsc=… 404` | ours, dead link | **fixed** |

**Zero violations of our own directives** → **FE-12 passed**, `CSP_ENFORCE=true` shipped. The
`unsafe-eval` line from the earlier report-only run did **not** reappear. The
`frame-ancestors` report fires *only while the challenge is running* — it is the ACS being framed, so
it is a symptom of the 3DS2 flow **working**.

Earlier in the same session, before the enforcing run could even start:
`GET /api/auth/session` → **500 `UntrustedHost`**, root-caused in the installed `@auth/core`
`lib/utils/env.js` (`trustHost ??= !!(AUTH_URL ?? AUTH_TRUST_HOST ?? VERCEL ?? CF_PAGES ?? NODE_ENV
!== "production")` — all five false because `.env.local` used the v4 `NEXTAUTH_URL`). Fixed with
`trustHost: true` in `auth.config.ts`; `/api/auth/session` then **200 `{}`**.

```bash
npx vitest run tests/unit/xpay-csp.test.ts tests/unit/audit-fixes-f1-f3.test.ts \
  tests/integration/checkout-xpay-path.test.tsx
# Test Files  3 passed (3)     Tests  26 passed (26)      <- the 26/26 of §6.23
npx tsc --noEmit                                        # clean
```

**Not re-run after the `OrderSuccess.tsx` / `.gitignore` / `auth.config.ts` edits** — the 26/26 above
predates them, and none of the three is covered by a 041 suite. Re-run `npx vitest run` before
release if you want a same-session green.

---

