# Test Cases: Checkout Flow Improvements (Spec 032)

**Document Version:** 2.0  
**Last Updated:** 2026-08-10  
**Test Scope:** Phase 1, 2 & 3 implementations (Complete)  
**Test Environment:** Development + Staging

---

## Test Coverage Summary

| Feature | Test Cases | Priority | Status |
|---------|-----------|----------|--------|
| Cart Merge on Login | 6 | Critical | Not Tested |
| Promo Re-Validation | 4 | High | Not Tested |
| CSRF Auto-Refresh | 3 | High | Not Tested |
| Retry Logic | 5 | High | Not Tested |
| Error Recovery Modal | 4 | Medium | Not Tested |
| Optimistic UI Updates | 6 | Medium | Not Tested |
| Guest Email Availability | 4 | High | Not Tested |
| Simplified Billing Address | 4 | Medium | Not Tested |
| Mini Cart Preview | 3 | Low | Not Tested |
| Real-Time Stock Validation | 6 | High | Not Tested |

**Total Test Cases:** 45

---

## 1. Cart Merge on Login

### TC-032-001: Guest Cart Merges with Empty Backend Cart
**Priority:** Critical  
**Feature:** Cart Merge  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is logged out
- User has 3 items in guest cart (localStorage)
- User has registered account with empty backend cart

**Steps:**
1. Add Product A (qty: 2), Product B (qty: 1), Product C (qty: 3) to cart as guest
2. Click "Login" or navigate to login page
3. Enter valid credentials and submit
4. Observe cart state after login

**Expected Result:**
- All 3 guest cart items appear in cart after login
- Quantities remain: A=2, B=1, C=3
- Cart syncs to backend
- No items are lost

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-002: Guest Cart Merges with Overlapping Backend Cart (Higher Guest Quantity)
**Priority:** Critical  
**Feature:** Cart Merge  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is logged out
- User has Product A (qty: 5) in guest cart
- User's backend cart has Product A (qty: 2)

**Steps:**
1. Add Product A with quantity 5 to guest cart
2. Login with account that has Product A with quantity 2
3. Observe final cart state

**Expected Result:**
- Cart shows Product A with quantity 5 (keeps higher quantity)
- Item syncs to backend with qty=5
- Console log shows merge operation: `[Cart] Merged cart: X local items, Y backend items`

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-003: Guest Cart Merges with Overlapping Backend Cart (Higher Backend Quantity)
**Priority:** Critical  
**Feature:** Cart Merge  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is logged out
- User has Product A (qty: 2) in guest cart
- User's backend cart has Product A (qty: 7)

**Steps:**
1. Add Product A with quantity 2 to guest cart
2. Login with account that has Product A with quantity 7
3. Observe final cart state

**Expected Result:**
- Cart shows Product A with quantity 7 (keeps higher quantity)
- Backend cart quantity remains 7
- No unnecessary backend sync occurs

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-004: Guest Cart with Multiple Items Merges with Backend Cart
**Priority:** High  
**Feature:** Cart Merge  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is logged out
- Guest cart: Product A (qty: 2), Product B (qty: 1)
- Backend cart: Product B (qty: 3), Product C (qty: 1)

**Steps:**
1. Add Product A (qty: 2) and Product B (qty: 1) to guest cart
2. Login with account that has Product B (qty: 3) and Product C (qty: 1)
3. Observe final cart state

**Expected Result:**
- Cart contains: Product A (qty: 2), Product B (qty: 3), Product C (qty: 1)
- Product B uses higher quantity from backend
- All items sync to backend
- Total: 3 unique products

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-005: Empty Guest Cart Merges with Backend Cart
**Priority:** Medium  
**Feature:** Cart Merge  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is logged out
- Guest cart is empty
- Backend cart has 2 items

**Steps:**
1. Ensure guest cart is empty (clear localStorage if needed)
2. Login with account that has items in cart
3. Observe cart state

**Expected Result:**
- Backend cart items appear in UI
- No merge operation needed
- Cart shows all backend items

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-006: Cart Merge During Checkout Flow
**Priority:** Critical  
**Feature:** Cart Merge  
**Status:** ⚪ Not Tested

