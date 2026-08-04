# Test Cases: Spec 030 - Checkout Security Integration (Frontend)

**Spec:** 030-checkout-security-integration.md  
**Implementation Date:** 2026-08-03  
**Test Status:** ⏳ Pending Manual Testing  
**Backend Dependency:** Spec 015 (must be deployed and accessible)

---

## Test Environment Setup

**Prerequisites:**
- [ ] Backend server running on port 5000
- [ ] Promo codes seeded in database (IBD10, SAVE20, WELCOME15)
- [ ] Frontend dev server running
- [ ] Products with stock available
- [ ] Test user account (for authenticated testing)

**Environment Variables:**
```bash
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```

---

## Test Suite 1: Promo Code Validation (Backend Integration)

### TC-030-001: Apply Valid Promo Code
**Priority:** High  
**Type:** Functional

**Steps:**
1. Navigate to checkout page with items in cart
2. Enter "IBD10" in promo code field
3. Click "Apply" button

**Expected Result:**
- ✅ Loading spinner shows briefly
- ✅ Green success banner appears
- ✅ Shows "IBD10 — 10% off" or discount amount
- ✅ Discount row appears in order summary
- ✅ Total recalculates correctly
- ✅ Toast notification: "Promo code IBD10 applied! 10% off"

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-002: Apply Invalid Promo Code
**Priority:** High  
**Type:** Functional

**Steps:**
1. Navigate to checkout page
2. Enter "INVALID123" in promo code field
3. Click "Apply"

**Expected Result:**
- ✅ Red error message appears below input
- ✅ Message: "Invalid promo code" or backend-provided message
- ✅ No discount applied
- ✅ Total unchanged

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-003: Apply Expired Promo Code
**Priority:** Medium  
**Type:** Functional

**Prerequisites:**
- Create expired promo code in backend

**Steps:**
1. Enter expired promo code
2. Click "Apply"

**Expected Result:**
- ✅ Error message: "This promo code has expired"
- ✅ No discount applied

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-004: Minimum Order Value Not Met
**Priority:** Medium  
**Type:** Validation

**Prerequisites:**
- Promo code with minOrderValue = 2000
- Cart subtotal = 1000

**Steps:**
1. Apply promo code

**Expected Result:**
- ✅ Error: "Minimum order value of Rs. 2,000 required"
- ✅ No discount applied

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-005: Remove Applied Promo Code
**Priority:** Medium  
**Type:** Functional

**Steps:**
1. Apply valid promo code (IBD10)
2. Click X button on green promo banner

**Expected Result:**
- ✅ Green banner disappears
- ✅ Promo input field reappears
- ✅ Discount removed from order summary
- ✅ Total recalculates without discount
- ✅ Toast: "Promo code removed"

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-006: Promo Code Case Insensitivity
**Priority:** Low  
**Type:** Functional

**Steps:**
1. Enter "ibd10" (lowercase)
2. Click "Apply"

**Expected Result:**
- ✅ Promo code accepted (normalized to IBD10)
- ✅ Discount applied correctly

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-007: Promo Code with Whitespace
**Priority:** Low  
**Type:** Edge Case

**Steps:**
1. Enter "  IBD10  " (with spaces)
2. Click "Apply"

**Expected Result:**
- ✅ Code trimmed automatically
- ✅ Promo code accepted
- ✅ Discount applied

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-008: Empty Promo Code Field
**Priority:** Low  
**Type:** Edge Case

**Steps:**
1. Leave promo code field empty
2. Click "Apply"

**Expected Result:**
- ✅ Button should be disabled OR
- ✅ No API call made
- ✅ No error shown

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-009: Promo Code During Network Error
**Priority:** Medium  
**Type:** Error Handling

**Steps:**
1. Disconnect network or stop backend
2. Enter valid promo code
3. Click "Apply"

**Expected Result:**
- ✅ Loading stops
- ✅ Error message: "Failed to validate promo code. Please try again."
- ✅ No discount applied
- ✅ User can retry

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-010: Promo Code Discount Display (Percentage)
**Priority:** High  
**Type:** UI/UX

**Prerequisites:**
- IBD10: 10% discount
- Cart subtotal: Rs. 2,000

**Steps:**
1. Apply IBD10
2. Check discount display

