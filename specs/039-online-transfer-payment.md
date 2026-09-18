# Spec 039: Online Bank/Wallet Transfer Payment System (Frontend)

**Status**: Production-Ready (Approved for Implementation)
**Created**: 2026-09-10
**Updated**: September 2026 (v2 — revised after cross-spec review, aligned with backend spec 023 v2)
**Frontend Spec**: 039
**Backend Spec**: 023
**Priority**: High
**Related Specs**: 027/028/033 (Guest checkout), 029/032 (Checkout refactoring/flow), 037 (PayFast — future), 038 (Product variants in orders)

---

## Revision History (v2)

| Change | Reason |
|---|---|
| Use existing `BANK_TRANSFER` enum; rename `ONLINE` → `PAYFAST_ONLINE` | Aligns with backend spec 023 v2 and existing types |
| Receipt upload moved to the **payment step** (before order placement), mandatory | Receipts can never be missing at order time; removes the reminder email + job |
| `PAYMENT_REJECTED` status, rejection notice, and re-upload flow added | Admin rejection must notify the customer and offer recovery |
| Guest support via `/track-order` (email + order number) | Reuses the existing, implemented guest tracking pattern |
| Draft-order saving on checkout abandonment (payment step +), resume with server re-validation | Full abandoned-cart recovery loop |
| All pages below are responsive per project convention | Project rule: all pages must work on all devices |

---

## Overview

Extend checkout payments from COD-only to **Bank Transfer** (bank account + Easypaisa / JazzCash / Nayapay mobile wallets): the customer picks an account, transfers money, **uploads the receipt before placing the order** (mandatory), and admin verification moves the order `PENDING → CONFIRMED` or `PENDING → PAYMENT_REJECTED` (customer can re-upload).

The receipt is uploaded in two phases (matching backend spec 023):
1. **Payment step** — file chosen → validated → uploaded to `POST /api/payment/receipts` → backend returns a `receiptToken`
2. **Order placement** — token sent with the order; backend attaches the receipt and creates the order

---

## Type Updates

**`types/api.ts`** (line 327ff):

```typescript
export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'PAYMENT_REJECTED';   // NEW

export type PaymentMethod = 'COD' | 'BANK_TRANSFER' | 'PAYFAST_ONLINE';  // ONLINE → PAYFAST_ONLINE
```

**`lib/validators/checkout.ts`** (line 105):

```typescript
export const paymentMethodSchema = z.enum(['COD', 'BANK_TRANSFER']);

export const paymentAccountSchema = z.enum(['bank', 'easypaisa', 'jazzcash', 'nayapay']);
```

**`useOrderSubmission.ts`** (line 136): update the cast to `'COD' | 'BANK_TRANSFER'` — already correct; add `receiptToken` + `paymentAccountSelected` to the payload when method is `BANK_TRANSFER`.

**Status badge helpers** (wherever order status colors/labels are mapped — orders list, order details, admin orders): add `PAYMENT_REJECTED → red "Payment Rejected"`.

---

## Feature 1: Payment Step — Bank Transfer UI

**File**: `app/(protected)/checkout/components/PaymentStep.tsx` (replaces the "Bank Transfer (Coming Soon)" stub at line 79)

### Layout

```
○ Cash on Delivery (COD)
● Bank Transfer (Bank/Mobile Wallet)
  └─ [Expands when selected]
     ├─ Account Selection (radio cards)
     │   ○ Bank Account — Meezan Bank (…1234)
     │   ○ Easypaisa  (0300-XXXXXXX)
     │   ○ JazzCash   (0300-XXXXXXX)
     │   ○ Nayapay    (0300-XXXXXXX)
     ├─ Selected Account Details panel
     │   • Full account details + copy-to-clipboard buttons
     │   • Amount to transfer shown prominently (order total)
     │   • Hidden _honeypot field
     └─ Receipt Upload
         • Drag & drop + file input fallback
         • JPEG / PNG / WebP / PDF, max 5MB
         • Preview (image thumbnail / PDF icon + name)
         • Remove & re-choose
         • "Continue to Review" disabled until receipt uploaded
```

### Behavior