**Preconditions:**
- User has 3 items in guest cart
- User is on checkout page
- User clicks "Login" from checkout gate

**Steps:**
1. Add 3 items to cart as guest
2. Navigate to /checkout
3. Click "Login" button on checkout gate
4. Complete login
5. Verify cart state on returned checkout page

**Expected Result:**
- Guest cart items persist after login
- User returns to checkout with merged cart
- No redirect to cart page
- Checkout can continue normally

**Actual Result:**
_[To be filled during testing]_

---

## 2. Promo Code Re-Validation

### TC-032-007: Valid Promo Code Remains Valid at Submission
**Priority:** High  
**Feature:** Promo Re-Validation  
**Status:** ⚪ Not Tested

**Preconditions:**
- Active promo code "SAVE10" exists (10% off, valid for 24 hours)
- User has items in cart

**Steps:**
1. Apply promo code "SAVE10" in cart or checkout
2. Verify discount applies correctly
3. Complete checkout steps
4. Submit order on review step
5. Observe order submission process

**Expected Result:**
- Fresh validation occurs before order submission (check network tab)
- Discount applies correctly in final order
- Order completes successfully
- No error about invalid promo code

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-008: Expired Promo Code Detected at Submission
**Priority:** Critical  
**Feature:** Promo Re-Validation  
**Status:** ⚪ Not Tested

**Preconditions:**
- Promo code "EXPIRE" expires in 1 minute
- User has items in cart

**Steps:**
1. Apply promo code "EXPIRE" (valid, 1 min until expiry)
2. Verify discount applies
3. Complete checkout steps slowly (take >1 minute)
4. Submit order after promo has expired
5. Observe error handling

**Expected Result:**
- Fresh validation detects expired promo
- Error message: "Promo code is no longer valid"
- Order does NOT submit
- User can remove promo and retry
- Discount removed from order total

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-009: Promo Code No Longer Meets Minimum Order
**Priority:** High  
**Feature:** Promo Re-Validation  
**Status:** ⚪ Not Tested

**Preconditions:**
- Promo code "MIN500" requires Rs. 500 minimum order
- User has Rs. 600 order with promo applied

**Steps:**
1. Add items totaling Rs. 600
2. Apply promo code "MIN500" (valid with Rs. 500 minimum)
3. Verify discount applies
4. Go back and reduce cart to Rs. 450 (remove an item)
5. Return to checkout and submit order

**Expected Result:**
- Fresh validation detects order doesn't meet minimum
- Error message shows minimum requirement
- Order does NOT submit
- User can add items or remove promo

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-010: Multiple Re-Validation Requests
**Priority:** Medium  
**Feature:** Promo Re-Validation  
**Status:** ⚪ Not Tested

**Preconditions:**
- Valid promo code applied
- User on review step

**Steps:**
1. Apply valid promo code
2. Navigate to review step
3. Click "Place Order" button
4. Immediately click again (double-click)
5. Observe behavior

**Expected Result:**
- Only one order submission occurs
- Re-validation happens once
- No duplicate orders created
- Submit button disabled during processing

**Actual Result:**
_[To be filled during testing]_

---

## 3. CSRF Token Auto-Refresh

### TC-032-011: CSRF Token Refreshes After 50 Minutes
**Priority:** High  
**Feature:** CSRF Auto-Refresh  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is guest (not authenticated)
- User is on checkout page

**Steps:**
1. Navigate to /checkout as guest
2. Open browser DevTools > Console
3. Note initial CSRF token (check network tab or log)
4. Wait 50 minutes (or mock timer for faster testing)
5. Observe console logs and network requests

**Expected Result:**
- After 50 minutes, new CSRF token fetch occurs
- Console log: `[Checkout] CSRF token auto-refreshed`
- Token updates in state
- No user interaction required

**Actual Result:**
_[To be filled during testing]_

**Note:** For practical testing, temporarily modify the interval to 1 minute: `1 * 60 * 1000`

---

### TC-032-012: CSRF Token Persists Through Checkout Steps
**Priority:** Medium  
**Feature:** CSRF Auto-Refresh  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is guest on checkout page
- CSRF token fetched successfully

