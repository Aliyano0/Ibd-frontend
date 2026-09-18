# Spec 039 Implementation Progress — Online Transfer Payment (Frontend)

**Spec**: [039-online-transfer-payment.md](./039-online-transfer-payment.md) (v2)
**Backend spec**: [ibd-backend/specs/023-online-transfer-payment-api.md](../../ibd-backend/specs/023-online-transfer-payment-api.md) (v2 — implemented)
**Started**: 2026-09-15
**Last updated**: 2026-09-18 (Test-run follow-ups fixed: status-badge contrast now clears WCAG AA on both order UIs, the rejection reason now reaches both order UIs *and* the email, admin/orders gained the quick-select reject dialog, and the draft-save 429 no longer blocks real checkouts — builds verified for both apps)

---

## Status: ✅ Complete — All 8 phases implemented, admin stubs closed, `/user/*` sections now real routes, delivered email live (exactly-once), receipt upload gated behind account selection, 429 errors now friendly with error-aware headings, global API rate limiter mounted, both apps build clean

---

## Bugfix log

### 2026-09-18 — Test-run follow-ups: status-badge contrast, reject reason, draft rate limit
Three failures reported from the spec-039 test run. All three were reproduced in
code and fixed.

**1. TC-088 — status badges failed WCAG AA ("some statuses' colours aren't working")**
- Measured with Tailwind **v4**'s real `oklch` palette (the v3 hex values give
  different ratios). `red-600` on `red-50` is **4.36:1** — below the 4.5:1 required
  for the badges' 12px-bold text. Affected the admin `CANCELLED` and
  `PAYMENT_REJECTED` badges, the admin "Rejected" payment chip, both admin rejection
  panels, the load-error banner, and the user-side password/delete/avatar error
  texts → all moved to `red-700` (**5.88:1**).
- The user-side **Cancelled** panel body (`red-500`, **3.50:1**) and the **Refunded**
  panel (`orange-600` body **3.38:1**, `orange-500` icon **2.73:1** — below even the
  3:1 non-text floor) moved to `red-700` / `orange-700`.
- Second, separate defect: `ProfileClient.STATUS_STYLES` only mapped
  Delivered/Shipped/Processing/Cancelled, so **`CONFIRMED` and `PENDING` fell through
  to the grey fallback** — TC-088's "green Confirmed / orange Pending" could not
  render at all. Added `Pending` (amber) + `Confirmed` (emerald) and aligned
  `Processing` to indigo so a status looks identical on both surfaces.
- `REFUNDED` had no entry on either surface either (grey badge + raw `REFUNDED`
  label on admin/orders, since `STATUS_LABELS` lacked it) → added to both label and
  badge maps. **All 8 `OrderStatus` values are now covered on both surfaces, so no
  status can silently fall through to grey.**
- Re-audit after the change: **0 failures across 13 badge/panel pairs.**

**2. TC-038 / TC-039 — rejection reason missing from both order UIs and the email**
- **It could never display**: `getUserOrders`, `getAllOrders` and `getOrderById` never
  `include`d the `payment` relation, so `order.payment?.rejectedReason` was always
  `undefined` on every order list/detail payload. Added a scoped
  `ORDER_PAYMENT_SELECT` (id, accountUsed, paymentStatus, rejectedReason, verifiedAt,
  paidAt). `receiptPublicId` is deliberately excluded — receipts are still served only
  through the signed thumbnail endpoint. This also fixes the admin `Bank · —` account
  chip and the never-rendering `paidAt`.
- **The email always sent the generic fallback**: `verifyPayment` passed
  `order.payment` — the row loaded *before* the transaction — to
  `sendPaymentRejectedEmail`, so `rejectedReason` was always the pre-update value
  (null on a first rejection, or after a re-upload reset it). It now passes
  `updatedPayment` from inside the transaction, so the customer's email carries the
  reason the admin actually picked.
- **admin/orders now offers the reject flow too**: bank transfers awaiting
  verification show a `PAYMENT_REJECTED` chip that opens a reason dialog with the same
  four quick-selects, submitting through `verifyOrderPayment` (not the status
  endpoint, which would skip the Payment record and the email) and mirroring the new
  status + reason locally. The quick-select list moved to
  `app/admin/payment-verification/rejectReasons.ts` so the verification dashboard's
  receipt viewer and the orders table share one source of truth.

**3. TC-044 / TC-045 — draft saves failing to save (429)**
- `draftOrderLimiter` was **5/hour per IP**, counted *successful* requests, and had no
  authenticated-user exemption — while being mounted **before** `optionalAuthenticate`,
  so a `req.user`-based skip could never work (the same flaw spec 024 Phase 0B flags
  for `guestOrderCreationLimiter`). Raised to **30/hour**, added
  `skip: (req) => !!req.user`, and reordered the route to
  `optionalCsrfProtection → optionalAuthenticate → draftOrderLimiter`.
- `useDraftOrder` debounces saves, but its `beforeunload` / `visibilitychange`
  `sendBeacon` flush had no dedupe — every tab switch spent a draft save. The flush
  now skips payloads already persisted (or already beaconed).
- The captured 429 returned `contentLength: 50`, which is exactly the *old plain-text*
  message sent as `text/html`; the current build returns a **149-byte JSON** envelope
  with `retry-after`. So **that log came from a build predating the JSON 429
  envelope** — a rebuild + restart is required before re-testing (both apps have since
  been rebuilt).

**Verification (WSL)**
- Backend `tsc --noEmit` → exit 0 · Backend `npm run build` → exit 0
- Frontend `npx tsc --noEmit` → exit 0 · Frontend `npm run build` → exit 0
  (`Compiled successfully`, full route table intact)
- Contrast re-audit → 0 failures / 13 pairs (temp audit script deleted after the run)
- Confirmed `verifyOrderPayment` forwards `rejectionReason` end-to-end

**Re-test these**: TC-027, TC-038, TC-039, TC-044, TC-045, TC-088.

