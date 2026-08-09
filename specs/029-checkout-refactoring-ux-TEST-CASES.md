# Test Cases: Spec 029 - Checkout Refactoring & UX Improvements

**Spec:** 029-checkout-refactoring-ux.md  
**Implementation Date:** 2026-08-06  
**Test Status:** ⏳ Pending Manual Testing  
**Backend Dependency:** Existing order API endpoints

---

## Test Environment Setup

**Prerequisites:**
- [X] Frontend dev server running
- [X] Backend server running on port 5000
- [X] Products with stock available
- [X] Test user account (for authenticated testing)
- [X] Browser DevTools console open for logging verification

**Environment Variables:**
```bash
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
NODE_ENV=development  # For testing logger output
```

---

## Test Suite 1: Modular Architecture Verification

### TC-029-001: Component Structure Validation
**Priority:** High  
**Type:** Structural

**Steps:**
1. Navigate to `/mnt/c/Study/ibd-frontend/app/checkout/`
2. Verify directory structure

**Expected Result:**
- ✅ `components/` directory exists with 9 components
- ✅ `hooks/` directory exists with 5 custom hooks
- ✅ `utils/` directory exists with logger and validation
- ✅ `types.ts` file exists
- ✅ `CheckoutClient-old.tsx` backup exists
- ✅ Main `CheckoutClient.tsx` reduced from 929 to ~150 lines

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-002: All Components Import Successfully
**Priority:** Critical  
**Type:** Integration

**Steps:**
1. Open checkout page
2. Check browser console for errors
3. Verify no import/module errors

**Expected Result:**
- ✅ Page loads without errors
- ✅ No module not found errors
- ✅ All components render

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 2: Form Persistence (Guest Users)

### TC-029-003: Auto-Save Form Data for Guest Users
**Priority:** High  
**Type:** Functional

**Steps:**
1. Open checkout as guest (not logged in)
2. Fill shipping details:
   - Full Name: "Test User"
   - Email: "test@example.com"
   - Phone: "+92 300 1234567"
3. Wait 1 second (auto-save debounce: 500ms)
4. Open browser DevTools → Application → Local Storage
5. Check for `checkout-form` key

**Expected Result:**
- ✅ localStorage contains `checkout-form` key
- ✅ Data includes shipping details filled
- ✅ Password and honeypot fields NOT saved (security)
- ✅ Console log (dev mode): "Restored form data from localStorage"

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-004: Form Data Restored After Page Refresh (Guest)
**Priority:** High  
**Type:** Functional

**Steps:**
1. As guest, fill shipping form partially
2. Wait for auto-save
3. Refresh page (F5)
4. Check if form fields repopulated

**Expected Result:**
- ✅ All filled fields restored from localStorage
- ✅ Password field remains empty (security)
- ✅ Honeypot field remains empty (security)

**Actual Result:**
- [x] Pass
- [ ] Fail (details: _______________)

---

### TC-029-005: No Form Persistence for Authenticated Users
**Priority:** High  
**Type:** Privacy

**Steps:**
1. Login as user
2. Navigate to checkout
3. Fill shipping details
4. Check localStorage for `checkout-form`

**Expected Result:**
- ✅ NO `checkout-form` key in localStorage
- ✅ Form data NOT saved (privacy protection)
- ✅ Profile data pre-fills form instead

**Actual Result:**
- [X] Pass Checkout-form key is there but only name and email is getting stored or it was from previous guest session i guess. The form gets cleared when i refresh the page except these two fields.
- [ ] Fail (details: _______________)

---

### TC-029-006: Form Cleared After Successful Order
**Priority:** Medium  
**Type:** Functional

**Steps:**
1. As guest, fill form and place order successfully
2. Check localStorage after order confirmation

**Expected Result:**
- ✅ `checkout-form` removed from localStorage
- ✅ Clean slate for next order

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 3: Environment-Aware Logging

### TC-029-007: Development Mode Logging
**Priority:** Medium  
**Type:** Functional

**Steps:**
1. Ensure `NODE_ENV=development`
2. Navigate to checkout
3. Fill shipping form
4. Open browser console