**Steps:**
1. Navigate to /checkout as guest
2. Complete shipping step
3. Complete payment step
4. Submit order on review step
5. Check if order uses current CSRF token

**Expected Result:**
- Same CSRF token used throughout
- Token doesn't reset between steps
- Order submits successfully with valid token

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-013: Auto-Refresh Stops After User Leaves Checkout
**Priority:** Low  
**Feature:** CSRF Auto-Refresh  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is on checkout page
- Auto-refresh interval is active

**Steps:**
1. Navigate to /checkout as guest
2. Wait 2 minutes (or verify interval is set)
3. Navigate away to /products
4. Wait another 50 minutes
5. Check if refresh requests still occur

**Expected Result:**
- Interval clears when component unmounts
- No CSRF refresh requests occur after leaving checkout
- No memory leaks

**Actual Result:**
_[To be filled during testing]_

**Note:** Check with `clearInterval` in DevTools or monitor network tab

---

## 4. Retry Logic with Exponential Backoff

### TC-032-014: Successful Add to Cart on First Try (No Retry Needed)
**Priority:** Medium  
**Feature:** Retry Logic  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is authenticated
- Backend is healthy
- Product is in stock

**Steps:**
1. Login to account
2. Click "Add to Cart" on any product
3. Observe network requests in DevTools
4. Check console logs

**Expected Result:**
- Only 1 backend request made
- No retry attempts
- Item adds successfully
- Toast: "X added to cart"

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-015: Backend Fails Once, Retry Succeeds
**Priority:** High  
**Feature:** Retry Logic  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is authenticated
- Backend configured to fail first request, succeed on second

**Steps:**
1. Login to account
2. Click "Add to Cart" on product
3. Observe network requests
4. Check retry behavior

**Expected Result:**
- First request fails (500 error)
- After 500ms delay, second request succeeds
- Item adds to cart successfully
- User sees success message
- No error shown to user

**Actual Result:**
_[To be filled during testing]_

**Note:** Mock this with network throttling or backend test endpoint

---

### TC-032-016: Backend Fails Twice, Third Retry Succeeds
**Priority:** High  
**Feature:** Retry Logic  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is authenticated
- Backend fails first 2 requests, succeeds on third

**Steps:**
1. Login to account
2. Click "Add to Cart"
3. Observe retry behavior and delays

**Expected Result:**
- Request 1: Fails → wait 500ms
- Request 2: Fails → wait 1000ms (exponential: 500 * 2^1)
- Request 3: Succeeds
- Total delay: ~1.5 seconds
- Item adds successfully
- User unaware of retries

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-017: All Retries Fail
**Priority:** Critical  
**Feature:** Retry Logic  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is authenticated
- Backend completely down or always returns 500

**Steps:**
1. Login to account
2. Click "Add to Cart"
3. Wait for all retry attempts
4. Observe final behavior

**Expected Result:**
- 3 retry attempts made (exponential backoff: 500ms, 1s, 2s)
- After final failure, optimistic update rolls back
- Error toast: "Failed to add to cart. Please try again."
- Item NOT in cart
- Console shows error log

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-018: Validation Error (No Retry)
**Priority:** High  
**Feature:** Retry Logic  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is authenticated
- Product is out of stock

**Steps:**
1. Login to account
2. Try to add out-of-stock product to cart
3. Observe retry behavior

**Expected Result:**
- Backend returns INSUFFICIENT_STOCK error
- NO retry attempts made (validation errors not retryable)
- Error shown immediately
- No unnecessary backend calls

**Actual Result:**
_[To be filled during testing]_

---

## 5. Error Recovery Modal

### TC-032-019: Error Modal Shows with Recovery Steps
**Priority:** High  
**Feature:** Error Recovery Modal  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is on checkout review step
- Order submission will fail

**Steps:**
1. Complete checkout to review step
2. Submit order (simulate PRICE_MISMATCH error)
3. Observe error modal

**Expected Result:**
- Modal appears with error icon
- Title: "Order Failed"
- Error message shown
- Recovery steps displayed:
  - "Refresh the page to get latest prices"
  - "Review your cart for any price changes"
  - "Try placing the order again"