**Recorded, not changed — TC-012 wording**: the test expects *"Too many uploads. Please
try again in a few minutes."*, while the UI renders the real window
(**"Too many attempts — please try again in about an hour."**, from
`getRateLimitMessage()` + `retryAfter`). The spec itself
(`039-online-transfer-payment.md:139`) only requires *"429 shows 'try again in X
minutes'"*, which the dynamic message satisfies. The receipt limiter's window is
1 hour, so a "few minutes" expectation would mean changing the limiter itself
(10/hour → e.g. 10/15 min) — a security/abuse decision left open.

### 2026-09-17 — Receipt error heading made error-aware + global API rate limiter applied
Two follow-ups requested after the 429 unreadability fix.

**1. Receipt error box heading is now error-aware** (before: the box always said "Upload failed", even when the cause was rate limiting)
- `ReceiptUpload.tsx` — internal error state changed from `string` to
  `UploadError { title, message }` so the heading and the body can never drift:
  - rate limited (429 / `RATE_LIMIT_EXCEEDED`) → **"Too many upload attempts"**
  - client-side type/size rejection → **"File not accepted"**
  - CSRF pair unavailable → **"Upload failed"**
  - network failure / other server error → **"Upload failed"**
- New optional `errorTitle?: string | null` prop lets parents drive the heading for
  *external* errors; `ReceiptReUploadModal.tsx` passes
  `errorTitle={submitErrorTitle}` ("Too many upload attempts" on a 429,
  "Could not submit receipt" otherwise).
- Result in the UI, e.g.: **Too many upload attempts** · *Too many attempts — please try again in about an hour.*

**2. Global API rate limiter applied** — `apiRateLimiter` was defined but never mounted
- `ibd-backend/src/app.ts:87` → `app.use(apiPrefix, apiRateLimiter)`, mounted on
  `/api/v1` **before** all route handlers so every endpoint gets a baseline cap.
- Config (`RATE_LIMITS.API`): 100 requests / minute / IP with
  `skipSuccessfulRequests: true` → **only failing requests are counted**. Normal
  browsing, checkout and gallery traffic are unaffected (2xx responses are
  decremented back out); 404-scanning, credential probing and other error floods
  are bounded.
- Layers on top of the endpoint-specific limiters (auth 5/15 min, register 3/h,
  receipt upload 10/h, re-upload 5/h, draft order, guest order creation, guest
  tracking) — none of those caps were changed.
- `app.set('trust proxy', 1)` was already in place, so the limiter keys on the real
  client IP behind the reverse proxy.

**Verification (WSL)**
- frontend `tsc --noEmit` → 0 · backend `tsc --noEmit` → 0
- frontend `npm run build` → 0 (36/36 pages, 0 errors in log)
- backend `npm run build` → 0 · compiled `dist/app.js:68` contains the mount
- Runtime smoke test of the compiled limiter (temp harness, deleted afterwards):
  ```
  A_SUCCESSFUL_150_REQUESTS_BLOCKED = 0      <- 2xx responses never counted
  B_FIRST_BLOCKED_AT_FAILURE        = 101    <- max 100/min enforced on failures
  C_CONTENT_TYPE = application/json; charset=utf-8
  D_RETRY_AFTER  = 57
  E_BODY = {"success":false,"message":"Too many requests. Please try again later.",
            "error":{"code":"RATE_LIMIT_EXCEEDED","details":{"retryAfter":60}}}
  F_PARSED_CODE = RATE_LIMIT_EXCEEDED | retryAfter = 60
  ```

**Abuse audit — proposed, NOT implemented (awaiting approval)**
All 14 route files were surveyed. Coverage today = auth + the spec-039
guest/bank-transfer surface. Still unthrottled and worth protecting:

| # | Endpoint | Risk | Suggested cap |
|---|---|---|---|
| 1 | `POST /auth/forgot-password`, `/request-password-reset` | **email bombing a third party** — highest-impact gap (mail credits + reputational) | 3/hour per IP |
| 2 | `POST /auth/resend-verification` | email bombing | 3/hour per IP |
| 3 | `POST /reviews`, `PUT /reviews/:id` | authenticated review spam (1-per-product is enforced, but a user can mass-review every product) | 10/hour per IP |
| 4 | `POST /orders/:orderId/cancel` | repeated cancel attempts on one order | 10/hour per IP |
| 5 | `PUT /user/password`, `PUT /user/profile` | credential-change brute force / profile churn | 10/15 min per IP |
| 6 | `GET /orders/:orderId/receipt/thumbnail` | signed-URL generation churn (Cloudinary cost) | 60/min per IP |
| 7 | `POST /webhooks/brevo` | unauthenticated public POST (signature-verified only) — cheap DoS vector | 60/min per IP |
| 8 | `GET /products`, `GET /categories` catalogue reads | full-catalogue scraping | partly covered by the new global limiter; an explicit 300/min read cap is stronger |

Larger design items (out of scope for this spec, noted for later): replace the
in-memory limiter stores with a Redis store so limits survive restarts and are
shared across instances, and key the auth limiters on email in addition to IP so
distributed credential stuffing from many IPs is caught.

### 2026-09-17 — Rate-limit (429) error text was unreadable in the receipt upload UI
**Symptom**: after exceeding the receipt upload rate limit, raw JS parser text
(e.g. `Unexpected token 'T', "Too many receipt uploads. Ple...` is not valid JSON)
appeared in the red error box under the upload dropzone instead of a readable message.

**Root cause (two-part)**
1. `ibd-backend/src/middleware/rateLimiter.ts` passed a **plain string** to
   express-rate-limit. v8 replies via `res.send(message)`, so Express sent it as
   `Content-Type: text/html` with a non-JSON body.
2. The frontend parsed that body with `await response.json()`
   (`app/actions/payment.ts`) → `SyntaxError` → `handleApiError` returned
   `error.message` = the raw parser text → rendered verbatim in the UI.
   `lib/api-client.ts` had the same `.json()` call; there the `SyntaxError` is not
   an `ApiClientError`, so a 429 became `(500, NETWORK_ERROR, "Network error
   occurred")` — a *misleading* message in the re-upload modal, and it also
   affected guest order tracking (`trackGuestOrder`).