**Expected Result:**
- ✅ Console shows: "[Checkout] Restored form data from localStorage" it's showing every second
- ✅ Console shows: "[Checkout] Shipping method selected: [id]"
- ✅ Console shows: "[Checkout] Order placed successfully"
- ✅ Detailed logs visible

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-008: Production Mode Logging Disabled
**Priority:** High  
**Type:** Security

**Steps:**
1. Build production bundle: `npm run build`
2. Start production server
3. Navigate to checkout
4. Fill form and check console

**Expected Result:**
- ✅ NO console.log output visible
- ✅ Only critical errors shown (if any)
- ✅ No sensitive data exposed in console

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-029-009: Sensitive Data Sanitization in Logs
**Priority:** Critical  
**Type:** Security

**Steps:**
1. In development mode
2. Fill password field for guest account creation
3. Trigger validation error
4. Check console logs

**Expected Result:**
- ✅ Password value shows as `[REDACTED]`
- ✅ No plain-text passwords in logs
- ✅ Other sensitive fields (token, apiKey, cvv) also redacted

**Actual Result:**
- [X] Pass (The password is vanishing from the input field in dev mode will check in production)
- [ ] Fail (details: _______________)

---

## Test Suite 4: Password Strength Indicator

### TC-029-010: Password Strength - Weak
**Priority:** High  
**Type:** Functional

**Steps:**
1. As guest, check "Create account" checkbox
2. Enter password: "abc123"
3. Observe strength indicator

**Expected Result:**
- ✅ Strength bar shows red color
- ✅ Label shows "Weak"
- ✅ Progress bar ~25% filled
- ✅ Error message: "Password must be at least 8 characters"

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-011: Password Strength - Fair
**Priority:** High  
**Type:** Functional

**Steps:**
1. Enter password: "password123"

**Expected Result:**
- ✅ Strength bar shows orange color
- ✅ Label shows "Fair"
- ✅ Progress bar ~50% filled
- ✅ Validation passes (meets minimum requirements)

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-012: Password Strength - Good
**Priority:** High  
**Type:** Functional

**Steps:**
1. Enter password: "Password123!"

**Expected Result:**
- ✅ Strength bar shows yellow/green color
- ✅ Label shows "Good"
- ✅ Progress bar ~75% filled
- ✅ No validation errors

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-013: Password Strength - Strong
**Priority:** High  
**Type:** Functional

**Steps:**
1. Enter password: "MyStr0ng!Pass2024"

**Expected Result:**
- ✅ Strength bar shows green color
- ✅ Label shows "Strong"
- ✅ Progress bar 100% filled
- ✅ No validation errors

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-014: Password Show/Hide Toggle
**Priority:** Medium  
**Type:** UX

**Steps:**
1. Enter password in guest account field
2. Click eye icon to toggle visibility
3. Click again to hide

**Expected Result:**
- ✅ Password visible as plain text when eye icon clicked
- ✅ Password hidden (dots) when clicked again
- ✅ Icon changes between eye and eye-slash
- ✅ Smooth transition

**Actual Result:**
- [X]  Pass
- [ ] Fail (details: _______________)

---

### TC-029-015: Real-Time Password Validation
**Priority:** High  
**Type:** Functional

**Steps:**
1. Check "Create account"
2. Type password character by character: "a" → "ab" → "abc123" → "Abc123!"
3. Observe validation updates

**Expected Result:**
- ✅ Validation updates in real-time as user types
- ✅ Strength indicator updates dynamically
- ✅ No lag or flickering

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 5: Step Navigation & Loading States

### TC-029-016: Shipping Step Validation Before Proceeding
**Priority:** High  
**Type:** Validation

**Steps:**
1. On shipping step, leave Full Name empty
2. Click "Continue to Payment"

**Expected Result:**
- ✅ Button shows loading spinner briefly
- ✅ Validation runs
- ✅ Error shown: "Full name is required"
- ✅ User stays on shipping step
- ✅ Field highlighted in red

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-017: Loading State During Validation
**Priority:** Medium  
**Type:** UX

**Steps:**
1. Fill shipping form correctly
2. Click "Continue to Payment"
3. Observe button state

**Expected Result:**
- ✅ Button text changes to "Validating..."
- ✅ Loading spinner appears
- ✅ Button disabled during validation
- ✅ Smooth transition to next step

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-018: Step Breadcrumb Navigation
**Priority:** Medium  
**Type:** UX

