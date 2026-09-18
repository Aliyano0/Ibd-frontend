# Test Cases: Online Bank Transfer Payment System (Spec 039)

**Frontend Spec**: 039
**Backend Spec**: 023
**Status**: Ready for Testing
**Last Updated**: 2026-09-16

---

## Test Environment Setup

### Prerequisites
- Backend API running with bank transfer endpoints implemented
- Cloudinary configured with authenticated assets
- Admin account with verification permissions
- Test bank account details configured in backend env vars
- SMTP configured for email verification (or email logs monitored)

### Test Data
- **Test Products**: At least 3 products with stock, varying prices
- **Test Users**: 
  - Authenticated user account
  - Admin account
  - Guest checkout (no account)
- **Test Payment Accounts**: Bank, Easypaisa, JazzCash, Nayapay configured
- **Test Receipt Files**:
  - Valid: JPEG (< 5MB), PNG (< 5MB), PDF (< 5MB)
  - Invalid: 10MB image, .txt file, corrupted image

---

## Phase 1: Payment Step - Bank Transfer UI

### TC-001: Payment Method Selection
**Steps**:
1. Navigate to checkout → payment step
2. Observe COD and Bank Transfer options

**Expected**:
- ✅ Both payment methods visible
- ✅ Bank Transfer option expands when selected
- ✅ COD option collapses when Bank Transfer selected
- ✅ Smooth transition animation

**Status**: [X] Pass [ ] Fail

---

### TC-002: Account List Loading
**Steps**:
1. Select Bank Transfer payment method
2. Observe account cards rendering

**Expected**:
- ✅ All configured accounts load from `/api/payment/bank-details`
- ✅ Bank account shows: name, account number (masked), branch
- ✅ Mobile wallets show: provider name, number (masked)
- ✅ No hardcoded account data in client code
- ✅ 1h cache working (check Network tab - subsequent loads from cache)

**Status**: [X] Pass [ ] Fail

---

### TC-003: Account Selection & Details Display
**Steps**:
1. Select Bank Transfer
2. Click on Easypaisa account radio
3. Observe account details panel

**Expected**:
- ✅ Radio button checked
- ✅ Full account details displayed
- ✅ Copy buttons present for each field
- ✅ Numbers masked by default (••••1234)
- ✅ "Amount to Transfer" shows order total prominently
- ✅ Reveal toggle works (unmasks full number)

**Status**: [X] Pass [ ] Fail

---

### TC-004: Copy to Clipboard Functionality
**Steps**:
1. Select any payment account
2. Click "Copy" button next to account number
3. Paste into text editor

**Expected**:
- ✅ Full unmasked value copied
- ✅ "Copied!" feedback shown briefly
- ✅ Button returns to normal state after 2s

**Status**: [X] Pass [ ] Fail

---

### TC-005: Honeypot Field (Anti-Bot)
**Steps**:
1. Inspect payment step HTML
2. Look for `_honeypot` field

**Expected**:
- ✅ Hidden input field present
- ✅ `aria-hidden="true"`
- ✅ `sr-only` or visually hidden class
- ✅ `tabIndex={-1}`
- ✅ `autoComplete="off"`

**Status**: [X] Pass [ ] Fail

---

## Phase 2: Receipt Upload Component

### TC-006: Valid Receipt Upload (JPEG)
**Steps**:
1. Select Bank Transfer + account
2. Drag a valid JPEG (< 5MB) to upload zone
3. Wait for upload to complete

**Expected**:
- ✅ Client-side validation passes
- ✅ Upload progress indicator shows
- ✅ Success: image thumbnail preview displayed
- ✅ Receipt token stored (check form state)
- ✅ "Continue to Review" button enabled
- ✅ Network: `POST /api/payment/receipts` → 200

**Status**: [X] Pass [ ] Fail

---

### TC-007: Valid Receipt Upload (PNG)
**Steps**: Same as TC-006 with PNG file

**Expected**: Same as TC-006

**Status**: [X] Pass [ ] Fail

---

### TC-008: Valid Receipt Upload (PDF)
**Steps**:
1. Upload a valid PDF receipt (< 5MB)

**Expected**:
- ✅ Client-side validation passes
- ✅ Upload succeeds
- ✅ PDF icon + filename + size displayed (not thumbnail)
- ✅ "Continue to Review" enabled

**Status**: [X] Pass [ ] Fail

---

### TC-009: Invalid File Type (TXT)
**Steps**:
1. Attempt to upload a .txt file

**Expected**:
- ✅ Client-side validation blocks upload
- ✅ Error message: "Only JPEG, PNG, WebP, or PDF allowed"
- ✅ No API request sent

**Status**: [X] Pass [ ] Fail

---

### TC-010: File Too Large (> 5MB)
**Steps**:
1. Attempt to upload a 7MB image