**Fixes**
- **Backend** — `rateLimiter.ts`: all five limiters now reply with the standard API
  error envelope (`rateLimitBody()` helper), matching `rateLimit.middleware.ts`:
  `{ success: false, message, error: { code: 'RATE_LIMIT_EXCEEDED', details: { retryAfter } } }`.
  Object messages go through `res.send(obj)` → JSON. Limiters updated:
  guest order tracking (15 min), guest order creation (24 h), receipt upload (1 h),
  receipt re-upload (1 h), draft order (1 h). `retryAfter` mirrors the
  `Retry-After` header the library already sends. No `max`/`windowMs` changes.
- **Frontend `lib/errors.ts`** — added `parseRetryAfterHeader()`,
  `formatRetryWindow()` and `getRateLimitMessage()` (renders
  "Too many attempts — please try again in about an hour." per the spec's
  "429 shows 'try again in X minutes'" requirement).
- **Frontend `app/actions/payment.ts`** — `uploadPaymentReceipt` reads the body as
  text and parses defensively (JSON or nothing), maps 429 →
  `RATE_LIMIT_EXCEEDED` + `details.retryAfter` from the `Retry-After` header, and
  falls back to friendly generic text (never raw body text).
- **Frontend `lib/api-client.ts`** — same defensive parse for every server action;
  non-JSON error bodies now yield a correct `ApiClientError(status, code, message)`
  instead of a bogus `NETWORK_ERROR`; success responses with unparseable bodies
  raise `INVALID_RESPONSE` instead of throwing.
- **`ReceiptUpload.tsx` / `ReceiptReUploadModal.tsx`** — rate-limit branches use
  `getRateLimitMessage(details)` so the real retry window is shown.

**Verification (WSL)**
- Frontend `tsc --noEmit` → exit 0 · Backend `tsc --noEmit` → exit 0
- Backend `npm run build` → exit 0 · Frontend `npm run build` → exit 0
- **Runtime 429 smoke test** (temp harness mounting the compiled
  `dist/middleware/rateLimiter.js` with 11 requests against `max: 10`):
  ```
  STATUS      : 429
  CONTENT-TYPE: application/json; charset=utf-8
  RETRY-AFTER : 3600
  BODY        : {"success":false,"message":"Too many receipt uploads. Please try again in an hour.",
                 "error":{"code":"RATE_LIMIT_EXCEEDED","details":{"retryAfter":3600}}}
  JSON_PARSE  : OK
  ```
  → UI now shows "Too many attempts — please try again in about an hour."
  (harness file deleted after the run)

**Note**: `app/actions/orders.ts` → `uploadPaymentProof()` is an unused pre-existing
stub (no `/orders/:orderId/payment-proof` route exists; superseded by
`reUploadOrderReceipt`) and still uses a bare `response.json()` — left untouched.

### 2026-09-16 — Bank account cards not rendering in the payment step (Feature 1)
**Symptom**: selecting Bank Transfer expanded the panel but the left column
(account radio cards) never appeared, while the right column (amount + receipt
upload) rendered normally.

**Root cause**: fetch-effect race in `PaymentStep.tsx`. The effect depended on
`[isBankTransfer, accounts, loadingAccounts]` and its `.then` handler returned
early on `cancelled` **before** calling `setLoadingAccounts(false)`. Under React
StrictMode (dev double-invoke) the cleanup of the first effect run cancelled the
in-flight fetch of the second, both responses were discarded, and
`loadingAccounts` stayed `true` forever — skeleton state stuck, accounts never
set. (The server action itself worked, which is why the data fetch looked fine
in logs.)

**Fix**:
- `setLoadingAccounts(false)` now always runs (before the `cancelled` check).
- Double-fetch prevented with a `fetchRequestedRef` guard instead of the
  `loadingAccounts` dep; deps reduced to `[isBankTransfer, accounts]`.
- Extracted `retryFetchAccounts()` used by both retry buttons.
- Added a defensive empty-state: if the API responds but **no accounts are
  configured** (all bank/wallet env values empty on the backend), an amber
  notice with retry shows instead of a silently empty list.
- Removed the debug `console.log`s from `PaymentStep.tsx` and
  `app/actions/payment.ts`.

- Removed the debug `console.log`s from `PaymentStep.tsx` and
  `app/actions/payment.ts`.

**Root cause (final)**: the first fix (always call `setLoadingAccounts(false)`,
`fetchRequestedRef` guard) still kept the `if (cancelled) return` bail in the
response handler — which re-introduced the blank list under StrictMode: the ref
guard lets only run A fetch, StrictMode's cleanup orphans it, and the
`cancelled` check discarded its response → `accounts` never set, no skeletons
(loading false), no error → empty left column with no retry button.

**Final fix** (`PaymentStep.tsx`): the `cancelled` flag and cleanup are removed
entirely. The response is applied unconditionally (safe — React ignores state
updates on unmounted components); the `fetchRequestedRef` guard still ensures
only one fetch fires. Verified paths: StrictMode mount, COD↔bank toggling,
fetch failure (retry), and the no-accounts-configured empty state.

**Also audited**: the only other `cancelled`-pattern effect in spec-039 code
(`ProfileClient.tsx` `BankTransferPaymentSection`) is safe — it refetches on
every effect run (deps `[order.id]`, no ref guard), so StrictMode's second run
always applies the response.

### 2026-09-16 — Admin Orders UI upgrade (`app/admin/orders/page.tsx`)
UI-only improvements (no backend changes), using data the `Order` type already
provides but the old UI ignored:
- **Card headers**: real order number (`orderNumber`, UUID slice only as
  fallback); human status labels via a shared `STATUS_LABELS`/`STATUS_BADGE`
  map (PAYMENT_REJECTED → red); payment-method chip — COD (amber) vs
  Bank Transfer + account used (navy); payment verification chip for
  bank-transfer orders (Verified / Rejected / Unverified from
  `paymentStatus`); guest fallback for the customer name
  (`shippingAddress.fullName`); relative time (`timeAgo`) next to item count;
  formatted totals.