- "Try Again" and "Cancel" buttons visible
- Form data preserved

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-020: Error Modal Retry Button Works
**Priority:** High  
**Feature:** Error Recovery Modal  
**Status:** ⚪ Not Tested

**Preconditions:**
- Error modal is open from failed order
- Error is retryable

**Steps:**
1. Trigger order failure with retryable error
2. Error modal appears
3. Click "Try Again" button
4. Observe behavior

**Expected Result:**
- Modal closes
- Order submission retried immediately
- If successful, redirects to success page
- If fails again, modal reopens

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-021: Non-Retryable Error Shows Close Button Only
**Priority:** Medium  
**Feature:** Error Recovery Modal  
**Status:** ⚪ Not Tested

**Preconditions:**
- User on checkout
- Order will fail with INSUFFICIENT_STOCK error

**Steps:**
1. Submit order with out-of-stock item
2. Observe error modal

**Expected Result:**
- Modal shows error message
- Recovery steps specific to stock issue
- Only "Close" button shown (no "Try Again")
- User must fix issue manually

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-022: Modal Prevents Body Scroll
**Priority:** Low  
**Feature:** Error Recovery Modal  
**Status:** ⚪ Not Tested

**Preconditions:**
- Page has scrollable content
- Error modal is triggered

**Steps:**
1. Navigate to checkout with long form
2. Trigger error modal
3. Try to scroll page body behind modal

**Expected Result:**
- Body scroll disabled when modal open
- Only modal content scrollable (if needed)
- Scroll re-enables after modal closes

**Actual Result:**
_[To be filled during testing]_

---

## 6. Optimistic UI Updates

### TC-032-023: Add to Cart Shows Immediate Feedback (Authenticated)
**Priority:** Medium  
**Feature:** Optimistic UI Updates  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is authenticated
- Product in stock

**Steps:**
1. Login to account
2. Click "Add to Cart" on product
3. Observe cart badge/count immediately
4. Wait for backend sync

**Expected Result:**
- Cart count updates INSTANTLY (< 100ms)
- Toast: "Adding X to cart..." appears first
- After backend sync (< 1s), toast updates: "X added to cart"
- Cart badge shows correct count throughout

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-024: Optimistic Update Rollback on Backend Failure
**Priority:** Critical  
**Feature:** Optimistic UI Updates  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is authenticated
- Backend will fail (simulate with network offline)

**Steps:**
1. Login to account
2. Disconnect network (DevTools offline mode)
3. Click "Add to Cart"
4. Wait for retry timeout
5. Observe rollback

**Expected Result:**
- Item appears in cart immediately (optimistic)
- After retries fail (~3.5s total), item REMOVED from cart
- Error toast: "Failed to add to cart. Please try again."
- Cart count returns to previous value
- No temp item persists

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-025: Temp Item Replaced with Backend Item
**Priority:** High  
**Feature:** Optimistic UI Updates  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is authenticated
- Backend healthy

**Steps:**
1. Login to account
2. Clear cart
3. Click "Add to Cart" on Product A
4. Inspect cart store state in DevTools during operation

**Expected Result:**
- Temp item added: `{id: "temp-1234567890-productId", ...}`
- After backend success, temp item removed
- Real item added: `{id: "productId", cartItemId: "backend-cart-item-id", ...}`
- Only 1 item visible in cart UI (seamless transition)

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-026: Multiple Rapid Add to Cart Clicks
**Priority:** High  
**Feature:** Optimistic UI Updates  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is authenticated
- Product in stock with sufficient quantity

**Steps:**
1. Login to account
2. Rapidly click "Add to Cart" 5 times in < 1 second
3. Observe behavior

**Expected Result:**
- Button disables after first click (`adding` state)
- Only 1 backend request made
- Quantity increases by 1, not 5
- No duplicate items
- Subsequent clicks ignored until first completes

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-027: Guest User Add to Cart (No Optimistic Update)
**Priority:** Medium  
**Feature:** Optimistic UI Updates  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is NOT authenticated (guest)
- Product in stock