**Steps:**
1. Complete shipping step
2. Navigate to payment step
3. Navigate to review step
4. Observe breadcrumb header

**Expected Result:**
- ✅ Breadcrumb shows: Shipping → Payment → Review
- ✅ Completed steps show checkmark
- ✅ Current step highlighted
- ✅ Progress indicator updates

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-019: Back Navigation Between Steps
**Priority:** High  
**Type:** Functional

**Steps:**
1. Navigate to payment step
2. Click "Back to Shipping"
3. Navigate to review step
4. Click "Back to Payment"

**Expected Result:**
- ✅ Navigation works correctly
- ✅ Form data preserved when going back
- ✅ Smooth animations between steps
- ✅ No data loss

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-020: Edit Buttons on Review Step
**Priority:** High  
**Type:** Functional

**Steps:**
1. Complete all steps to review
2. Click "Edit" button next to Shipping Address
3. Make changes and proceed back to review

**Expected Result:**
- ✅ Returns to shipping step
- ✅ Changes saved when navigating back
- ✅ Review step reflects updated information

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 6: Animations & Transitions

### TC-029-021: Step Transition Animations
**Priority:** Low  
**Type:** UX

**Steps:**
1. Navigate through all checkout steps
2. Observe animations

**Expected Result:**
- ✅ Smooth fade-in animation when entering step
- ✅ Slide-up animation (subtle)
- ✅ Duration: ~280ms
- ✅ No jarring transitions

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-022: Button Tap Animation
**Priority:** Low  
**Type:** UX

**Steps:**
1. Click any button (Next, Back, Submit)
2. Observe button behavior

**Expected Result:**
- ✅ Button scales down slightly on tap (scale: 0.97)
- ✅ Smooth animation feedback
- ✅ Feels responsive

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-023: Error Message Animation
**Priority:** Low  
**Type:** UX

**Steps:**
1. Trigger validation error
2. Observe error message appearance

**Expected Result:**
- ✅ Error message fades in
- ✅ Red icon animates in
- ✅ Smooth transition

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 7: Shipping Methods Integration

### TC-029-024: Shipping Methods Auto-Load
**Priority:** High  
**Type:** Integration

**Steps:**
1. Navigate to checkout
2. Observe shipping method selection area (payment step)

**Expected Result:**
- ✅ Loading skeleton shows briefly
- ✅ Shipping methods fetched from API
- ✅ Methods displayed with name, cost, duration
- ✅ First method auto-selected

**Actual Result:**
- [X] Pass Shipping method is on shipping page before payment page step.
- [ ] Fail (details: _______________)

---

### TC-029-025: Shipping Method Selection Updates Total
**Priority:** High  
**Type:** Functional

**Steps:**
1. On payment step, select "Standard Delivery" (Rs. 100)
2. Switch to "Express Delivery" (Rs. 200)
3. Observe order summary

**Expected Result:**
- ✅ Shipping cost updates in order summary
- ✅ Total recalculates correctly
- ✅ Radio button selection updates
- ✅ No delay in update

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-026: Shipping Method Error Handling
**Priority:** Medium  
**Type:** Error Handling

**Steps:**
1. Stop backend server
2. Navigate to checkout
3. Reach payment step

**Expected Result:**
- ✅ Error message shown: "Failed to load shipping methods"
- ✅ Graceful degradation
- ✅ User can retry or continue

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 8: Order Summary Component

### TC-029-027: Order Summary Memoization (Performance)
**Priority:** Low  
**Type:** Performance

**Steps:**
1. Open checkout with multiple items
2. Open React DevTools Profiler
3. Change shipping address fields
4. Observe OrderSummary re-renders

**Expected Result:**
- ✅ OrderSummary does NOT re-render on unrelated field changes
- ✅ Only re-renders when cart/pricing changes
- ✅ Memoization working correctly

**Actual Result:**
- [X] Pass The form inputs doesnt have their ids and also not labeled. 
- [ ] Fail (details: _______________)

---

### TC-029-028: Cart Items Display
**Priority:** High  
**Type:** Functional

**Steps:**
1. Add 3 different products to cart
2. Navigate to checkout
3. Verify order summary