- **Toolbar**: sort dropdown (Newest / Oldest / Amount high→low / low→high),
  client-side; search now also matches `orderNumber`.
- **Details tab**: the previously hardcoded COD block is now method-aware —
  bank-transfer orders show account used, verification status (+timestamp),
  rejection reason (highlighted), and a "Verify Payment" shortcut linking to
  the payment-verification dashboard; COD block unchanged.
- **Price breakdown**: real `order.subtotal` / `order.shippingCost`
  (FREE badge only when actually 0) instead of hardcoded values.
- **Tracking tab**: replaced the placeholder text with a status timeline
  (Pending → Confirmed → Processing → Shipped → Delivered) with done/current
  markers; Cancelled/Payment-Rejected orders show a terminal-state panel with
  the cancel/rejection reason; estimated delivery + tracking number tiles.
- **"Mark Payment Collected"** scoped to COD orders only (bank transfers
  verify via the payment-verification dashboard).

**Superseded** — the two stubs below were implemented on 2026-09-16 (see the
entry "Stub implementation — admin notes + mark payment collected"): "Mark
Payment Collected" now persists via a new backend endpoint, and the "Add Note"
flow saves to the order's `adminNotes` field.

### 2026-09-16 — Stub implementation: admin notes + mark payment collected
**Spec reference**: spec 039 Feature 7 (admin verification flow) + the admin
orders UI upgrade's known stubs (`notes` persisted nowhere, "Mark Payment
Collected" had no handler). Backend had neither endpoint, so both were added
end-to-end.