- **Account list** from `GET /api/payment/bank-details` (public, cached 1h) — never hardcoded.
- **Copy buttons** for each account field, with "Copied!" feedback; masked display (`••••1234`) with a reveal toggle.
- **Amount panel**: current order total, formatted Rs. X,XXX — the exact amount the customer must transfer.
- **Honeypot** (hidden field, `_honeypot`):
  ```tsx
  <input type="text" name="_honeypot" tabIndex={-1} autoComplete="off"
    aria-hidden="true" className="sr-only" onChange={(e) => setHoneypot(e.target.value)} />
  ```
- **Upload gating**: "Continue to Review" stays disabled while method = Bank Transfer and no valid receipt token. Client-side validation (type + size) for instant feedback; server-side validation remains authoritative.

### Responsive

- Mobile: radio cards stack vertically; account panel becomes a single column; copy buttons full-width.
- Desktop (`md+`): two-column layout — account details left, receipt upload right.

---

## Feature 2: Receipt Upload Component

**New file**: `app/(protected)/checkout/components/ReceiptUpload.tsx`

**Props**:
```typescript
interface ReceiptUploadProps {
  receiptToken: string | null;   // from backend after successful upload
  onUploadSuccess: (token: string, meta: { fileType: string }) => void;
  onRemove: () => void;
  uploading: boolean;
  error?: string | null;
}
```

**Flow**:
1. Client-side check (type ∈ {jpeg, png, webp, pdf}, ≤5MB) → inline error if invalid
2. `POST /api/payment/receipts` (multipart: `receipt` + `_honeypot`) via `FormData`
3. On success → show preview + `receiptToken` held in checkout state; on 429/400/500 → show retry

**UX details**:
- Drag-and-drop zone with dashed border; click-to-browse fallback; `accept="image/jpeg,image/png,image/webp,application/pdf"`
- Upload progress indicator; disabled state during submission
- Image preview (thumbnail); PDF shows file icon + name + size
- Remove button destroys the local token; re-upload replaces the token
- Clear error states: wrong type, too large, network failure, rate limited (429 shows "try again in X minutes")

---

## Feature 3: Order Submission (Modified)

**Files**: `app/(protected)/checkout/hooks/useOrderSubmission.ts`, `lib/validators/checkout.ts`

When `paymentMethod === 'BANK_TRANSFER'`:
- Payload adds `paymentAccountSelected` and `receiptToken`
- Validator: method must include `BANK_TRANSFER`; account + token required when method is Bank Transfer
- On **400 "receipt token invalid or expired"** (e.g. token older than 24h): show inline notice **"Your receipt upload expired — please upload it again"**, return the customer to the payment step with receipt state cleared (do not lose shipping/other data)
- On success → route by method:
  - COD → existing success page
  - BANK_TRANSFER → **Order Pending Verification page** (Feature 4)

---

## Feature 4: Order Pending Page

**New file**: `app/(protected)/orders/[orderId]/pending/page.tsx`

**Content**:
- Success checkmark animation
- "Order Placed — Pending Verification" heading
- Order number (prominent, copyable)
- Payment method + selected account
- Receipt status: "Receipt Uploaded ✓" badge
- Expected verification: within 24 hours
- "What happens next" (verify → email → track)
- CTAs: "View Order Status" (profile orders) · "Continue Shopping" (home)

**Responsive**: centered card layout, max-w-md mobile / max-w-lg desktop; all text scales per breakpoint.