**Expected Result:**
- ✅ All cart items displayed
- ✅ Product images load correctly
- ✅ Product names and categories shown
- ✅ Quantities correct
- ✅ Prices calculated correctly (price × quantity)

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-029: Price Breakdown Accuracy
**Priority:** Critical  
**Type:** Functional

**Steps:**
1. Cart subtotal: Rs. 2,000
2. Shipping: Rs. 150
3. Apply 10% promo code (Rs. 200 discount)
4. Verify calculations

**Expected Result:**
- ✅ Subtotal: Rs. 2,000
- ✅ Shipping: Rs. 150
- ✅ Discount: -Rs. 200
- ✅ Total: Rs. 1,950
- ✅ All numbers formatted with commas

**Actual Result:**
- [ ] Pass
- [X] Fail (details: I applied the promo code of 10% off on 1st step of checkout page and it said that it applied but the prices remains the same as before.)

---

### TC-029-030: Edit Cart Link
**Priority:** Medium  
**Type:** Functional

**Steps:**
1. In order summary, click "Edit Cart" link

**Expected Result:**
- ✅ Redirects to /cart page
- ✅ Cart page loads with current items
- ✅ User can modify cart and return

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 9: Guest Account Creation

### TC-029-031: Guest Account Checkbox Toggles Password Field
**Priority:** High  
**Type:** Functional

**Steps:**
1. As guest, reach review step
2. Check "Create account with this order"
3. Uncheck it
4. Check again

**Expected Result:**
- ✅ Password field appears when checked
- ✅ Password field hidden when unchecked
- ✅ Smooth animation
- ✅ Password validation only active when checked

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-032: Guest Account Creation Confirmation
**Priority:** High  
**Type:** Functional

**Steps:**
1. Check "Create account"
2. Enter valid password
3. Navigate to review step

**Expected Result:**
- ✅ Review step shows confirmation banner
- ✅ Message: "Account will be created with this order"
- ✅ Green checkmark icon
- ✅ Password not visible in review

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-029-033: Guest Account with Weak Password Blocked
**Priority:** High  
**Type:** Validation

**Steps:**
1. Check "Create account"
2. Enter weak password: "123"
3. Try to submit order

**Expected Result:**
- ✅ Validation prevents submission
- ✅ Error: "Password must be at least 8 characters"
- ✅ User must fix password before proceeding

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 10: Honeypot Bot Protection

### TC-029-034: Honeypot Field Invisible to Users
**Priority:** High  
**Type:** Security

**Steps:**
1. Navigate to shipping step
2. Inspect page visually
3. Inspect DOM with DevTools

**Expected Result:**
- ✅ Honeypot field NOT visible in UI
- ✅ Field positioned off-screen (left: -9999px)
- ✅ Opacity: 0
- ✅ aria-hidden="true"
- ✅ tabIndex: -1

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)
[
   On loggedIn checkout it says
   [NextAuth] Token still valid, expires in: 5 minutes
   POST /checkout 200 in 96ms (next.js: 37ms, proxy.ts: 26ms, application-code: 33ms)
   └─ ƒ placeOrder({"_honeypot":"","billingAddress":{"addressLine1":"Area 36C Korangi Block 5","addressLine2":"","city":"Karachi","...":"5 items not stringified"},"expectedTotal":1280,"...":"5 items not stringified"}, undefined) in 10ms app/actions/orders.ts
   [browser] [2026-08-06T22:49:54.107Z] [ERROR] Order placement failed { code: 'FORBIDDEN', message: 'CSRF token missing' }
      at Logger.log (app/checkout/utils/logger.ts:27:29)
      at Logger.error (app/checkout/utils/logger.ts:62:10)
      at useOrderSubmission.useCallback[submitOrder] (app/checkout/hooks/useOrderSubmission.ts:135:18)
      at async handleSubmitOrder (app/checkout/CheckoutClient.tsx:134:20)
   25 |       // Rich logging in development
   26 |       const consoleMethod = level === 'info' ? 'log' : level;
   > 27 |       console[consoleMethod](
      |                             ^
   28 |         `${prefix} ${message}`,
   29 |         metadata || ''
   30 |       ); (app/checkout/utils/logger.ts:27:29)
]
---