**Expected Result:**
- ✅ Green banner shows: "IBD10 — 10% off"
- ✅ Discount row shows: "Discount (IBD10)" = "−Rs. 200"
- ✅ Total = Rs. 2,000 - Rs. 200 + shipping

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-011: Promo Code Discount Display (Fixed Amount)
**Priority:** High  
**Type:** UI/UX

**Prerequisites:**
- Promo code with FIXED_AMOUNT discount of Rs. 150

**Steps:**
1. Apply fixed-amount promo code
2. Check discount display

**Expected Result:**
- ✅ Green banner shows: "CODE — Rs. 150 off"
- ✅ Discount row shows: "−Rs. 150"

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 2: CSRF Protection (Guest Checkout)

### TC-030-012: CSRF Token Fetched for Guest User
**Priority:** Critical  
**Type:** Security

**Steps:**
1. Open checkout page without being logged in
2. Open browser DevTools → Network tab
3. Look for `/csrf-token` request

**Expected Result:**
- ✅ GET /api/v1/csrf-token request made
- ✅ Response status: 200
- ✅ Response contains `{ token: "..." }`
- ✅ Cookie `XSRF-TOKEN` set in browser
- ✅ Console log: "[Checkout] CSRF token fetched for guest checkout"

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-013: CSRF Token NOT Fetched for Authenticated User
**Priority:** High  
**Type:** Security

**Steps:**
1. Login as user
2. Navigate to checkout
3. Check Network tab

**Expected Result:**
- ✅ NO /csrf-token request made
- ✅ Authenticated users skip CSRF (JWT sufficient)

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-014: CSRF Token Sent in Order Request (Guest)
**Priority:** Critical  
**Type:** Security

**Steps:**
1. As guest, proceed through checkout
2. Fill all details
3. Click "Place Order"
4. Check Network tab → POST /api/v1/orders request

**Expected Result:**
- ✅ Request header includes: `X-XSRF-TOKEN: <token>`
- ✅ Token matches value from /csrf-token response
- ✅ Order created successfully

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-015: CSRF Token NOT Sent for Authenticated User
**Priority:** High  
**Type:** Security

**Steps:**
1. Login as user
2. Place order
3. Check Network tab → POST /api/v1/orders

**Expected Result:**
- ✅ NO `X-XSRF-TOKEN` header in request
- ✅ Authorization header present (JWT)
- ✅ Order created successfully

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-016: Invalid CSRF Token Handling
**Priority:** High  
**Type:** Error Handling

**Steps:**
1. As guest, fetch CSRF token
2. Manually clear `XSRF-TOKEN` cookie
3. Place order

**Expected Result:**
- ✅ Order fails with CSRF error
- ✅ Error message: "Your session has expired. Please refresh the page and try again."
- ✅ New CSRF token automatically fetched
- ✅ User can retry

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 3: Order Total Validation

### TC-030-017: Order Creation with Matching Totals
**Priority:** Critical  
**Type:** Functional

**Steps:**
1. Add items to cart (subtotal = Rs. 1,500)
2. Select "Express Delivery" (Rs. 150)
3. Apply promo code "IBD10" (10% off = Rs. 150)
4. Place order

**Expected Result:**
- ✅ Frontend calculates: 1,500 + 150 - 150 = Rs. 1,500
- ✅ Payload includes: `expectedTotal: 1500`
- ✅ Backend validates and accepts
- ✅ Order created successfully

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-018: Price Mismatch Detection
**Priority:** Critical  
**Type:** Validation

**Prerequisites:**
- Need to simulate price change (change product price in DB after adding to cart)

**Steps:**
1. Add product to cart
2. Change product price in backend
3. Proceed to checkout
4. Place order

**Expected Result:**
- ✅ Backend detects mismatch
- ✅ Order rejected
- ✅ Error: "The order total has changed. This may be due to price updates or promo code changes. Please review your order and try again."
- ✅ Promo validation cleared (`setPromoValidation(null)`)
- ✅ User can retry

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-019: Order Payload Includes New Fields
**Priority:** High  
**Type:** Integration

**Steps:**
1. Apply promo code
2. Select shipping method "express"
3. Place order
4. Check Network tab → POST /api/v1/orders request body