**Guest note**: guests are redirected to `/track-order` with order number prefilled (guests can't access `(protected)` pages) — see Feature 5.

---

## Feature 5: Guest Checkout Parity

Guests (spec 027/028/033) get the full Bank Transfer flow:

1. **Bank details + receipt upload** — same public endpoints, no auth needed
2. **After order placement** → redirect to `/track-order?orderNumber={n}` (prefilled) instead of the protected pending page
3. **Tracking & re-upload** — `/track-order` (already implemented: email + order number) gains:
   - Bank Transfer status badges (PENDING verification / PAYMENT_REJECTED)
   - **Re-upload receipt button** when status is `PAYMENT_REJECTED` → modal with `ReceiptUpload` (same component) → `POST /api/orders/:orderId/receipt` with `{ receiptToken, guestEmail }`
4. **Rejected payment email** → links guest customers directly to `/track-order` prefilled

No guest auth wall anywhere in the bank-transfer loop; ownership is proven by email + order number (same trust model as existing tracking).

---

## Feature 6: User Profile — Order Status

**File**: `app/(protected)/user/orders/page.tsx` (+ order details modal/page)

**New statuses**:
- `PENDING` (bank-transfer orders): orange badge **"Payment Verification Pending"**
- `PAYMENT_REJECTED`: red badge **"Payment Rejected**"** + rejection reason shown + actions:
  - "Upload New Receipt" → modal (ReceiptUpload) → `POST /api/orders/:orderId/receipt`
  - "Contact Support" (mailto link)
- Confirmed → existing green badge

**Order details payment section** (bank-transfer orders):
- Account used · verification status · rejection reason (if any)
- Receipt thumbnail (fetched via a small authenticated API route — customers see **only their own** receipt, backend checks ownership)

**Receipt thumbnail route**: `GET /api/orders/:orderId/receipt/thumbnail` — backend verifies ownership (JWT or guest email), then returns a short-TTL signed Cloudinary URL. Never expose raw public IDs to the client.

---

## Feature 7: Admin Payment Verification Dashboard

**New page**: `app/admin/payment-verification/page.tsx` (+ admin nav item "Payment Verification")

### Pending list (main view)

- Filters: `All | Today | This Week | This Month` · sort: `Newest / Oldest / Amount`
- Order cards: order #, customer (name + email, guest badge), amount, account used, time ago, **[View Receipt] [Approve] [Reject]**
- Pagination (page/limit from backend)
- Signed receipt URLs (1h TTL) are regenerated on every fetch — never cached client-side

### Receipt viewer modal

- Large receipt preview (image or PDF download link)
- Sidebar: order number, customer, items, expected amount, account details
- Actions: ✓ Approve (green) · ✗ Reject (red → reason modal)
- Keyboard: `A` approve · `R` reject · `Esc` close
- Approve → confirm dialog ("Confirm approval for Rs. X,XXX?") → `POST /api/admin/orders/:orderId/verify-payment`
- Reject → reason modal: textarea + quick-selects ("Incorrect amount", "Receipt not clear", "Wrong account", "Transaction not found") + custom reason

### Verification history tab

- All verified orders, filterable approved/rejected, showing admin who verified, timestamp, reason

### Responsive

- Desktop: two-pane (list + preview). Tablet: list with modal viewer. Mobile: single column, full-width cards, sticky approve/reject bar in the viewer; keyboard shortcuts disabled on touch.

---

## Feature 8: Draft Orders (Abandoned Checkout Recovery)

### Saving drafts

**Trigger** — when the customer reaches the **payment step** (all checkout data is complete at this point):
- `CheckoutClient` saves/updates a draft via `POST /api/orders/draft` (debounced 3s after any payment-step change; also on `beforeunload`/visibility change via `navigator.sendBeacon`)
- Draft includes guest email when unauthenticated (from the shipping step)

### Resuming

**Route**: `/checkout?resume={token}` (email link target)

- On mount with a `resume` token: `GET /api/orders/draft/:token`
- **404/410** → friendly banner "This checkout link has expired (links last 72 hours)" + "Start Fresh Checkout" button (clears resume param)
- **Success** → prefill all steps from `draftOrder` **but use `revalidated` totals** from the response
- **Change report** (`changes` array) → display a dismissible banner:
  - Price change: "Price updated: [Product] is now Rs. X" 
  - Stock-out: "[Product] is now out of stock — it has been removed" (auto-remove + recompute)
  - Promo/shipping changes: inline notice on the relevant step
- Receipt upload state is never restored — a new receipt is required after resume (fresh token ≤24h validity)
- Prefilled customer jumps straight to the payment step once they confirm the summary

### Anti-annoyance

- If the customer completes the order, the backend upsert semantics (one active draft per identity) mean the completed checkout's draft is replaced on next abandonment; drafts expire in 72h regardless.

---

## API Endpoints Used (Backend Spec 023)

| Endpoint | Used by |
|---|---|
| `GET /api/payment/bank-details` | PaymentStep account list |
| `POST /api/payment/receipts` | ReceiptUpload (pre-upload) |
| `POST /api/orders` (modified) | useOrderSubmission (adds `receiptToken`, `paymentAccountSelected`) |
| `POST /api/orders/:orderId/receipt` | Re-upload after rejection (user profile + track-order) |
| `POST /api/orders/draft` | CheckoutClient abandonment save |
| `GET /api/orders/draft/:token` | Resume flow |
| `GET /api/admin/orders/pending-verification` | Admin dashboard pending list |
| `POST /api/admin/orders/:orderId/verify-payment` | Admin approve/reject |
| `GET /api/admin/orders/verification-history` | Admin history tab |
| `GET /api/orders/:orderId/receipt/thumbnail` | Customer receipt preview |

---

## User Flows

### Flow 1: Successful Bank Transfer Order (registered user)

```
1.  Cart → checkout → payment step
2.  Selects "Bank Transfer" → account cards load
3.  Chooses "Easypaisa" → sees number + copy button + amount
4.  Transfers via wallet app, screenshots receipt
5.  Drops screenshot into ReceiptUpload → token received ✓
6.  "Continue to Review" enabled → reviews → places order
7.  Backend: order PENDING + Payment row + receipt renamed to
    payment-receipts/{orderId}/ → pending email + admin email
8.  Redirect → /orders/{id}/pending page
9.  Admin opens dashboard → views receipt → approves
10. Status → CONFIRMED + Payment.PAID → "Payment Approved" email
11. Profile shows green "Confirmed" badge
```

### Flow 2: Payment Rejected → Recovery

```
1–9. Same as Flow 1
10. Admin rejects ("Incorrect amount" + note)
11. Status → PAYMENT_REJECTED + Payment.FAILED + reason stored
12. Customer gets "Payment Rejected" email: reason + receipt attachment
    + re-upload link
13. Customer (user) → profile orders → red badge + reason →
    "Upload New Receipt" → ReceiptUpload modal → re-upload
14. Customer (guest) → /track-order (email + order #) → same re-upload
15. Backend: status back to PENDING, new receipt attached, admin notified
16. Admin approves → CONFIRMED → approval email
```

### Flow 3: Abandoned Checkout → Recovery

```
1. Customer reaches payment step (draft saved automatically)
2. Closes the tab / navigates away
3. 6h later → abandoned-cart email with resume link (72h validity)
4. Customer clicks /checkout?resume={token}
5. Frontend fetches draft + revalidated totals
6. Prices changed → banner shows updates; out-of-stock items removed
7. Receipt upload (fresh) → order placed → Flow 1 continues
```

### Flow 4: Guest Bank Transfer (end-to-end)

```
1. Guest checkout → same PaymentStep (bank details public)
2. Receipt upload (no auth) → order placed (guestEmail attached)
3. Redirect → /track-order?orderNumber={n} (prefilled)
4. Status + receipt shown after email + order number verification
5. Rejection recovery identical to Flow 2 via /track-order
```

---

## Testing Checklist

### Frontend

- [ ] Payment method toggle: COD ↔ Bank Transfer, correct expand/collapse
- [ ] Account radio cards render from API; masked numbers + reveal + copy
- [ ] Honeypot hidden, included in submissions, empty for real users
- [ ] Receipt upload: valid file succeeds; wrong type / >5MB inline errors; 429 handling
- [ ] Preview (image vs PDF) and remove/re-upload
- [ ] "Continue to Review" disabled without receipt token
- [ ] Order submission includes `receiptToken` + `paymentAccountSelected`
- [ ] Expired-token 400 → returns to payment step with clear message, shipping data intact
- [ ] Pending page (auth) + /track-order redirect (guest)
- [ ] Profile badges: PENDING orange / PAYMENT_REJECTED red + reason
- [ ] Re-upload modal (profile + track-order) → status returns to PENDING
- [ ] Admin dashboard: list, filters, sort, pagination
- [ ] Receipt viewer modal + keyboard shortcuts (desktop)
- [ ] Approve flow + confirm dialog; reject flow + reason modal (quick-select + custom)
- [ ] History tab with filters
- [ ] Draft save on payment-step abandonment (debounce + sendBeacon)
- [ ] Resume: prefill, revalidated totals, change banners, expired link handling
- [ ] Responsive: payment step, pending page, admin dashboard, track-order at 360px / 768px / 1024px / 1440px

### Integration

- [ ] Full auth Bank Transfer checkout (receipt → order → pending page)
- [ ] Full guest Bank Transfer checkout (receipt → order → track-order)
- [ ] Receipt attached & renamed into `payment-receipts/{orderId}/`
- [ ] Admin approval → status + payment consistency + customer email
- [ ] Admin rejection → status + reason + email with receipt attachment
- [ ] Re-upload after rejection → old asset destroyed, PENDING restored, admin notified
- [ ] Draft saved → abandoned email at 6h → resume → price-change banner → order completes with correct totals
- [ ] Expired resume token (72h+) → 410 → fresh checkout path

### Edge Cases

- [ ] Token expiry mid-checkout (customer sits 25h on payment step)
- [ ] Draft resume where every item went out of stock
- [ ] Resume after promo code expired
- [ ] Very large PDF near 5MB; corrupted/mislabeled file (magic-byte rejection surfaces as friendly error)
- [ ] Honeypot triggered (bot) — silent rejection
- [ ] Network drop during receipt upload → retry path
- [ ] Multiple customers uploading simultaneously (no cross-contamination)
- [ ] Admin verifying while customer re-uploads (409 already-verified handling)

> Per project convention, create `specs/039-online-transfer-payment-TEST-CASES.md` after implementation.

---

## Security Considerations (Frontend)

- Receipt tokens are opaque strings; never decode/display the public ID
- Never cache signed receipt URLs (1h TTL); always refetch on view
- `_honeypot` present on every upload/submit form, styled `sr-only`, `aria-hidden`
- No account numbers hardcoded client-side — always from the public bank-details endpoint
- Clear all checkout state (incl. receipt token) after successful order placement or full abandonment/expiry

---

## Dependencies

Backend spec 023 v2 endpoints (all defined there). No new frontend packages — existing `zod`, fetch wrapper, and admin components suffice.

---

## Timeline

| Phase | Days |
|---|---|
| Types + validators + submission updates | 0.5 |
| PaymentStep Bank Transfer UI + ReceiptUpload | 2 |
| Pending page + guest redirect | 1 |
| Profile status badges + re-upload modal | 1.5 |
| Admin verification dashboard | 2.5 |
| Draft save/resume UI + change banners | 1.5 |
| Responsive polish + testing | 1.5 |

**Total**: ~10.5 days (backend ~12.5 days; ~4 days of overlap feasible — combined ~19 days)

---

## Production deployment gate (BLOCKING)

The backend's Prisma **migration-history repair** has been applied to the development
database only — production is still drifted. Two conditions must both hold before this
frontend branch merges to production:

1. The spec 039 / 040 test cases have **passed** on the tested build, and
2. the backend's production repair + `prisma migrate deploy` has completed
   (`npx prisma migrate resolve --applied 0_baseline`, delete the 7 stale
   `_prisma_migrations` rows, then `migrate deploy`).

Canonical procedure and verification queries: **backend spec 040 §12**; the backend
gate repeat lives in **spec 023** ("Production deployment — migration history gate").

This frontend branch must not merge ahead of that repair, because the account-area work
(spec 040) depends on endpoints and a `wishlist_items` migration that the same
`migrate deploy` run applies.

---

## Sign-off

- [x] Aligned with backend spec 023 v2 (enums, endpoints, two-phase receipt, draft resume contract)
- [x] Guest parity via /track-order pattern
- [x] Receipt mandatory before checkout (no reminder flow)
- [x] PAYMENT_REJECTED recovery loop (user + guest)
- [x] All new pages responsive
- [ ] Product Owner Approval
- [ ] UI/UX Review Completed
- [ ] **Backend production migration repair completed** (see the gate above) — required before merging to production