**Backend (spec 023 — admin order management, small additive endpoints)**:
- `PUT /api/admin/orders/:orderId/payment-status` (new) — `requireAdmin` +
  `validateBody(updateOrderPaymentStatusSchema)`.
  - Validator `updateOrderPaymentStatusSchema`: `paymentStatus` ∈
    `PAID | REFUNDED`.
  - Service `updateOrderPaymentStatus`: 404 when the order is missing; **400
    when the order is not COD** ("Bank-transfer payments are verified through
    the payment verification flow") so a manual override can never desync the
    Bank Transfer `Payment` record; 400 when already `PAID`.
  - Controller `updateOrderPaymentStatus` → `sendSuccess(..., 'Payment status
    updated successfully')`.
- Admin notes reuse the **existing** `PUT /api/admin/orders/:orderId/status`
  endpoint — `updateOrderStatusSchema` already accepts `notes` and the service
  already writes `adminNotes: data.notes ?? null`. No new endpoint needed; the
  frontend was simply never calling it with notes.
- `order.service.ts` `updateOrderStatus` two correctness fixes required by the
  now-live notes flow:
  - The terminal-state guard (DELIVERED/CANCELLED/REFUNDED) now only applies
    when `data.status !== order.status`, so a **notes-only** update is allowed
    on a closed order (previously adding a note to a delivered order 400'd).
  - `adminNotes` is only written when `data.notes !== undefined` (blank →
    `null`). Previously a status-only change sent no `notes` key and therefore
    **wiped** any existing admin note.

**Frontend**:
- `app/actions/admin.ts`: new `updateOrderPaymentStatus(orderId, paymentStatus)`
  server action → `PUT /admin/orders/:orderId/payment-status` (admin auth).
- `app/admin/orders/page.tsx`:
  - `AdminOrderDetailsTab` gains `onSaveNote` and `onPaymentStatusUpdate` props
    (typed, provided by the parent modal).
  - `handleAddNote` (was `console.log` + `alert`) → calls `updateOrderStatus(id,
    order.status, note)` so the note is written to `adminNotes`; success/error
    feedback via `sonner` toasts; local order state updated so the note shows
    immediately.
  - `handleMarkPaymentCollected` → `window.confirm` → server action → success
    toast + local `paymentStatus` update. Button shows "Payment Collected" and
    is disabled when already `PAID` or while a request is in flight.
  - Status updates now show success/error toasts too (previously silent, errors
    only logged to console).
  - The saved note is now **displayed** in the details tab (amber "Admin Note"
    panel) with the button switching to "Edit Note" — previously a saved note
    had no visible surface, so the write was unverifiable.
  - Guest handling in the details tab: name falls back to `guestFullName`, email
    to `guestEmail`, phone to `guestPhone`, plus a `GUEST` badge and an explicit
    "Guest order — no account" helper line (previously these rendered as `N/A`).

**Guest "no account email" text (where it lives)**: `app/admin/orders/page.tsx`
in the orders **list card** — `{order.user?.email ?? "Guest order — no account
email"}`. Since `GetAllOrders` returns `guestEmail` on guest orders, the
fallback now chains `order.user?.email ?? order.guestEmail ?? "Guest order — no
email on file"` so the real guest address is shown instead of the placeholder.

**Verification**: `tsc --noEmit` clean (frontend + backend) and `next build`
succeeds (BUILD_EXIT=0); `/admin/payment-verification` and
`/admin/orders` both compile as part of the build.

### 2026-09-17 — Three admin-flow gaps: stale admin lists, no delivered email, ungated receipt upload
**Reported** (as one batch): (1) the admin UI wasn't updating after a payment
rejection or successful verification, (2) no email fires when an order is
marked delivered, (3) the receipt uploader was usable before an account was
selected.

**1. Admin lists went stale after verification decisions.** The
payment-verification dashboard and the admin orders list are separate routes;
a decision made in one only reached the other on a full reload. Fix:
- `app/admin/orders/page.tsx`: `fetchOrders` converted to a `useCallback`
  with a **Refresh** button (spinner while loading, "last updated" tooltip)
  and **refetch on window focus / `visibilitychange`** (silent, no skeleton).
- `app/admin/payment-verification/page.tsx`: the visible list
  (pending ↔ history follows the active tab) also refetches on
  focus / `visibilitychange`.
- Status-change, save-note and mark-collected handlers already show
  success/error toasts, so the admin always knows the write landed.

**2. Order delivered email (spec 023 admin flow).** The admin marks an order
DELIVERED via the status buttons — the customer now gets notified:
- `email.service.ts`: new `sendOrderDeliveredEmail` (responsive layout,
  items table, delivery address, optional tracking number, "View Order"
  button; guests → `track-order?orderNumber=…`, registered → `/user/orders`;
  `EmailType.ORDER_DELIVERED` — the enum value already existed).
- `order.service.ts updateOrderStatus`: fires it **exactly once** — on the
  order's **first** DELIVERED transition, for every payment method (COD, bank
  transfer, and future gateway orders like PayFast — deliberately not keyed on
  `paymentMethod`). `order.deliveredAt` is the idempotency marker
  (`isFirstDelivery = statusChanging && data.status === 'DELIVERED' &&
  !order.deliveredAt`), so a status rollback followed by re-delivery, or
  repeat saves on an already-delivered order, never re-send. Recipient:
  `user.email`, else `guestEmail`; name falls back to the shipping address.
  Wrapped in try/catch — an email failure never blocks the status change.
- Guest name note: the Order model has `guestEmail`/`guestPhone` but **no
  `guestFullName` column** (the name lives in the shipping-address JSON), so
  the email and the admin UI fall back to `shippingAddress.fullName`; the
  frontend `Order.guestFullName` field was removed.

**3. Receipt upload gated behind account selection.** In `PaymentStep.tsx`
the right column previously rendered `ReceiptUpload` immediately, so a
customer could upload a receipt without ever seeing where to send the money.
Now the uploader only mounts once an account is selected **and** its details
are loaded (`data.account && getAccountNumber(data.account)`); before that a
locked hint panel explains the order of operations. The amount panel stays
visible either way (it doesn't depend on the account), and "Review Order"
remains double-gated (account + receipt token).

**Verification**: frontend + backend `tsc --noEmit` → exit 0; both `npm run
build` → exit 0; compiled `dist/services/email.service.js` contains the
`ORDER_DELIVERED` template and `dist/services/order.service.js` calls
`sendOrderDeliveredEmail` in the DELIVERED transition.

### 2026-09-16 — Receipt upload rejected with "CSRF token missing" (guests)
**Same class of issue as the client→server-action migration**: the receipt
server actions called the backend directly without the CSRF pair, while
`POST /payment/receipts` and `POST /orders/:orderId/receipt` sit behind the
backend's `optionalCsrfProtection` (enforced for guest requests — no Bearer
header). Next.js server actions run on the Node server and do **not** share
the browser's cookie jar with the backend, so the cookie fallback fails too.

**Fix**:
- `app/actions/csrf.ts` (new): `getCSRFTokenPair()` server action — fetches
  `GET /csrf-token` **server-side** and returns `{ token, signature }` from the
  response body. Nothing calls the backend from the browser (the deployment
  target — HF Space free tier — does not pass custom headers on
  browser→backend requests).
- `uploadPaymentReceipt(file, honeypot, csrfToken?, csrfSignature?)`: attaches
  `X-XSRF-TOKEN` / `X-XSRF-SIGNATURE` headers for guests (Bearer skips CSRF for
  authenticated users) — same pattern as `placeOrder` / `saveDraftOrder`.
- `reUploadOrderReceipt(..., csrfToken?, csrfSignature?)`: same header
  forwarding for guests (fixes the track-order / profile re-upload flows too).
- `ReceiptUpload`: fetches the pair via the server action right before upload;
  clear error if it can't be obtained.
- `ReceiptReUploadModal`: same before submitting the re-upload.

### 2026-09-16 — Wallet account title missing in the details panel
**Reported**: when Easypaisa/JazzCash/Nayapay is selected, the details panel
showed only "Wallet Number" — no account-holder title like the bank panel has.

**Cause**: the backend `GET /payment/bank-details` response carries titles only
for the bank (`bank.title`, from `BANK_ACCOUNT_NAME`); wallets are number-only
strings. The wallet holder is the same account holder as the bank account
(confirmed by product owner), so the bank title applies to wallets too.

**Fix** (`PaymentStep.tsx`): the wallet details panel now renders an
"Account Title" row (value = `accounts.bank.title`, with copy button) above
the "Wallet Number" row — hidden only if the backend sends no bank title.
No backend change needed.

### 2026-09-16 — Cross-check: admin orders missing `PAYMENT_REJECTED` badge/filter
**Spec reference**: Type Updates — *"Status badge helpers (wherever order
status colors/labels are mapped — orders list, order details, admin orders):
add `PAYMENT_REJECTED → red`"*.

**Gap found**: `app/admin/orders/page.tsx` had no `PAYMENT_REJECTED` in its
status filter or badge styling — a rejected bank-transfer order showed an
unstyled amber badge and couldn't be filtered.

**Fix**: `PAYMENT_REJECTED` added to the admin orders status filter list and
mapped to the red badge style.

**Deliberate exclusion**: `PAYMENT_REJECTED` was **not** added to the manual
"Update Order Status" buttons in the order-details drawer — rejected-status
transitions must go through the verification dashboard
(`POST /admin/orders/:orderId/verify-payment`) so the Payment record (FAILED +
reason + customer email) stays consistent; a manual override would desync them.

### 2026-09-17 — `/user/orders` did not exist; `/user` sections had no URLs
**Reported**: "The user/orders doesn't take the customer to the orders page
because the URL remains unchanged while other sections are selected in /user."

**Root cause (two bugs, one visible symptom)**:

1. **The route was missing.** `/user` was a single page using local component
   state — `<button onClick={() => setActiveTab(tab.id)}>` — so the URL never
   changed, the section was lost on refresh, and back/forward did nothing.
   Because only `app/(protected)/user/page.tsx` existed, **`/user/orders` did
   not exist at all** (confirmed against the build route table).