**Steps:**
1. Ensure logged out
2. Click "Add to Cart" on product
3. Observe cart update timing

**Expected Result:**
- Item adds to localStorage immediately
- Cart count updates instantly
- NO backend sync occurs
- Toast: "X added to cart" (success message)
- No retry logic applied

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-028: Quick Add Button Uses Optimistic Updates
**Priority:** Medium  
**Feature:** Optimistic UI Updates  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is authenticated
- Viewing product grid with Quick Add buttons

**Steps:**
1. Login to account
2. Hover over product card
3. Click "Quick Add" button
4. Observe immediate feedback

**Expected Result:**
- Same optimistic behavior as regular "Add to Cart"
- Cart updates instantly
- Backend sync with retry logic
- Rollback on failure

**Actual Result:**
_[To be filled during testing]_

---

## 7. Guest Email Availability Check

### TC-032-029: Email Available for New Account
**Priority:** High  
**Feature:** Guest Email Availability Check  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is guest on checkout
- Guest opts to create account during checkout

**Steps:**
1. Add items to cart as guest
2. Navigate to /checkout
3. Complete shipping form with email: newuser@test.com
4. Check "Create an account for faster checkout next time"
5. Enter password
6. Tab out of email field (trigger onBlur)
7. Observe email validation

**Expected Result:**
- No error message appears
- Email field remains green/neutral
- User can proceed with checkout

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-030: Email Already Registered Shows Error
**Priority:** Critical  
**Feature:** Guest Email Availability Check  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is guest on checkout
- Email existing@test.com already exists in database
- Guest opts to create account

**Steps:**
1. Add items to cart as guest
2. Navigate to /checkout
3. Complete shipping form with email: existing@test.com
4. Check "Create an account for faster checkout next time"
5. Enter password
6. Tab out of email field

**Expected Result:**
- Loading spinner appears briefly during check
- Error message: "This email is already registered. Please login or use a different email."
- Email field shows red border
- Error persists until email is changed

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-031: Email Check Only When Creating Account
**Priority:** Medium  
**Feature:** Guest Email Availability Check  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is guest on checkout
- Guest does NOT opt to create account

**Steps:**
1. Add items to cart as guest
2. Navigate to /checkout
3. Complete shipping form with email: existing@test.com
4. Do NOT check "Create an account" checkbox
5. Tab out of email field

**Expected Result:**
- No email availability check occurs
- No loading spinner
- No error message about email being registered
- User can proceed with guest checkout

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-032: Email Check Network Failure Handling
**Priority:** Medium  
**Feature:** Guest Email Availability Check  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is guest on checkout
- Guest opts to create account
- Backend API is unreachable (simulate with network throttling)

**Steps:**
1. Enable network throttling in DevTools (offline mode)
2. Add items to cart as guest
3. Navigate to /checkout
4. Complete shipping form
5. Check "Create an account" checkbox
6. Tab out of email field
7. Wait for check to timeout

**Expected Result:**
- Loading spinner appears
- After timeout, no error shown (fails gracefully)
- User can still proceed with checkout
- Backend will validate at order submission

**Actual Result:**
_[To be filled during testing]_

---

## 8. Simplified Billing Address

### TC-032-033: Default Same As Shipping Checked
**Priority:** Medium  
**Feature:** Simplified Billing Address  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is on checkout shipping step

**Steps:**
1. Navigate to /checkout
2. Scroll to billing address section
3. Observe default state

**Expected Result:**
- "Billing address same as shipping" checkbox is checked by default
- Separate billing form is hidden
- No billing fields visible

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-034: Separate Billing Form Expands
**Priority:** Medium  
**Feature:** Simplified Billing Address  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is on checkout shipping step
- "Same as shipping" is checked

**Steps:**
1. Navigate to /checkout
2. Uncheck "Billing address same as shipping"
3. Observe form behavior

**Expected Result:**
- Billing form expands with smooth animation
- All billing fields appear (name, email, phone, address, city, province, postal code)
- Fields are empty and ready for input
- Animation duration ~300ms

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-035: Separate Billing Form Validates
**Priority:** High  
**Feature:** Simplified Billing Address  
**Status:** ⚪ Not Tested