**Expected**:
- ✅ Client-side validation blocks
- ✅ Error: "File must be less than 5MB"
- ✅ No API request

**Status**: [X] Pass [ ] Fail

---

### TC-011: Upload Network Failure
**Steps**:
1. Disconnect network
2. Attempt receipt upload
3. Reconnect network

**Expected**:
- ✅ Network error displayed
- ✅ Retry option available
- ✅ User can retry without re-selecting file

**Status**: [X] Pass [ ] Fail

---

### TC-012: Rate Limit Handling (429)
**Steps**:
1. Upload receipts rapidly (trigger rate limit)
2. Observe 429 response

**Expected**:
- ✅ Friendly 429 message showing the real retry window (per spec 039: "429 shows
  \"try again in X minutes\""), rendered from `error.details.retryAfter` — for the
  1-hour receipt window: "Too many attempts — please try again in about an hour."
  (spec 023 fixes the receipt limit at 10/IP/hour, so the earlier
  "in a few minutes" wording was inconsistent with the limiter's actual window)
- ✅ Body is the standard JSON error envelope (`RATE_LIMIT_EXCEEDED` +
  `details.retryAfter`), not raw text (never sent as `text/html`)
- ✅ Retry option available after cooldown
- ✅ The CAUTION from the first run ("rate limiting not triggered on other
  operations") was a stale backend build — the running `dist/` predated the JSON
  429 envelope; rebuild + restart resolves it

**Status**: [ ] Pass [ ] Fail — *re-test after backend rebuild; expectation text
corrected 2026-09-18 to match spec 023's documented 10/IP/hour receipt window*

---

### TC-013: Receipt Remove & Re-upload
**Steps**:
1. Upload a receipt successfully
2. Click "Remove" button
3. Upload a different receipt

**Expected**:
- ✅ First preview removed
- ✅ Token cleared from state
- ✅ "Continue to Review" disabled after removal
- ✅ Second upload succeeds
- ✅ New token stored
- ✅ "Continue to Review" re-enabled

**Status**: [X] Pass [ ] Fail

---

### TC-014: Continue Button Gating
**Steps**:
1. Select Bank Transfer + account (no receipt)
2. Try to proceed to review

**Expected**:
- ✅ "Continue to Review" disabled
- ✅ Visual indication (grayed out, cursor not-allowed)
- ✅ Enabled only after successful receipt upload

**Status**: [X] Pass [ ] Fail

---

## Phase 3: Order Submission

### TC-015: Successful Bank Transfer Order (Authenticated)
**Steps**:
1. Complete checkout as logged-in user
2. Select Bank Transfer + Easypaisa
3. Upload receipt
4. Review and place order

**Expected**:
- ✅ Order created successfully
- ✅ Payload includes: `paymentMethod: 'BANK_TRANSFER'`, `paymentAccountSelected: 'easypaisa'`, `receiptToken`
- ✅ Order status: PENDING
- ✅ Redirect to `/orders/{orderId}/pending`
- ✅ Pending verification email received

**Status**: [X] Pass [ ] Fail

---

### TC-016: Successful Bank Transfer Order (Guest)
**Steps**:
1. Guest checkout flow
2. Bank Transfer + Bank Account
3. Upload receipt
4. Place order

**Expected**:
- ✅ Order created with guest email
- ✅ Redirect to `/track-order?orderNumber={n}` (prefilled)
- ✅ Guest can track order with email + order number
- ✅ Pending email sent to guest email

**Status**: [X] Pass [ ] Fail

---

### TC-017: Expired Receipt Token (25h old)
**Scenario**: Customer sits on payment step for 25 hours before placing order

**Steps**:
1. Upload receipt
2. Wait for token expiry (backend: 24h) OR mock expired token
3. Attempt to place order

**Expected**:
- ✅ 400 error: "Receipt token invalid or expired"
- ✅ Customer returned to payment step
- ✅ Error toast: "Your receipt upload expired — please upload it again"
- ✅ Receipt state cleared
- ✅ Shipping data intact
- ✅ User can re-upload and complete order

**Status**: [ ] Pass [ ] Fail

---

### TC-018: COD Order Still Works (No Regression)
**Steps**:
1. Complete checkout with COD
2. Place order

**Expected**:
- ✅ Order created successfully
- ✅ Status: PENDING or CONFIRMED (per existing logic)
- ✅ Redirect to existing COD success page
- ✅ No bank transfer fields in payload

**Status**: [X] Pass [ ] Fail

---

## Phase 4: Order Pending Page (Authenticated)

### TC-019: Pending Page Display
**Steps**:
1. Place bank transfer order as authenticated user
2. View `/orders/{orderId}/pending`

**Expected**:
- ✅ Success checkmark animation
- ✅ "Order Placed — Pending Verification" heading
- ✅ Order number (copyable)
- ✅ Payment method + selected account displayed
- ✅ "Receipt Uploaded ✓" badge
- ✅ "Verification within 24 hours" notice
- ✅ "What happens next" section
- ✅ CTAs: "View Order Status", "Continue Shopping"

**Status**: [X] Pass [ ] Fail

---

### TC-020: Pending Page - Copy Order Number
**Steps**:
1. On pending page, click copy icon next to order number
2. Paste

**Expected**:
- ✅ Order number copied to clipboard
- ✅ "Copied!" feedback

**Status**: [X] Pass [ ] Fail

---

### TC-021: Guest Cannot Access Protected Pending Page
**Steps**:
1. Place order as guest
2. Manually navigate to `/orders/{orderId}/pending`

**Expected**:
- ✅ Redirect to login or access denied
- ✅ Guests redirected to `/track-order` instead

**Status**: [X] Pass [ ] Fail

---

## Phase 5: Guest Track Order

### TC-022: Track Order - PENDING Bank Transfer
**Steps**:
1. Place guest bank transfer order
2. Go to `/track-order`
3. Enter email + order number

**Expected**:
- ✅ Order details displayed
- ✅ Status badge: orange "Payment Verification Pending"
- ✅ Orange notice: "Your transfer receipt is being verified — usually within 24 hours"
- ✅ Order items, total, shipping address shown

**Status**: [X] Pass [ ] Fail

---

### TC-023: Track Order - PAYMENT_REJECTED
**Steps**:
1. Admin rejects a guest order
2. Guest tracks order

**Expected**:
- ✅ Status badge: red "Payment Rejected"
- ✅ Red panel with rejection message
- ✅ "Upload New Receipt" button visible
- ✅ "Contact Support" mailto link

**Status**: [X] Pass [ ] Fail

---

### TC-024: Guest Re-upload Receipt
**Steps**:
1. On rejected order (track-order), click "Upload New Receipt"
2. Upload new receipt in modal
3. Submit

**Expected**:
- ✅ Modal opens with `ReceiptUpload` component
- ✅ Upload succeeds
- ✅ `POST /api/orders/:orderId/receipt` with `guestEmail`
- ✅ Modal closes, success toast
- ✅ Order re-tracked automatically
- ✅ Status: back to PENDING
- ✅ Admin notified of re-upload

**Status**: [X] Pass [ ] Fail

---

### TC-025: Guest Cannot Re-upload Another's Order
**Steps**:
1. Guest A places order
2. Guest B tries to track with Guest A's order number but Guest B's email

**Expected**:
- ✅ Track fails: "Order not found"
- ✅ No order details exposed

**Status**: [X] Pass [ ] Fail

---

## Phase 6: User Profile Orders

### TC-026: Profile - PENDING Bank Transfer Badge
**Steps**:
1. Authenticated user views profile orders
2. Find a PENDING bank transfer order

**Expected**:
- ✅ Orange badge: "Payment Verification Pending"
- ✅ Badge visible in orders list and expanded view

**Status**: [X] Pass [ ] Fail

---

### TC-027: Profile - PAYMENT_REJECTED Badge + Actions
**Steps**:
1. Admin rejects order
2. User views order in profile

**Expected**:
- ✅ Red badge: "Payment Rejected"
- ✅ Rejection reason displayed
- ✅ "Upload New Receipt" button
- ✅ "Contact Support" mailto link

**Status**: [X] Pass [ ] Fail

---

### TC-028: Profile - Re-upload Receipt (Auth User)
**Steps**:
1. On rejected order, click "Upload New Receipt"
2. Upload receipt, submit

**Expected**:
- ✅ Modal opens
- ✅ Upload succeeds
- ✅ `POST /api/orders/:orderId/receipt` (JWT auth, no guestEmail)
- ✅ Success toast, orders refetch
- ✅ Status: PENDING
- ✅ Badge updates to orange "Pending"

**Status**: [X] Pass [ ] Fail

---

### TC-029: Profile - Receipt Thumbnail Preview
**Steps**:
1. View bank transfer order details (PENDING or CONFIRMED)
2. Find payment section with receipt thumbnail

**Expected**:
- ✅ Account used displayed
- ✅ Verification status badge
- ✅ Receipt thumbnail (image) OR PDF download link
- ✅ Signed URL from `GET /orders/:orderId/receipt/thumbnail`
- ✅ User can only see their own receipt

**Status**: [X] Pass [ ] Fail

---

### TC-030: Profile - User Cannot See Other User's Receipt
**Steps**:
1. User A places order
2. User B tries `GET /orders/{userA-orderId}/receipt/thumbnail`

**Expected**:
- ✅ 403 Forbidden or 404 Not Found
- ✅ No receipt URL returned

**Status**: [X] Pass [ ] Fail

---

## Phase 7: Admin Payment Verification Dashboard

### TC-031: Admin Dashboard Access
**Steps**:
1. Navigate to `/admin/payment-verification` as admin
2. Observe page load

**Expected**:
- ✅ Page accessible (admin auth required)
- ✅ Pending tab active by default
- ✅ Pending orders list displayed

**Status**: [X] Pass [ ] Fail

---

### TC-032: Non-Admin Cannot Access Dashboard
**Steps**:
1. Navigate to `/admin/payment-verification` as regular user

**Expected**:
- ✅ 403 Forbidden or redirect to home
- ✅ No admin data exposed

**Status**: [X] Pass [ ] Fail

---

### TC-033: Pending List - Filters & Sort
**Steps**:
1. Open admin dashboard
2. Test filters: All, Today, This Week, This Month
3. Test sort: Newest, Oldest, Amount

**Expected**:
- ✅ Each filter refetches with correct query params
- ✅ List updates accordingly
- ✅ Sort order changes list
- ✅ Pagination resets to page 1 on filter/sort change

**Status**: [X] Pass [ ] Fail

---

### TC-034: Pending List - Order Cards Display
**Steps**:
1. View pending list with at least 3 orders

**Expected**:
- ✅ Order number, customer name, email
- ✅ Guest badge for guest orders
- ✅ Total amount
- ✅ Account used (Bank/Easypaisa/etc.)
- ✅ Time ago (e.g., "2h ago")
- ✅ [View Receipt] [Approve] [Reject] buttons

**Status**: [X] Pass [ ] Fail

---

### TC-035: Receipt Viewer Modal - Open
**Steps**:
1. Click "View Receipt" on any pending order

**Expected**:
- ✅ Modal opens
- ✅ Receipt image displayed OR PDF download link
- ✅ Sidebar: order #, customer, items, expected amount, account details
- ✅ ✓ Approve (green) and ✗ Reject (red) buttons
- ✅ Keyboard shortcuts work (desktop): A = approve, R = reject, Esc = close

**Status**: [X] Pass [ ] Fail

---

### TC-036: Receipt URLs Regenerated (Not Cached)
**Steps**:
1. View receipt in modal
2. Close modal, wait 2 min
3. Open same receipt again
4. Check Network tab

**Expected**:
- ✅ New `GET /admin/orders/pending-verification` request
- ✅ Fresh signed URL in response (different from previous)
- ✅ 1h TTL on signed URLs

**Status**: [X] Pass [ ] Fail

---

### TC-037: Approve Payment Flow
**Steps**:
1. View receipt
2. Click "Approve"
3. Confirm in dialog

**Expected**:
- ✅ Confirm dialog: "Confirm approval for Rs. X,XXX?"
- ✅ On confirm: `POST /admin/orders/:orderId/verify-payment` with `approved: true`
- ✅ Success toast: "Payment approved for #... — customer notified"
- ✅ Modal closes
- ✅ Pending list refreshes (order removed)
- ✅ Customer receives "Payment Approved" email
- ✅ Order status: CONFIRMED

**Status**: [X] Pass [ ] Fail

---

### TC-038: Reject Payment Flow - Quick Select Reason
**Steps**:
1. View receipt
2. Click "Reject"
3. Select "Incorrect amount" from quick-selects
4. Submit

**Expected**:
- ✅ Reason modal opens
- ✅ Quick-select buttons: "Incorrect amount", "Receipt not clear", "Wrong account", "Transaction not found"
- ✅ Selected reason populates textarea
- ✅ `POST /admin/orders/:orderId/verify-payment` with `approved: false`, `rejectionReason: "Incorrect amount"`
- ✅ Success toast: "Payment rejected for #... — customer notified"
- ✅ Order status: PAYMENT_REJECTED
- ✅ Customer receives "Payment Rejected" email with reason

**Status**: [ ] Pass [X] Fail

---

### TC-039: Reject Payment Flow - Custom Reason
**Steps**:
1. Reject order
2. Enter custom reason in textarea
3. Submit

**Expected**:
- ✅ Custom reason sent to backend
- ✅ Same approval flow as TC-038
- ✅ Customer sees custom reason in email + profile

**Status**: [X] Pass [ ] Fail

---

### TC-040: Reject Without Reason (Validation)
**Steps**:
1. Click Reject
2. Leave reason empty
3. Try to submit

**Expected**:
- ✅ Client-side validation: "Reason required"
- ✅ Submit button disabled until reason entered
- ✅ Backend enforces: 400 "Rejection reason required"

**Status**: [X] Pass [ ] Fail

---

### TC-041: Verify Already-Verified Order (409 Conflict)
**Steps**:
1. Admin A approves order
2. Admin B tries to approve/reject same order

**Expected**:
- ✅ Backend: 409 "Order already verified"
- ✅ Toast error: message from backend
- ✅ Modal closes, list refreshes (order removed from pending)

**Status**: [X] Pass [ ] Fail

---

### TC-042: Keyboard Shortcuts (Desktop)
**Steps**:
1. Open receipt viewer on desktop
2. Press "A" key
3. Cancel, press "R" key
4. Cancel, press "Esc"

**Expected**:
- ✅ "A" triggers approve dialog
- ✅ "R" triggers reject modal
- ✅ "Esc" closes modal
- ✅ Shortcuts disabled on mobile/touch devices

**Status**: [X] Pass [ ] Fail

---

### TC-043: Verification History Tab
**Steps**:
1. Click "History" tab
2. Observe verified orders list

**Expected**:
- ✅ All verified orders (approved + rejected) shown
- ✅ Filters: All / Approved / Rejected
- ✅ Admin who verified + timestamp displayed
- ✅ Rejection reason shown for rejected orders
- ✅ Pagination working

**Status**: [X] Pass [ ] Fail

---

## Phase 8: Draft Orders (Abandoned Checkout)

### TC-044: Draft Auto-Save on Payment Step
**Steps**:
1. Complete shipping step
2. Reach payment step
3. Select payment method
4. Wait 3+ seconds (debounce)
5. Check Network tab

**Expected**:
- ✅ `POST /api/orders/draft` triggered after 3s idle
- ✅ Draft includes: shipping, billing, items, payment method, totals
- ✅ Upsert semantics: subsequent saves update same draft

**Status**: [ ] Pass [X] Fail

---

### TC-045: Draft Save on Page Unload (beforeunload)
**Steps**:
1. Reach payment step
2. Close browser tab immediately

**Expected**:
- ✅ `navigator.sendBeacon` to `/api/checkout/draft` fires
- ✅ Draft saved even if page closes quickly
- ✅ Check backend: draft row exists with correct data

**Status**: [ ] Pass [X] Fail

---

### TC-046: Resume Valid Draft Link
**Steps**:
1. Abandon checkout at payment step (draft saved)
2. Open `/checkout?resume={token}` (from email or manual)

**Expected**:
- ✅ `GET /api/orders/draft/:token` succeeds
- ✅ Cart rebuilt from draft items
- ✅ Shipping/billing prefilled
- ✅ Payment method selected
- ✅ Revalidated totals applied (not draft snapshot)
- ✅ Customer jumps to payment step
- ✅ Resume param cleared from URL

**Status**: [ ] Pass [X] Fail

---

### TC-047: Resume - Price Change Banner
**Scenario**: Product price increased since abandonment

**Steps**:
1. Backend increases product price
2. Resume draft link

**Expected**:
- ✅ Blue banner: "Your saved checkout was restored with a few updates"
- ✅ Notice: "Price updated: [Product] is now Rs. X"
- ✅ Cart shows new price
- ✅ Total recalculated with new price
- ✅ Banner dismissible

**Status**: [ ] Pass [X] Fail

---

### TC-048: Resume - Out of Stock Item Removed
**Scenario**: Product went out of stock

**Steps**:
1. Backend marks product as out of stock
2. Resume draft

**Expected**:
- ✅ Banner notice: "Item removed: [Product] is now out of stock"
- ✅ Item auto-removed from cart
- ✅ Total recalculated
- ✅ Checkout proceeds with remaining items

**Status**: [ ] Pass [ ] Fail

---

### TC-049: Resume - Promo Code Expired
**Scenario**: Promo code expired since abandonment

**Steps**:
1. Draft saved with active promo
2. Backend expires promo
3. Resume draft

**Expected**:
- ✅ Banner: "Promo code: [Code] has expired and was removed"
- ✅ Discount = 0
- ✅ Total recalculated without discount

**Status**: [ ] Pass [ ] Fail

---

### TC-050: Resume - Expired Link (410 Gone)
**Steps**:
1. Wait 73+ hours (or mock expired draft)
2. Try to resume

**Expected**:
- ✅ `GET /api/orders/draft/:token` → 410 Gone
- ✅ Amber banner: "This checkout link has expired (links last 72 hours)"
- ✅ "Start Fresh Checkout" button clears resume param
- ✅ Fresh checkout flow begins

**Status**: [ ] Pass [ ] Fail

---

### TC-051: Resume - Every Item Out of Stock
**Steps**:
1. All draft items go out of stock
2. Resume

**Expected**:
- ✅ Banner: "This checkout link has expired" (or custom "Items no longer available")
- ✅ Cart empty
- ✅ Redirect to cart or shop

**Status**: [ ] Pass [ ] Fail

---

### TC-052: Resume - Receipt Not Restored
**Steps**:
1. Abandon after uploading receipt
2. Resume draft

**Expected**:
- ✅ Receipt token NOT restored (security: 24h validity)
- ✅ Receipt upload state empty
- ✅ User must upload fresh receipt before placing order

**Status**: [ ] Pass [ ] Fail

---

### TC-053: Abandoned Cart Email Sent (6h)
**Steps**:
1. Abandon checkout at payment step
2. Wait 6 hours (or trigger cron job manually)

**Expected**:
- ✅ Email sent to user/guest email
- ✅ Subject: "Complete Your Order" or similar
- ✅ Cart summary (product names, quantities)
- ✅ Resume link: `/checkout?resume={token}`
- ✅ 72h expiry note
- ✅ `List-Unsubscribe` header present

**Status**: [ ] Pass [ ] Fail

---

### TC-054: Draft Not Saved After Order Placed
**Steps**:
1. Complete order
2. Check backend

**Expected**:
- ✅ No draft saved post-order (or existing draft replaced)
- ✅ Customer doesn't get abandoned cart email

**Status**: [ ] Pass [ ] Fail

---

## Responsive Testing

### TC-055: Mobile - Payment Step (360px)
**Steps**:
1. Open checkout on mobile (360px width)
2. View Bank Transfer payment step

**Expected**:
- ✅ Account radio cards stack vertically
- ✅ Account details single column
- ✅ Copy buttons full-width
- ✅ Receipt upload zone sized appropriately
- ✅ "Continue to Review" button full-width
- ✅ All text readable, no overflow

**Status**: [ ] Pass [ ] Fail

---

### TC-056: Tablet - Payment Step (768px)
**Steps**: View payment step on tablet

**Expected**:
- ✅ Two-column layout (details left, receipt right) starts at md breakpoint
- ✅ All interactive elements accessible

**Status**: [ ] Pass [ ] Fail

---

### TC-057: Mobile - Order Pending Page
**Steps**: View pending page on mobile

**Expected**:
- ✅ Centered card, max-w-md
- ✅ Copyable order number works on mobile
- ✅ CTAs stack vertically
- ✅ All text readable

**Status**: [ ] Pass [ ] Fail

---

### TC-058: Mobile - Track Order
**Steps**: Use track order on mobile

**Expected**:
- ✅ Form inputs full-width
- ✅ Status badges readable
- ✅ Upload receipt button accessible
- ✅ Modal fits screen

**Status**: [ ] Pass [ ] Fail

---

### TC-059: Mobile - Admin Dashboard
**Steps**: Open admin dashboard on mobile

**Expected**:
- ✅ Single-column order cards
- ✅ Receipt viewer: full-screen modal
- ✅ Sticky approve/reject bar at bottom
- ✅ Keyboard shortcuts disabled
- ✅ Filters/sort accessible

**Status**: [ ] Pass [ ] Fail

---

### TC-060: Desktop - Admin Dashboard (1440px)
**Steps**: View admin dashboard on large desktop

**Expected**:
- ✅ Two-pane layout option (list + preview)
- ✅ Receipt viewer modal sized appropriately
- ✅ Keyboard shortcuts work

**Status**: [ ] Pass [ ] Fail

---

## Integration Tests

### TC-061: Full Auth User Flow (End-to-End)
**Steps**:
1. Logged-in user adds items to cart
2. Checkout → shipping → payment (Bank Transfer + Easypaisa)
3. Upload receipt
4. Place order
5. Admin approves
6. User checks profile

**Expected**:
- ✅ Receipt attached to order, renamed to `payment-receipts/{orderId}/receipt`
- ✅ Order status: PENDING → CONFIRMED
- ✅ Payment status: PENDING → PAID
- ✅ Customer approval email received
- ✅ Profile shows green "Confirmed" badge

**Status**: [ ] Pass [ ] Fail

---

### TC-062: Full Guest Flow (End-to-End)
**Steps**:
1. Guest checkout
2. Bank Transfer + receipt
3. Place order
4. Track order (/track-order)
5. Admin rejects
6. Guest re-uploads
7. Admin approves

**Expected**:
- ✅ Guest order created with guestEmail
- ✅ Guest can track with email + order number
- ✅ Rejection email received
- ✅ Guest re-upload succeeds (ownership via guestEmail)
- ✅ Approval email received
- ✅ Status: PAYMENT_REJECTED → PENDING → CONFIRMED

**Status**: [ ] Pass [ ] Fail

---

### TC-063: Receipt Renamed After Order Creation
**Steps**:
1. Upload receipt (check Cloudinary: asset in `tmp/`)
2. Place order
3. Check Cloudinary after order created

**Expected**:
- ✅ Receipt moved from `payment-receipts/tmp/` to `payment-receipts/{orderId}/receipt`
- ✅ Asset type: `authenticated`
- ✅ If rename fails, asset remains in tmp but order still created

**Status**: [ ] Pass [ ] Fail

---

### TC-064: Old Receipt Destroyed on Re-upload
**Steps**:
1. Admin rejects order
2. Customer re-uploads receipt
3. Check Cloudinary

**Expected**:
- ✅ Old receipt asset destroyed
- ✅ New receipt attached, renamed to `payment-receipts/{orderId}/receipt-{n}`
- ✅ `Payment.receiptPublicId` updated

**Status**: [ ] Pass [ ] Fail

---

### TC-065: Admin Re-Upload Notification
**Steps**:
1. Customer re-uploads after rejection
2. Check admin email

**Expected**:
- ✅ Admin receives "New receipt submitted" email
- ✅ Order appears back in pending queue

**Status**: [ ] Pass [ ] Fail

---

### TC-066: Draft Resume - Price + Stock Changes
**Steps**:
1. Abandon checkout with 2 items
2. Backend: increase price of Item A, mark Item B out of stock
3. Resume draft

**Expected**:
- ✅ Banner shows both changes
- ✅ Item A: new price applied
- ✅ Item B: removed from cart
- ✅ Total: recalculated
- ✅ Order completes with correct values

**Status**: [ ] Pass [ ] Fail

---

### TC-067: Abandoned Email → Resume → Complete Order
**Steps**:
1. Abandon at payment step
2. Receive abandoned email after 6h
3. Click resume link
4. Complete order

**Expected**:
- ✅ Resume link works
- ✅ All data prefilled
- ✅ Fresh receipt uploaded
- ✅ Order placed successfully

**Status**: [ ] Pass [ ] Fail

---

## Edge Cases

### TC-068: Token Expiry Mid-Checkout (25h Idle)
**Scenario**: Customer opens checkout, gets distracted for 25+ hours

**Steps**:
1. Upload receipt
2. Mock 25h passage (or wait)
3. Place order

**Expected**:
- ✅ 400 "Receipt token invalid or expired"
- ✅ Back to payment step, receipt cleared
- ✅ Customer can re-upload and complete

**Status**: [ ] Pass [ ] Fail

---

### TC-069: Corrupted/Mislabeled File (Magic Byte Check)
**Steps**:
1. Rename a .txt file to .jpg
2. Upload as receipt

**Expected**:
- ✅ Backend magic-byte check fails
- ✅ 400 error: "Invalid file type"
- ✅ Friendly error shown to customer

**Status**: [ ] Pass [ ] Fail

---

### TC-070: Honeypot Triggered (Bot Detection)
**Steps**:
1. Programmatically fill `_honeypot` field with value
2. Submit receipt/order

**Expected**:
- ✅ Backend silently rejects (400 or generic error)
- ✅ Submission logged as potential bot
- ✅ No order created, no receipt uploaded

**Status**: [ ] Pass [ ] Fail

---

### TC-071: Multiple Customers Uploading Simultaneously
**Steps**:
1. 5 customers upload receipts at same time
2. All place orders

**Expected**:
- ✅ No cross-contamination (each gets own token)
- ✅ All orders created with correct receipts
- ✅ No race conditions

**Status**: [ ] Pass [ ] Fail

---

### TC-072: Admin Verifying While Customer Re-uploads
**Scenario**: Admin approves order at same moment customer re-uploads

**Steps**:
1. Admin clicks "Approve"
2. Customer clicks "Upload New Receipt" simultaneously
3. Both submit

**Expected**:
- ✅ First to reach backend wins
- ✅ Second gets 409 "already verified" or appropriate error
- ✅ No data corruption

**Status**: [ ] Pass [ ] Fail

---

### TC-073: Very Large PDF (4.9 MB)
**Steps**:
1. Upload a valid PDF sized 4.9 MB

**Expected**:
- ✅ Client allows (under 5MB)
- ✅ Backend accepts
- ✅ Upload succeeds

**Status**: [ ] Pass [ ] Fail

---

### TC-074: Network Drop During Receipt Upload
**Steps**:
1. Start upload
2. Kill network mid-upload
3. Reconnect

**Expected**:
- ✅ Upload fails with network error
- ✅ Retry option available
- ✅ Retry succeeds on reconnect

**Status**: [ ] Pass [ ] Fail

---

### TC-075: Resume Draft - All Items Price Increased
**Steps**:
1. Draft with 3 items
2. All prices increase
3. Resume

**Expected**:
- ✅ Banner shows all price changes
- ✅ All new prices applied
- ✅ Total recalculated
- ✅ No data loss

**Status**: [ ] Pass [ ] Fail

---

### TC-076: Resume Draft - Expired Promo + Out of Stock Item
**Steps**:
1. Draft with promo + 2 items
2. Promo expires, 1 item out of stock
3. Resume

**Expected**:
- ✅ Banner shows both changes
- ✅ Promo removed
- ✅ Item removed
- ✅ Total correct

**Status**: [ ] Pass [ ] Fail

---

## Security Tests

### TC-077: Receipt URL Not Cached Client-Side
**Steps**:
1. Admin views receipt
2. Check browser storage (localStorage, sessionStorage, cookies)
3. Check component state

**Expected**:
- ✅ No signed URL stored client-side
- ✅ Fresh URL fetched on every modal open
- ✅ 1h TTL honored

**Status**: [ ] Pass [ ] Fail

---

### TC-078: Receipt Token Cannot Be Decoded
**Steps**:
1. Capture `receiptToken` from upload response
2. Attempt to decode/parse

**Expected**:
- ✅ Token is opaque (HMAC: `publicId.signature`)
- ✅ No exposed public ID directly
- ✅ Cannot be tampered with (signature verification required)

**Status**: [ ] Pass [ ] Fail

---

### TC-079: CSRF Token Required for Guest Orders
**Steps**:
1. Guest checkout without CSRF token
2. Attempt to place order

**Expected**:
- ✅ 403 Forbidden or CSRF error
- ✅ Backend enforces CSRF for guest requests

**Status**: [ ] Pass [ ] Fail

---

### TC-080: Admin-Only Endpoints Secured
**Steps**:
1. Regular user attempts `GET /api/admin/orders/pending-verification`
2. Guest attempts same

**Expected**:
- ✅ 403 Forbidden
- ✅ No data returned

**Status**: [X] Pass [ ] Fail

---

### TC-081: Receipt Token Reuse Prevention
**Steps**:
1. Upload receipt (get token)
2. Place order with token
3. Attempt to use same token for another order

**Expected**:
- ✅ Backend validates token hasn't been consumed
- ✅ 400 error or token expired

**Status**: [X] Pass [ ] Fail

---

## Performance Tests

### TC-082: Bank Details Cache (1h)
**Steps**:
1. Load payment step (bank details fetched)
2. Reload page within 1h
3. Check Network tab

**Expected**:
- ✅ First load: API request
- ✅ Subsequent loads: served from cache (no request)
- ✅ Cache expires after 1h

**Status**: [X] Pass [ ] Fail

---

### TC-083: Large Image Upload (5MB)
**Steps**:
1. Upload a 5MB JPEG
2. Monitor upload time

**Expected**:
- ✅ Upload completes in reasonable time (< 10s on decent connection)
- ✅ Progress indicator accurate

**Status**: [X] Pass [ ] Fail

---

### TC-084: Admin Dashboard - 100 Pending Orders
**Steps**:
1. Backend has 100+ pending orders
2. Load admin dashboard

**Expected**:
- ✅ Pagination limits to 20 per page
- ✅ Page loads in < 3s
- ✅ No client-side lag

**Status**: [X] Pass [ ] Fail

---

## Accessibility Tests

### TC-085: Keyboard Navigation - Payment Step
**Steps**:
1. Use only keyboard to navigate payment step
2. Tab through all interactive elements

**Expected**:
- ✅ Radio buttons focusable
- ✅ Copy buttons focusable
- ✅ Receipt upload zone focusable (click-to-browse)
- ✅ Focus indicators visible
- ✅ Logical tab order

**Status**: [X] Pass [ ] Fail

---

### TC-086: Screen Reader - Order Status Badges
**Steps**:
1. Use screen reader on track-order page
2. Navigate to status badge

**Expected**:
- ✅ Status announced: "Payment Verification Pending" or "Payment Rejected"
- ✅ Associated notices read aloud

**Status**: [X] Pass [ ] Fail

---

### TC-087: ARIA Labels - Modals
**Steps**:
1. Open receipt re-upload modal
2. Check with screen reader

**Expected**:
- ✅ `role="dialog"`, `aria-modal="true"`
- ✅ `aria-label` describes modal purpose
- ✅ Focus trapped in modal
- ✅ Close button has `aria-label="Close"`

**Status**: [X] Pass [ ] Fail

---

### TC-088: Color Contrast - Status Badges
**Steps**:
1. Check contrast ratios for all status badges
2. Use contrast checker tool

**Expected**:
- ✅ All badges meet WCAG AA (4.5:1 for normal text)
- ✅ Orange "Pending", Red "Rejected", Green "Confirmed" all pass

**Status**: [ ] Pass [X] Fail

---

## Summary

**Total Test Cases**: 88

**Categories**:
- Frontend UI: 40
- Integration: 14
- Edge Cases: 10
- Security: 5
- Performance: 3
- Responsive: 6
- Accessibility: 4
- Draft Orders: 11
- Admin Dashboard: 13

**Pass/Fail Tracking**: [ ] / 88

---

## Notes

- All tests assume backend spec 023 is fully implemented and functional
- Email tests require SMTP configured or email logs monitored
- Some tests (token expiry, time-based) may require mocking or extended wait times
- Responsive tests should be repeated at multiple breakpoints: 360px, 768px, 1024px, 1440px
- Accessibility tests should use tools like NVDA, JAWS, or VoiceOver
- Performance benchmarks are guidelines; actual times vary by network/hardware

---

## Test Execution Log

| Date | Tester | Passed | Failed | Notes |
|------|--------|--------|--------|-------|
| 2026-09-17 | Aliyan (Dev) | X/88 | X/88 | Brief summary |
