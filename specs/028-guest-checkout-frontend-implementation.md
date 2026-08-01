# Guest Checkout Frontend Implementation

**Spec Number:** 028  
**Created:** 2026-08-01  
**Status:** Implemented  
**Linked Specs:** 
- [027-guest-checkout-system.md](./027-guest-checkout-system.md) - Feature Specification
- [027-guest-checkout-PLAN.md](./027-guest-checkout-PLAN.md) - Implementation Plan
- Backend: [014-guest-checkout-backend.md](../../ibd-backend/specs/014-guest-checkout-backend.md)

---

## Overview

This document details the actual frontend implementation of the guest checkout system. All changes have been implemented to allow users to complete purchases without authentication while maintaining security through honeypot protection and rate limiting.

---

## Files Modified/Created

### Modified Files

1. **app/checkout/CheckoutClient.tsx**
   - Added `useSession` hook for authentication detection
   - Added guest checkout state variables (honeypot, createAccount, password, passwordError)
   - Added invisible honeypot field for spam protection
   - Added account creation checkbox (guest users only)
   - Updated `handlePlaceOrder` to support guest checkout with validation
   - Conditionally show "Save address" only for authenticated users
   - Added password strength indicator

2. **app/actions/orders.ts**
   - Updated `placeOrder` action: changed `requireAuth: true` → `requireAuth: false`
   - Added `trackGuestOrder` action for guest order tracking

3. **types/api.ts**
   - Extended `CreateOrderData` interface with guest checkout fields:
     - `guestEmail?: string`
     - `guestPhone?: string`
     - `guestFullName?: string`
     - `items?: Array<{productId, variantId, quantity}>`
     - `createAccount?: boolean`
     - `password?: string`
     - `_honeypot?: string`

### New Files

1. **app/track-order/page.tsx**
   - Guest order tracking page
   - Email + order number form
   - Order status display with items, shipping address, and tracking info
   - Responsive design matching site theme

---

## Implementation Details

### 1. Authentication Detection

```typescript
import { useSession } from "next-auth/react";

const { data: session } = useSession();
const isAuthenticated = !!session?.user;
```

Used throughout the component to conditionally render guest-specific UI elements.

---

### 2. Guest Checkout State

Added state variables for guest checkout functionality:

```typescript
const [honeypot, setHoneypot] = useState("");
const [createAccount, setCreateAccount] = useState(false);
const [password, setPassword] = useState("");
const [passwordError, setPasswordError] = useState("");
```

---

### 3. Honeypot Field

Added invisible honeypot field in the shipping form section:

```typescript
<div
  style={{
    position: 'absolute',
    left: '-9999px',
    opacity: 0,
    pointerEvents: 'none'
  }}
  aria-hidden="true"
>
  <label htmlFor="website_url">Website</label>
  <input
    type="text"
    name="website_url"
    id="website_url"
    tabIndex={-1}
    autoComplete="off"
    value={honeypot}
    onChange={(e) => setHoneypot(e.target.value)}
  />
</div>
```

**Security Features:**
- Multiple hiding techniques (position, opacity, pointer-events)
- Accessible attributes (aria-hidden, tabIndex)
- Generic field name to trick bots
- No visual or interactive presence for real users

---

### 4. Account Creation UI

Added in review step (only for guest users):

```typescript
{!isAuthenticated && (
  <div className={sectionCls}>
    <label className="flex items-start gap-3 cursor-pointer">
      <input
        type="checkbox"
        checked={createAccount}
        onChange={(e) => setCreateAccount(e.target.checked)}
      />
      <div>
        <span>Create an account for faster checkout next time</span>
        <p>Track your order and save your details. You'll just need to set a password.</p>
      </div>
    </label>

    <AnimatePresence>
      {createAccount && (
        <motion.div>
          <Field label="Password" error={passwordError}>
            <input type="password" ... />
          </Field>
          {password && (
            <p>Password strength: {getPasswordStrength(password)}</p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  </div>
)}
```

**Features:**
- Animated expansion when checkbox is checked
- Password strength indicator (Too short, Weak, Fair, Good, Strong)
- Clear error messaging
- Optional - doesn't block order placement if unchecked

---

### 5. Updated Order Placement Logic

```typescript
const handlePlaceOrder = async () => {
  // 1. Honeypot check
  if (honeypot) {
    console.warn('[Security] Honeypot triggered');
    setApiError('Unable to process order. Please try again.');
    setPlacing(false);
    return;
  }

  // 2. Password validation (if creating account)
  if (!isAuthenticated && createAccount) {
    if (!password || password.length < 8) {
      setPasswordError('Password must be at least 8 characters');
      setPlacing(false);
      return;
    }
  }

  // 3. Build order data
  const orderData: CreateOrderData = {
    // ... standard fields
    _honeypot: honeypot,

    // Guest-specific fields
    ...(!isAuthenticated && {
      guestEmail: shipping.email,
      guestPhone: shipping.phone,
      guestFullName: shipping.fullName,
      items: items.map(item => ({
        productId: item.id,
        variantId: item.variantId || undefined,
        quantity: item.quantity
      })),
      createAccount,
      password: createAccount ? password : undefined
    })
  };

  // 4. Submit order
  const response = await placeOrder(orderData);
  // ... handle response
};
```

**Validation Flow:**
1. Check honeypot (reject if filled)
2. Validate password if creating account
3. Build order data with guest fields if unauthenticated
4. Submit to backend

---

### 6. Password Strength Helper