**Preconditions:**
- User is on checkout shipping step
- Separate billing is enabled

**Steps:**
1. Navigate to /checkout
2. Fill shipping address completely
3. Uncheck "Billing address same as shipping"
4. Leave billing fields empty
5. Click "Continue to Payment"

**Expected Result:**
- Validation errors appear on billing fields
- User cannot proceed to next step
- Error messages show for required fields
- Shipping step does not advance

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-036: Toggle Back to Same As Shipping
**Priority:** Low  
**Feature:** Simplified Billing Address  
**Status:** ⚪ Not Tested

**Preconditions:**
- User has separate billing form open with data entered

**Steps:**
1. Navigate to /checkout
2. Uncheck "Same as shipping"
3. Fill billing form with data
4. Re-check "Billing address same as shipping"
5. Uncheck again

**Expected Result:**
- Billing form collapses when re-checked
- Billing form expands again when unchecked
- Previously entered billing data is cleared
- Form resets to empty state

**Actual Result:**
_[To be filled during testing]_

---

## 9. Mini Cart Preview in Checkout Header

### TC-032-037: Cart Preview Toggle Works
**Priority:** Low  
**Feature:** Mini Cart Preview  
**Status:** ⚪ Not Tested

**Preconditions:**
- User has 3 items in cart
- User is on any checkout step

**Steps:**
1. Add 3 items to cart
2. Navigate to /checkout
3. Look at checkout header
4. Click cart preview button
5. Observe dropdown

**Expected Result:**
- Button shows "3 items" and total amount
- Clicking button toggles dropdown
- Dropdown expands with smooth animation
- All 3 items visible with images, names, quantities, prices
- Subtotal shown at bottom

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-038: Cart Preview Shows Current Cart State
**Priority:** Medium  
**Feature:** Mini Cart Preview  
**Status:** ⚪ Not Tested

**Preconditions:**
- User starts with 2 items in cart
- User is on checkout

**Steps:**
1. Navigate to /checkout with 2 items
2. Open cart preview - verify 2 items shown
3. Close preview
4. Open new tab, go to /cart
5. Add another item
6. Return to checkout tab
7. Open cart preview again

**Expected Result:**
- Preview initially shows 2 items
- After adding item in other tab, preview still shows 2 items (no auto-sync)
- Preview reflects cart state at page load
- Refreshing page would show 3 items

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-039: Cart Preview Scrollable for Many Items
**Priority:** Low  
**Feature:** Mini Cart Preview  
**Status:** ⚪ Not Tested

**Preconditions:**
- User has 10+ items in cart

**Steps:**
1. Add 10 different items to cart
2. Navigate to /checkout
3. Open cart preview dropdown

**Expected Result:**
- Dropdown has max-height with scrollbar
- All items are accessible via scroll
- Scroll is smooth
- Subtotal remains visible at bottom (sticky or always visible)

**Actual Result:**
_[To be filled during testing]_

---

## 10. Real-Time Stock Validation

### TC-032-040: Add to Cart with Sufficient Stock
**Priority:** High  
**Feature:** Real-Time Stock Validation  
**Status:** ⚪ Not Tested

**Preconditions:**
- Product A has 50 units in stock
- Cart is empty

**Steps:**
1. Navigate to Product A page
2. Set quantity to 5
3. Click "Add to Cart"
4. Observe behavior

**Expected Result:**
- Stock check occurs (brief moment)
- Item adds to cart successfully
- Success toast: "Product A added to cart"
- Cart badge updates to 5

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-041: Cannot Add More Than Available Stock
**Priority:** Critical  
**Feature:** Real-Time Stock Validation  
**Status:** ⚪ Not Tested

**Preconditions:**
- Product B has 3 units in stock
- Cart is empty

**Steps:**
1. Navigate to Product B page
2. Set quantity to 5
3. Click "Add to Cart"
4. Observe error

**Expected Result:**
- Stock check detects insufficient stock
- Error toast: "Only 3 available. You have 0 in cart. Can add 3 more."
- Item NOT added to cart
- Cart remains empty

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-042: Stock Check Considers Current Cart Quantity
**Priority:** Critical  
**Feature:** Real-Time Stock Validation  
**Status:** ⚪ Not Tested