**Expected Result:**
Request body includes:
```json
{
  "promoCode": "IBD10",
  "shippingMethodId": "express",
  "expectedTotal": 1500,
  // ... other fields
}
```

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 4: Enhanced Error Handling

### TC-030-020: Insufficient Stock Error
**Priority:** High  
**Type:** Error Handling

**Prerequisites:**
- Product with stockQuantity = 1
- Add 5 units to cart

**Steps:**
1. Place order

**Expected Result:**
- ✅ Order fails
- ✅ Error: "One or more items in your cart are no longer available in the requested quantity. Please review your cart and try again."
- ✅ User redirected or prompted to update cart

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-021: Generic Error Fallback
**Priority:** Medium  
**Type:** Error Handling

**Steps:**
1. Simulate unknown error (e.g., 500 from backend)
2. Place order

**Expected Result:**
- ✅ Generic error message shown
- ✅ "Failed to place order. Please try again."
- ✅ No sensitive error details exposed

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-022: Network Timeout During Order Placement
**Priority:** Medium  
**Type:** Error Handling

**Steps:**
1. Simulate slow/timeout network
2. Place order

**Expected Result:**
- ✅ Loading state shows
- ✅ Eventually shows error message
- ✅ User can retry
- ✅ No duplicate orders created

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 5: Integration & Flow Testing

### TC-030-023: Full Guest Checkout with Promo (Happy Path)
**Priority:** Critical  
**Type:** End-to-End

**Steps:**
1. Open site without logging in
2. Add 3 products to cart
3. Navigate to checkout
4. Fill shipping details
5. Select "Express Delivery"
6. Apply promo code "SAVE20"
7. Choose COD payment
8. Place order

**Expected Result:**
- ✅ CSRF token fetched automatically
- ✅ Promo code validated and applied
- ✅ Discount shows in order summary
- ✅ Order created successfully
- ✅ Order confirmation page shows
- ✅ Cart cleared
- ✅ No console errors

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-024: Full Authenticated Checkout with Promo
**Priority:** High  
**Type:** End-to-End

**Steps:**
1. Login as user
2. Add products to cart
3. Navigate to checkout
4. Apply promo code
5. Place order

**Expected Result:**
- ✅ No CSRF token fetch
- ✅ Promo validation works
- ✅ Order created with userId
- ✅ Order appears in user's order history

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-025: Checkout Without Promo Code
**Priority:** High  
**Type:** Integration

**Steps:**
1. Proceed through checkout
2. Do NOT apply promo code
3. Place order

**Expected Result:**
- ✅ No promo validation API call
- ✅ Order payload: `promoCode: undefined`
- ✅ No discount applied
- ✅ Order created successfully

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-026: Apply, Remove, Re-apply Promo Code
**Priority:** Medium  
**Type:** Flow

**Steps:**
1. Apply promo code "IBD10"
2. Remove it
3. Apply "SAVE20"
4. Remove it
5. Apply "IBD10" again

**Expected Result:**
- ✅ Each application calls backend validation
- ✅ Each removal clears discount
- ✅ No stale state issues
- ✅ Correct discount always shown

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-027: Promo Code Persistence Across Page Refresh
**Priority:** Low  
**Type:** UX

**Steps:**
1. Apply promo code
2. Refresh page (F5)

**Expected Result:**
- ❓ Promo code cleared (acceptable)
- OR
- ❓ Promo code persisted and re-validated (better UX, not implemented)

**Actual Result:**
- [ ] Promo cleared (expected behavior)
- [ ] Promo persisted
- [ ] Other: _______________

---

## Test Suite 6: Browser & Device Compatibility

### TC-030-028: Chrome Desktop
**Priority:** High  
**Type:** Compatibility

**Expected:**
- [ ] All features work
- [ ] No console errors
- [ ] CSRF cookies set correctly

---

### TC-030-029: Firefox Desktop
**Priority:** High  
**Type:** Compatibility

**Expected:**
- [ ] All features work
- [ ] No console errors
- [ ] CSRF cookies set correctly

---

### TC-030-030: Safari Desktop
**Priority:** Medium  
**Type:** Compatibility

**Expected:**
- [ ] All features work
- [ ] No console errors
- [ ] CSRF cookies set correctly (Safari cookie restrictions)

---