### TC-029-035: Honeypot Filled by Bot (Simulated)
**Priority:** Medium  
**Type:** Security

**Steps:**
1. Open shipping step
2. Use browser console to fill honeypot: `document.getElementById('website_url').value = 'bot value'`
3. Try to submit order

**Expected Result:**
- ✅ Backend rejects order
- ✅ Error: "Invalid submission detected"
- ✅ Bot protection working

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 11: Phone Normalization (Integration with Spec 017)

### TC-029-036: Phone Number Normalized Before Submission
**Priority:** High  
**Type:** Integration

**Steps:**
1. Enter phone: "+92 300 123 4567" (with spaces)
2. Submit order
3. Check Network tab → POST /api/v1/orders payload

**Expected Result:**
- ✅ Phone in payload: "+923001234567" (E.164 format)
- ✅ No spaces or formatting characters
- ✅ Country code included

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-037: Invalid Phone Number Validation
**Priority:** High  
**Type:** Validation

**Steps:**
1. Enter phone: "123" (invalid)
2. Click "Continue to Payment"

**Expected Result:**
- ✅ Validation error: "Invalid phone number"
- ✅ User blocked from proceeding
- ✅ Field highlighted in red

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 12: Error Handling & Edge Cases

### TC-029-038: Network Error During Order Submission
**Priority:** High  
**Type:** Error Handling

**Steps:**
1. Complete checkout flow
2. Disconnect network
3. Click "Place Order"

**Expected Result:**
- ✅ Loading spinner shows
- ✅ Error message after timeout
- ✅ "Failed to place order. Please try again."
- ✅ User can retry when network restored

**Actual Result:**
- [ ] Pass
- [X] Fail (details: The error handling is not that great and also when something failed to be successful the toast notification pops up either wise in both failed and success of an operation saying the same thing.)

---

### TC-029-039: Empty Cart Error
**Priority:** Medium  
**Type:** Edge Case

**Steps:**
1. Navigate to checkout with items
2. In another tab, clear cart
3. Try to submit order

**Expected Result:**
- ✅ Error detected
- ✅ User notified cart is empty
- ✅ Redirect to cart page

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-040: Promo Code Error Handling
**Priority:** Medium  
**Type:** Error Handling

**Steps:**
1. Apply valid promo code
2. Backend rejects during order (e.g., code expired between validation and submission)

**Expected Result:**
- ✅ Error message shown
- ✅ Promo validation cleared
- ✅ User prompted to retry without code or with new code

**Actual Result:**
- [ ] Pass
- [X] Fail (details: Details Mentioned above in 2 places. Other issue of this is that toast notification issue)

---

## Test Suite 13: Authenticated User Pre-fill

### TC-029-041: Profile Data Pre-fills Form
**Priority:** High  
**Type:** Integration

**Steps:**
1. Login as user with profile data:
   - Name: "Test User"
   - Email: "test@example.com"
   - Phone: "+923001234567"
   - Address: "123 Test St"
   - City: "Karachi"
2. Navigate to checkout

**Expected Result:**
- ✅ Shipping form pre-filled with profile data
- ✅ Name, email, phone, address, city populated
- ✅ Province defaults to "Sindh"
- ✅ Postal code empty (not in profile)

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-042: Save Address Checkbox (Authenticated)
**Priority:** Medium  
**Type:** Functional

**Steps:**
1. Login as user
2. Modify shipping address
3. Check "Save address to my profile"
4. Complete order

**Expected Result:**
- ✅ Checkbox visible for authenticated users only
- ✅ Address saved to profile after order
- ✅ Next checkout pre-fills with updated address

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 14: TypeScript Type Safety

### TC-029-043: Build with Strict Type Checking
**Priority:** Critical  
**Type:** Code Quality

**Steps:**
1. Run `npm run build`
2. Check for TypeScript errors

**Expected Result:**
- ✅ Build completes successfully
- ✅ No TypeScript errors
- ✅ All types properly defined
- ✅ No `any` types in critical paths

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 15: Responsive Design

### TC-029-044: Mobile View (375px)
**Priority:** High  
**Type:** Responsive

**Steps:**
1. Resize browser to 375px width
2. Navigate through all checkout steps