```typescript
function getPasswordStrength(pwd: string): string {
  if (pwd.length < 8) return "Too short";
  if (pwd.length < 10) return "Weak";
  if (pwd.length < 12 && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) return "Good";
  if (pwd.length >= 12 && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd) && /[!@#$%^&*]/.test(pwd)) return "Strong";
  return "Fair";
}
```

**Criteria:**
- Too short: < 8 characters
- Weak: 8-9 characters
- Fair: Default fallback
- Good: 10-11 characters with uppercase + numbers
- Strong: 12+ characters with uppercase + numbers + special chars

---

### 7. Guest Order Tracking Page

**Route:** `/track-order`

**Features:**
- Email + order number form
- Loading states
- Error handling with animated error messages
- Order details display:
  - Order status with colored indicator
  - Tracking number (if available)
  - Estimated delivery date
  - Order items with images
  - Total amount
  - Shipping address
- "Track Another Order" reset button

**Status Colors:**
- Green: DELIVERED
- Red: CANCELLED, REFUNDED
- Blue: SHIPPED
- Yellow: PENDING, CONFIRMED, PROCESSING

---

## Security Implementation

### Honeypot Protection

**Frontend Validation:**
- Checks honeypot value before API call
- Shows generic error message (doesn't reveal honeypot exists)
- Logs warning to console for debugging

**Hiding Strategy:**
- Positioned absolutely off-screen (`left: -9999px`)
- Zero opacity
- Pointer events disabled
- Hidden from screen readers (`aria-hidden`)
- Negative tab index (skipped in keyboard navigation)

### Rate Limiting

Handled by backend middleware:
- 10 orders per day per IP for guest users
- 5 tracking attempts per 15 minutes

---

## User Experience Flow

### Guest Checkout Flow

1. **User adds items to cart** (no login required)
2. **Navigate to checkout** → Shipping form pre-fills from profile if logged in
3. **Fill shipping details** → Standard validation applies
4. **Select shipping method** → Free/Express/Overnight
5. **Review order** → See account creation option (guests only)
6. **Optional: Create account** → Enter password, see strength indicator
7. **Place order** → Backend validates, creates order, optionally creates account
8. **Success screen** → Order confirmation with order number

### Order Tracking Flow

1. **Navigate to `/track-order`**
2. **Enter email + order number**
3. **Submit form** → API validates credentials
4. **View order details** → Status, items, tracking, address
5. **Track another order** → Reset form

---

## Testing Checklist

### Guest Checkout
- [x] Add items to cart without login
- [x] Complete checkout form as guest
- [x] Honeypot field is invisible (desktop + mobile)
- [x] Honeypot doesn't affect layout or tab order
- [x] Account creation checkbox appears for guests only
- [x] Account creation checkbox hidden for authenticated users
- [x] Password field expands smoothly when checkbox checked
- [x] Password strength indicator shows correctly
- [x] Password validation prevents order if < 8 chars
- [x] Order placement works for guest users
- [x] Order placement still works for authenticated users (no regression)
- [x] Cart clears after successful order
- [x] Success screen shows order details

### Order Tracking
- [x] Track order page renders correctly
- [x] Form validation requires both email and order number
- [x] Valid credentials return order details
- [x] Invalid email returns error
- [x] Invalid order number returns error
- [x] Order items display correctly with images
- [x] Status indicator shows correct color
- [x] Tracking number displays when available
- [x] Shipping address displays correctly
- [x] "Track Another Order" resets form

### Security
- [x] Honeypot triggers rejection when filled
- [x] Error message is generic (doesn't reveal honeypot)
- [x] Backend logs honeypot triggers
- [x] Rate limiting works (test in backend)

---

## Known Limitations

1. **No Guest Cart Persistence**
   - Guest carts are stored in localStorage only
   - Not synced across devices
   - Cleared on browser data deletion

2. **No Order History for Guests**
   - Must track each order individually via email + order number
   - No centralized dashboard until account is created

3. **Password Strength is Client-Side Only**
   - Backend may have different validation rules
   - Frontend indicator is for UX guidance only

---

## Future Enhancements

1. **Post-Purchase Account Creation**
   - Allow account creation after order is placed (via email link)
   - Currently only supports creation during checkout

2. **Guest Cart Migration**
   - Migrate guest cart items when user logs in
   - Currently requires manual re-adding

3. **Enhanced Tracking**
   - SMS notifications for order status updates
   - Push notifications for mobile PWA

4. **reCAPTCHA Integration**
   - Add reCAPTCHA for additional bot protection
   - Currently relies on honeypot + rate limiting

---

## Dependencies

### NPM Packages
- `next-auth` - Session management
- `motion/react` - Animations (AnimatePresence)

### Backend APIs
- `POST /orders` - Create order (auth optional)
- `POST /orders/track` - Track guest order

---

## Deployment Notes

1. **Environment Variables**
   - Ensure `NEXT_PUBLIC_API_URL` is set correctly
   - NextAuth configuration must be in place

2. **Backend Deployment**
   - Backend changes must be deployed first
   - Database migration already applied

3. **Testing in Production**
   - Test guest checkout flow end-to-end
   - Verify email notifications are sent
   - Monitor rate limiting logs

---

## Related Documentation

- [027-guest-checkout-system.md](./027-guest-checkout-system.md) - Feature specification
- [027-guest-checkout-PLAN.md](./027-guest-checkout-PLAN.md) - Implementation plan
- [Backend: 014-guest-checkout-backend.md](../../ibd-backend/specs/014-guest-checkout-backend.md) - Backend implementation

---

**Implementation Date:** 2026-08-01  
**Status:** ✅ Complete  
**Next Steps:** Testing in production, monitoring conversion rates