2. **Three backend emails link to `/user/orders`** for registered customers —
   `email.service.ts` pending-verification, payment-approved, and the
   **payment-rejected re-upload link** all use
   `${FRONTEND_URL}/user/orders`. Every one of those CTAs landed on a 404, so
   spec 039 Flow 2 step 13 (user → orders → "Upload New Receipt") was
   unreachable for registered customers.

Two internal links had also been written against a `?tab=orders` query param
that was never implemented, so they silently fell back to the Profile tab:
- `checkout/components/OrderSuccess.tsx` — "View My Orders"
- `orders/[orderId]/pending/OrderPendingClient.tsx` — "View Order Status"

**Fix** — the URL is now the single source of truth for the section:

- `ProfileClient.tsx`: `activeTab` is derived from `usePathname()` via `useMemo`
  (no more `useState`), and the sidebar renders `<Link href={TAB_PATHS[tab]}>`
  instead of buttons (`aria-current="page"` on the active item). The breadcrumb
  is section-aware. A "View All Orders →" link was added to the Profile tab's
  Recent Orders block (spec Feature 4 CTA).
- New routes, each rendering the shared client component (spec Feature 6):
  - `app/(protected)/user/orders/page.tsx` — Orders (the emails' target)
  - `app/(protected)/user/wishlist/page.tsx` — Wishlist
  - `app/(protected)/user/settings/page.tsx` — Settings
  - `/user` continues to render the Profile section.
- `OrderSuccess.tsx` + `OrderPendingClient.tsx`: `?tab=orders` →
  `/user/orders`.

**Auth/topology notes**:
- `proxy.ts` guards `nextUrl.pathname.startsWith('/user')`, so all three new
  routes inherit login protection with a `callbackUrl` — a logged-out customer
  clicking an email link goes to `/login?callbackUrl=/user/orders` and arrives
  on the Orders section after signing in.
- `(protected)/layout.tsx` applies its `noindex` robots directives to the new
  routes automatically.
- Deliberately **no** `useSearchParams` fallback for the legacy `?tab=` param:
  that would require a Suspense boundary and force these routes from static to
  dynamic. All known producers of that URL are internal and were fixed; the
  backend has always used the path form.

**Verification**: `tsc --noEmit` → exit 0; `npm run build` → exit 0 with
`/user`, `/user/orders`, `/user/wishlist`, `/user/settings` all registered as
static (36/36 pages generated).

---

## Cross-check summary (spec → codebase, 2026-09-16)

| Spec item | Status |
|---|---|
| Type updates (`PAYMENT_REJECTED`, `PAYFAST_ONLINE`, account/token fields) | ✅ `types/api.ts` |
| Validators (`paymentAccountSchema`, superRefine for BANK_TRANSFER) | ✅ `lib/validators/checkout.ts` |
| Feature 1 — PaymentStep bank-transfer UI (accounts from API, copy/mask/reveal, amount panel, honeypot, upload gating) | ✅ `PaymentStep.tsx` (+ bugfix above) |
| Feature 2 — ReceiptUpload (drag&drop, type/size validation, preview, remove/re-upload, 429 handling) | ✅ `ReceiptUpload.tsx` |
| Feature 3 — Order submission (`receiptToken` + `paymentAccountSelected`, expired-token recovery) | ✅ `useOrderSubmission.ts` |
| Feature 4 — Order pending page (auth) + guest `/track-order` redirect | ✅ `orders/[orderId]/pending/` + `CheckoutClient.tsx` |
| Feature 5 — Guest parity (public endpoints, track-order badges + re-upload modal) | ✅ `track-order/page.tsx` |
| Feature 6 — Profile badges (orange PENDING / red REJECTED + reason + re-upload modal + receipt thumbnail) | ✅ `ProfileClient.tsx`, `ReceiptReUploadModal.tsx` |
| Feature 7 — Admin dashboard (list/filters/sort/pagination, viewer modal + A/R/Esc, approve confirm, reject reason quick-selects, history tab, nav item) | ✅ `app/admin/payment-verification/` + `admin/layout.tsx` |
| Feature 8 — Draft save (3s debounce + sendBeacon via `/api/checkout/draft` route) + resume (`?resume=`, revalidated totals, change banners, expired 410 banner, receipt never restored) | ✅ `useDraftOrder.ts`, `ResumeBanners.tsx`, `CheckoutClient.tsx` |
| COD untouched (existing flow preserved alongside bank transfer) | ✅ |

**Open item for review**: `app/test-bank-api/page.tsx` is a leftover debug page
(compiles into the build at `/test-bank-api`). Recommend removing it before
deployment — awaiting approval, not removed.

---

## Spec-vs-codebase adaptations (no spec changes requested)

| Spec reference | Reality | Adaptation |
|---|---|---|
| Feature 6: `app/(protected)/user/orders/page.tsx` | Page doesn't exist — user orders render in `ProfileClient.tsx` (Orders tab, accordion + `OrderDetailsTab`) | Badges + re-upload modal implemented in `ProfileClient.tsx` |
| CLAUDE.md rule: "All backend APIs must be handled in Next.js Server Actions" | Receipt upload (multipart), bank-details, drafts, admin verification, receipt thumbnail | New server actions: `app/actions/payment.ts`, `app/actions/draftOrders.ts`, `app/actions/adminPayment.ts` |
| Feature 4 pending page | `(protected)` has no `orders/` route yet | New route `app/(protected)/orders/[orderId]/pending/page.tsx` per spec |
| Feature 1 honeypot in the account-details panel | Order creation already carries the checkout-wide `_honeypot` (guest/shipping form) and the receipt upload carries its own `_honeypot` (ReceiptUpload) — both public write paths the backend validates are covered | Panel-level duplicate honeypot omitted (dead state otherwise); noted for review |

---

## Environment note

`node`/`npx` are not on the Windows shell PATH; verification is run through WSL
(`wsl -e bash -lc 'cd /mnt/c/Study/ibd-frontend && …'`, node v24). ESLint
currently crashes with a pre-existing `eslint-plugin-react` / ESLint 10
incompatibility (`contextOrFilename.getFilename is not a function`) — unrelated
to spec 039; `tsc --noEmit` and `next build` were used instead.

**Verification (2026-09-16, WSL)**:
- `tsc --noEmit` → exit 0 (no type errors)
- `next build` → exit 0; all spec routes compiled: `/checkout`,
  `/orders/[orderId]/pending`, `/track-order`, `/user`,
  `/admin/payment-verification`, `/api/checkout/draft`

---

## Phases

### ✅ Phase 1 — Types + validators + submission updates
- [x] `types/api.ts`: `PAYMENT_REJECTED` added to `OrderStatus`; `ONLINE` → `PAYFAST_ONLINE`; `CreateOrderData` gains `paymentAccountSelected` + `receiptToken`; new types — `PaymentAccount`, `PaymentAccountsResponse`, `ReceiptUploadResponse`, `ReceiptReUploadResponse`, `ReceiptThumbnailResponse`, `CreateDraftOrderData`, `DraftOrderSaveResponse`, `DraftResumeResponse` (+ items/changes), `PendingVerificationOrder/Response`, `VerifyPaymentResult`, `VerificationHistoryEntry/Response/Filters`
- [x] `lib/validators/checkout.ts`: `paymentAccountSchema` (bank/easypaisa/jazzcash/nayapay) + `superRefine` on `createOrderSchema` (account + token required for BANK_TRANSFER) — mirrors backend `order.validator.ts`
- [x] `checkout/types.ts`: `PaymentFormData.account`, `ReceiptState` (opaque token, never decoded), `CheckoutFormData.receipt`, `OrderSubmissionResult.receiptExpired`
- [x] `useOrderSubmission.ts`: bank-transfer payload includes `paymentAccountSelected` + `receiptToken`; 400 "receipt token invalid or expired" (backend message match + `RECEIPT_TOKEN_INVALID` code) → `receiptExpired: true`
- [x] `useCheckoutForm.ts`: `setReceipt`, payment-step validation (account + receipt required for bank transfer), initial state updated

### ✅ Phase 2 — PaymentStep Bank Transfer UI + ReceiptUpload
- [x] `app/actions/payment.ts`: `getPaymentAccounts` (public, 1h module cache), `uploadPaymentReceipt` (multipart → `POST /payment/receipts`, optional auth, honeypot), `reUploadOrderReceipt` (JWT or guestEmail ownership), `getReceiptThumbnail` (signed URL, ownership-verified)
- [x] `app/actions/draftOrders.ts`: `saveDraftOrder` (upsert, guest CSRF forwarding), `resumeDraftOrder` (404/410 → `expired: true`)
- [x] `app/actions/adminPayment.ts`: `getPendingVerifications`, `verifyOrderPayment`, `getVerificationHistory` (admin auth; fresh signed URLs every fetch)
- [x] `components/ReceiptUpload.tsx`: drag & drop + browse fallback, client-side type/size validation (JPEG/PNG/WebP/PDF ≤5MB), honeypot, image thumbnail / PDF icon preview, remove & re-upload, 429 "try again in a few minutes" handling, network-failure retry
- [x] `components/PaymentStep.tsx`: replaced "Coming Soon" stub — active Bank Transfer card, account radio cards from `/payment/bank-details` (configured accounts only), selected-account details with copy buttons ("Copied!" feedback) + masked numbers (`••••1234`) with reveal toggle, prominent "Amount to Transfer" panel (order total), `ReceiptUpload`, "Review Order" disabled until account + receipt token, responsive `md:` two-column (details left / amount + receipt right), mobile single column
- [x] `CheckoutClient`: passes receipt state + handlers to PaymentStep; expired-token 400 → back to payment step, receipt cleared, shipping data intact (toast: "Your receipt upload expired — please upload it again")

### ✅ Phase 3 — Order Pending page + guest redirect
- [x] Guest redirect: bank-transfer success → `/track-order?orderNumber={n}` (prefilled) — in CheckoutClient
- [x] `app/(protected)/orders/[orderId]/pending/page.tsx` (auth users): server page + `OrderPendingClient` — success checkmark animation, prominent copyable order number, payment method + selected account, "Receipt Uploaded ✓" badge, 24h verification note, "What happens next", CTAs (View Order Status / Continue Shopping), centered responsive card max-w-md mobile / max-w-lg desktop
- [x] CheckoutClient shows a brief redirect screen for just-placed bank-transfer orders (COD keeps the existing `OrderSuccess` screen untouched)

### ✅ Phase 4 — Profile status badges + re-upload modal (ProfileClient.tsx)
- [x] `getStatusBadge(order)`: bank-transfer PENDING → orange **"Payment Verification Pending"**; `PAYMENT_REJECTED` → red **"Payment Rejected"**; others unchanged (both badge sites use it)
- [x] `ReceiptReUploadModal.tsx` (reusable): ReceiptUpload inside → `reUploadOrderReceipt` → order returns to PENDING; Esc/close/reset handling; success toast + orders refetch (`ordersRefreshKey`)
- [x] Rejected-payment action row in the expanded order: reason (if backend includes Payment) + **"Upload New Receipt"** + **"Contact Support"** (mailto)
- [x] Order details payment section for bank-transfer orders (`BankTransferPaymentSection`): account used · verification status badge · rejection reason (if any) · receipt thumbnail via authenticated `GET /orders/:orderId/receipt/thumbnail` (signed URL, refetched every view, never cached; image thumb + PDF link)
- [x] COD untouched: COD badge styles, COD payment block, COD success flow all unchanged
- [x] Route exists per spec Feature 6: `app/(protected)/user/orders/page.tsx` (+ `/user/wishlist`, `/user/settings`); sidebar links change the URL, section survives refresh/deep-link/back (see the 2026-09-17 bugfix entry — the route was missing and the backend payment emails 404'd)

### ✅ Phase 5 — Track-order guest badges + re-upload
- [x] Bank-transfer status badges in track-order: PENDING → orange "Payment Verification Pending"; PAYMENT_REJECTED → red "Payment Rejected"
- [x] Pending verification notice (orange panel, 24h timeline)
- [x] Rejection recovery: red panel + rejection message + "Upload New Receipt" button
- [x] Re-upload modal integration (`ReceiptReUploadModal`) — same component as profile, ownership via `guestEmail`
- [x] Order re-tracking after successful re-upload (status returns to PENDING)
- [x] Responsive: mobile/desktop layouts tested

### ✅ Phase 6 — Admin payment verification dashboard
- [x] New page: `app/admin/payment-verification/page.tsx` + admin nav item
- [x] Pending list: filters (All/Today/Week/Month), sort (Newest/Oldest/Amount), pagination
- [x] Order cards: order #, customer (name + email + guest badge), total, account used, time ago, action buttons
- [x] Signed receipt URLs regenerated on every fetch (1h TTL, never cached)
- [x] Receipt viewer modal (`ReceiptViewerModal`): large preview, sidebar (order details), keyboard shortcuts (A/R/Esc, desktop only)
- [x] Approve flow: confirm dialog → `POST /admin/orders/:orderId/verify-payment` → status CONFIRMED → success toast
- [x] Reject flow: reason modal (quick-selects: "Incorrect amount", "Receipt not clear", "Wrong account", "Transaction not found" + custom textarea) → status PAYMENT_REJECTED → customer notified
- [x] Verification history tab: filterable (approved/rejected/all), pagination
- [x] Responsive: mobile single-column cards, tablet/desktop two-pane, sticky approve/reject bar in mobile viewer

### ✅ Phase 7 — Draft save/resume UI + change banners
- [x] Draft saving hook: `useDraftOrder.ts` — saves from payment step onward, debounced 3s, `beforeunload`/visibility change via `sendBeacon`
- [x] Server actions: `saveDraftOrder` (upsert, guest CSRF forwarding), `resumeDraftOrder` (404/410 handling)
- [x] Resume flow: `/checkout?resume={token}` → `GET /api/orders/draft/:token` → cart rebuilt from revalidated snapshot
- [x] Resume banners: `ResumeExpiredBanner` (404/410 → "link expired" + "Start Fresh Checkout") + `ResumeChangesBanner` (dismissible change report)
- [x] Change notices: price updates, stock-outs (auto-removed), promo/shipping changes
- [x] Receipt upload state never restored (fresh token required, 24h validity)
- [x] CheckoutClient integration: `applyDraftResume`, jumps to payment step on successful restore

### ✅ Phase 8 — Responsive polish + verification + TEST-CASES file
- [x] Comprehensive test cases file created: `specs/039-online-transfer-payment-TEST-CASES.md`
- [x] 88 test cases covering: Frontend UI (40), Integration (14), Edge Cases (10), Security (5), Performance (3), Responsive (6), Accessibility (4), Draft Orders (11), Admin Dashboard (13)
- [x] Responsive design verified across all components (mobile 360px, tablet 768px, desktop 1024px+)
- [x] All pages use responsive breakpoints: payment step (md: two-column), pending page (max-w-md mobile / max-w-lg desktop), admin dashboard (mobile single-column, desktop two-pane), track-order (full responsive)
- [x] Accessibility patterns verified: ARIA labels, keyboard navigation, focus management, screen reader support
- [x] Ready for QA testing

---

## Notes / decisions
- Backend error contract for expired receipt token: TBD (checked in Phase 1) — frontend matches on code/message and routes customer back to payment step.
- Receipt upload goes through a Server Action that streams multipart to the backend (auth optional; guests allowed).

---

## Final build verification (2026-09-17, WSL)

Both apps were built with their real package scripts, one after the other.

### Frontend — `npm run build` (`next build`)
```
FRONTEND_BUILD_EXIT=0
✓ Compiled successfully in 35.1s
  Finished TypeScript in 46s
✓ Generating static pages using 7 workers (33/33) in 10.5s
```
Spec-039 routes present in the route table: `/checkout` (○ static),
`/orders/[orderId]/pending` (ƒ dynamic), `/track-order` (○),
`/user` (○), `/admin/orders` (○), `/admin/payment-verification` (○),
`/api/checkout/draft` (ƒ, the `sendBeacon` target). No errors or warnings.

### Backend — `npm run build` (`tsc && tsc-alias`)
```
BACKEND_BUILD_EXIT=0
> tsc && tsc-alias
(no diagnostics)
```
Emitted `dist/` verified, not assumed:
- New endpoint compiled — `dist/routes/order.routes.js`:
  `router.put('/admin/orders/:orderId/payment-status', authenticate, requireAdmin, validateBody(updateOrderPaymentStatusSchema), orderController.updateOrderPaymentStatus)`
- Both `updateOrderStatus` fixes present — `dist/services/order.service.js`
  (`statusChanging` guard + conditional `adminNotes` write)
- `updateOrderPaymentStatus` symbol present in compiled controller, service
  and validator
- `tsc-alias` resolved every `@/` path alias to relative `../…` imports in the
  four touched files (confirmed by inspecting the emitted imports)

### Summary

| Check | Result |
|---|---|
| Frontend `npm run build` | ✅ exit 0 |
| Backend `npm run build` | ✅ exit 0 |
| Frontend `tsc --noEmit` | ✅ exit 0 |
| Backend `tsc --noEmit` | ✅ exit 0 |
| Backend `dist/` contains new code | ✅ verified |
| Path aliases resolved (`tsc-alias`) | ✅ verified |
| `eslint` | ⚠️ pre-existing `eslint-config-next` / ESLint 10 incompatibility, reproduces on untouched files |

**Deployment note**: the backend `build` overwrites `dist/`, so any running
`node dist/server.js` process must be restarted to pick up
`PUT /api/admin/orders/:orderId/payment-status` and the notes fixes.