**Expected Result:**
- ✅ All content visible without horizontal scroll
- ✅ Forms stack vertically
- ✅ Buttons full-width
- ✅ Order summary accessible
- ✅ Touch targets ≥44px

**Actual Result:**
- [X] Pass Check other components for responsiveness as well.
- [ ] Fail (details: _______________)

---

### TC-029-045: Tablet View (768px)
**Priority:** Medium  
**Type:** Responsive

**Steps:**
1. Resize to 768px width
2. Navigate checkout

**Expected Result:**
- ✅ Layout adapts properly
- ✅ Form fields in grid layout
- ✅ Order summary in sidebar
- ✅ Readable text sizes

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

### TC-029-046: Desktop View (1440px)
**Priority:** Medium  
**Type:** Responsive

**Steps:**
1. View on desktop resolution
2. Check layout

**Expected Result:**
- ✅ Two-column layout (form + order summary)
- ✅ Proper spacing and alignment
- ✅ Content doesn't stretch too wide
- ✅ Professional appearance

**Actual Result:**
- [X] Pass
- [ ] Fail (details: _______________)

---

## Test Suite 16: Full Checkout Flow (End-to-End)

### TC-029-047: Full Guest Checkout (Happy Path)
**Priority:** Critical  
**Type:** End-to-End

**Steps:**
1. Open site without logging in
2. Add 2 products to cart
3. Navigate to checkout
4. Fill shipping details (all valid)
5. Select shipping method
6. Choose COD payment
7. Review and submit order

**Expected Result:**
- ✅ All steps complete smoothly
- ✅ Form data persists between refreshes
- ✅ Order summary accurate
- ✅ Order created successfully
- ✅ Success page shows with order number
- ✅ Cart cleared
- ✅ No console errors

**Actual Result:**
- [ ] Pass
- [ ] Fail (details: _______________)

---

### TC-029-048: Full Authenticated Checkout with Account Creation
**Priority:** High  
**Type:** End-to-End

**Steps:**
1. As guest, complete checkout
2. Check "Create account"
3. Enter strong password
4. Submit order

**Expected Result:**
- ✅ Order created
- ✅ Account created
- ✅ User can login with new credentials
- ✅ Order appears in order history

**Actual Result:**
- [ ] Pass
- [X] Fail (details: Error mentioned above of csrf token)

---

### TC-029-049: Full Checkout with Promo Code
**Priority:** High  
**Type:** End-to-End

**Steps:**
1. Complete checkout
2. Apply promo code at payment step
3. Verify discount in order summary
4. Submit order

**Expected Result:**
- ✅ Promo code applied correctly
- ✅ Discount reflected in final total
- ✅ Order includes promo code reference

**Actual Result:**
- [ ] Pass
- [X] Fail (details: Says applied but price isn't deducted.)

---

## Test Summary

**Total Test Cases:** 49

**By Priority:**
- Critical: 7
- High: 28
- Medium: 11
- Low: 3

**By Type:**
- Functional: 21
- Integration: 8
- Validation: 6
- UX: 7
- Security: 4
- Error Handling: 4
- Performance: 1
- Responsive: 3
- Code Quality: 1
- End-to-End: 3
- Edge Case: 2

---

## Test Execution Record

**Test Date:** 7-Aug-2026 
**Tester:** Aliyan 
**Environment:** [X] Local Dev [ ] Staging [ ] Production

**Results:**
- Passed: _____ / 49
- Failed: _____ / 49
- Blocked: _____ / 49
- Skipped: _____ / 49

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
1. Form persistence only works for guest users (privacy protection)
2. Password strength indicator is client-side only (backend validation required)
3. Animations may be reduced for users with `prefers-reduced-motion`

---

## Related Files

**Implementation Files:**
- `/app/checkout/CheckoutClient.tsx` - Main orchestrator (~150 lines)
- `/app/checkout/components/` - 9 focused components
- `/app/checkout/hooks/` - 5 custom hooks
- `/app/checkout/utils/` - Logger and validation utilities
- `/app/checkout/types.ts` - TypeScript interfaces

**Backup:**
- `/app/checkout/CheckoutClient-old.tsx` - Original 929-line monolith

**Related Specs:**
- Spec 017: Phone normalization
- Spec 030: CSRF protection and promo codes