### TC-030-031: Mobile Chrome (Android)
**Priority:** Medium  
**Type:** Compatibility

**Expected:**
- [ ] Promo code input works
- [ ] CSRF protection works
- [ ] Touch interactions smooth

---

### TC-030-032: Mobile Safari (iOS)
**Priority:** Medium  
**Type:** Compatibility

**Expected:**
- [ ] All features work
- [ ] iOS cookie restrictions handled
- [ ] Touch interactions smooth

---

## Test Suite 7: Performance Testing

### TC-030-033: Promo Validation Response Time
**Priority:** Medium  
**Type:** Performance

**Steps:**
1. Apply promo code
2. Measure time from click to discount display

**Expected Result:**
- ✅ Response time < 1 second (typical)
- ✅ Loading indicator shows during wait
- ✅ No UI blocking

**Actual Result:**
- Time: _______ ms
- [ ] Pass (< 1000ms)
- [ ] Fail

---

### TC-030-034: CSRF Token Fetch Performance
**Priority:** Low  
**Type:** Performance

**Steps:**
1. Open checkout as guest
2. Measure CSRF token fetch time

**Expected Result:**
- ✅ Fetch time < 500ms
- ✅ Non-blocking (parallel to page load)

**Actual Result:**
- Time: _______ ms
- [ ] Pass (< 500ms)
- [ ] Marginal

---

### TC-030-035: Order Placement with Promo & CSRF
**Priority:** Medium  
**Type:** Performance

**Steps:**
1. Complete checkout with promo code
2. Measure total order placement time

**Expected Result:**
- ✅ Total time < 2 seconds
- ✅ User feedback during wait

**Actual Result:**
- Time: _______ ms
- [ ] Pass (< 2000ms)
- [ ] Fail

---

## Test Suite 8: Security Testing

### TC-030-036: CSRF Token Manipulation
**Priority:** Critical  
**Type:** Security

**Steps:**
1. Fetch CSRF token
2. Modify token value in browser storage
3. Place order

**Expected Result:**
- ✅ Order rejected by backend
- ✅ Frontend shows CSRF error
- ✅ Token refetched automatically

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-037: Promo Code Bypass Attempt
**Priority:** Critical  
**Type:** Security

**Steps:**
1. Intercept order request
2. Manually add `promoCode: "FAKE100"` without validation
3. Send request

**Expected Result:**
- ✅ Backend revalidates promo code
- ✅ Invalid code rejected OR
- ✅ Discount not applied if code invalid

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-030-038: Total Manipulation Attempt
**Priority:** Critical  
**Type:** Security

**Steps:**
1. Intercept order request
2. Change `expectedTotal: 100` (instead of 1500)
3. Send request

**Expected Result:**
- ✅ Backend detects price mismatch
- ✅ Order rejected
- ✅ PRICE_MISMATCH error returned

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

## Test Summary

**Total Test Cases:** 38

**By Priority:**
- Critical: 8
- High: 13
- Medium: 13
- Low: 4

**By Type:**
- Functional: 15
- Security: 6
- Integration: 6
- Error Handling: 6
- Performance: 3
- Compatibility: 5
- UI/UX: 2
- Edge Case: 2
- Validation: 2

---

## Test Execution Record

**Test Date:** __________  
**Tester:** __________  
**Environment:** [ ] Local Dev [ ] Staging [ ] Production

**Results:**
- Passed: _____ / 38
- Failed: _____ / 38
- Blocked: _____ / 38
- Skipped: _____ / 38

**Critical Issues Found:**
1. _______________
2. _______________

**Regression Issues:**
- None identified: [ ]
- Issues: _______________

**Sign-off:**
- Developer: __________ Date: __________
- QA: __________ Date: __________

---

## Notes & Observations

**Performance Notes:**


**Browser-Specific Issues:**


**Recommendations:**


**Known Limitations:**
1. CSRF token refresh requires page reload if cookie expires
2. Promo code not persisted across page refresh
3. Network errors require manual retry

---

## Related Test Documents

- Backend Test Cases: `ibd-backend/specs/015-checkout-security-fixes-TEST-CASES.md`
- Postman Collection: `IBD-Checkout-Security-Tests.postman_collection.json`
- Testing Guide: `TESTING-GUIDE.md`