**Preconditions:**
- Product C has 10 units in stock
- User already has 7 units of Product C in cart

**Steps:**
1. Add 7 units of Product C to cart
2. Navigate to Product C page again
3. Try to add 5 more units
4. Observe error

**Expected Result:**
- Stock check calculates: current (7) + requested (5) = 12 > available (10)
- Error toast: "Only 10 available. You have 7 in cart. Can add 3 more."
- Item NOT added to cart
- Cart quantity remains 7

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-043: Stock Check Network Failure Handling
**Priority:** High  
**Feature:** Real-Time Stock Validation  
**Status:** ⚪ Not Tested

**Preconditions:**
- Backend stock API is down

**Steps:**
1. Simulate backend failure (network offline)
2. Try to add product to cart
3. Observe behavior

**Expected Result:**
- Error toast: "Unable to verify stock. Please try again."
- Item NOT added to cart
- User can retry after network restored

**Actual Result:**
_[To be filled during testing]_

---

### TC-032-044: Low Stock Warning (If Implemented)
**Priority:** Low  
**Feature:** Real-Time Stock Validation  
**Status:** ⚪ Not Tested

**Preconditions:**
- Product D has 2 units in stock
- Cart is empty

**Steps:**
1. Navigate to Product D page
2. Observe product details

**Expected Result:**
- Warning message visible: "Only 2 left in stock!"
- Message shown in orange/warning color
- User can still add to cart (within stock limit)

**Actual Result:**
_[To be filled during testing]_

**Note:** This test case is optional - depends on if low stock warnings are displayed on product pages.

---

### TC-032-045: Quick Add Button Stock Validation
**Priority:** High  
**Feature:** Real-Time Stock Validation  
**Status:** ⚪ Not Tested

**Preconditions:**
- Product E has 1 unit in stock
- User already has 1 unit in cart
- User is on products grid page

**Steps:**
1. Add 1 unit of Product E to cart
2. Navigate to products page
3. Hover over Product E card
4. Click "Quick Add" button

**Expected Result:**
- Stock check runs
- Error toast: "Out of stock. You already have 1 in your cart."
- Item NOT added to cart
- Cart quantity remains 1

**Actual Result:**
_[To be filled during testing]_

---

## Testing Notes

### Test Environment Setup

**Required:**
- Development server running on localhost:3000
- Backend API accessible
- Test user accounts (guest + authenticated)
- Test products with various stock levels
- Test promo codes with different expiry times

**Optional for Advanced Testing:**
- Network throttling tools
- Backend mock server for failure scenarios
- Browser DevTools with console logging enabled

### Test Data Requirements

**Products:**
- Product A: In stock (quantity: 50)
- Product B: Low stock (quantity: 3)
- Product C: Out of stock
- Product D: Normal stock (quantity: 20)

**Promo Codes:**
- SAVE10: 10% off, always valid
- EXPIRE: Expires in 1 minute (for testing)
- MIN500: Rs. 500 minimum order
- INVALID: Expired/inactive code

**Test Users:**
- guest@test.com: Guest checkout testing
- user1@test.com: Has items in backend cart
- user2@test.com: Empty backend cart
- user3@test.com: For email conflict testing

### Browser Coverage

Test on:
- ✅ Chrome (primary)
- ✅ Firefox
- ✅ Safari
- ✅ Mobile Chrome (Android)
- ✅ Mobile Safari (iOS)

### Regression Testing

After any code changes to these features, re-run:
- All Critical priority tests
- All High priority tests related to changed feature

---

## Test Execution Log

| Date | Tester | Tests Run | Pass | Fail | Blocked | Notes |
|------|--------|-----------|------|------|---------|-------|
| | | | | | | |

---

## Known Issues

_[Document any known issues discovered during testing]_

---

## Sign-off

**Tested By:** ___________________  
**Date:** ___________________  
**Status:** ⚪ Not Started / 🟡 In Progress / ✅ Complete  
**Approved By:** ___________________  
**Date:** ___________________
