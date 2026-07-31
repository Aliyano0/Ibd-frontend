# Guest Checkout System

**Spec Number:** 027  
**Created:** 2026-07-30  
**Status:** Planning  
**Priority:** High (Core UX Improvement)

---

## Executive Summary

Enable guest checkout to reduce cart abandonment and increase conversion rates by allowing users to purchase without creating an account. Industry data shows 24-28% cart abandonment is caused by forced registration, and guest checkout can increase conversion by 35-45%.

### Key Features
- ✅ Purchase without account creation
- ✅ Post-purchase optional account creation  
- ✅ Guest order tracking via email + order number
- ✅ Seamless conversion from guest to registered user
- ✅ Backward compatible with existing authenticated checkout

---

## Business Impact

### Conversion Improvement
- **Expected lift:** 15-25% increase in checkout completion
- **Target:** Reduce cart abandonment from ~28% to ~10-15%
- **ROI:** Higher first-time buyer conversion, especially mobile users

### User Benefits
- Faster checkout for one-time buyers
- No password fatigue
- Lower friction for gift purchases and bulk orders
- Mobile-optimized flow (critical for Pakistan market)

---

## User Stories

### US-1: Guest Checkout Flow
**As a** first-time visitor  
**I want to** complete my purchase without creating an account  
**So that** I can buy quickly without commitment

**Acceptance Criteria:**
- Cart works without authentication (localStorage-based)
- Checkout collects shipping/contact info without login
- Order confirmation sent via email
- Order number provided for tracking

### US-2: Post-Purchase Account Creation
**As a** guest who just placed an order  
**I want to** create an account with my order details already filled  
**So that** I can track my order and shop faster next time

**Acceptance Criteria:**
- Checkbox on checkout: "Create account for faster future orders"
- If checked, only requires password (email/name pre-filled)
- Account auto-created on order placement
- Order immediately linked to new account

### US-3: Guest Order Tracking
**As a** guest customer  
**I want to** track my order using email and order number  
**So that** I can check delivery status without logging in

**Acceptance Criteria:**
- Public order tracking page: `/track-order`
- Input: email + order number
- Returns: order status, items, shipping info
- Rate-limited to prevent enumeration attacks

### US-4: Convert Guest Order to Account (Post-Purchase)
**As a** guest who received order confirmation  
**I want to** create an account to manage my order  
**So that** I can track delivery and reorder easily

**Acceptance Criteria:**
- Email contains "Create Account" CTA
- Link pre-fills email from order
- Account creation links existing order(s) to new account
- Success message shows linked orders

---

## Technical Architecture

### Current Flow (Authenticated)
```
User Login → Cart (DB) → Checkout → Order (userId required) → Confirmation
```

### New Flow (Guest + Authenticated)
```
Guest: LocalStorage Cart → Checkout (guest info) → Order (userId optional) → Confirmation
                                                          ↓
                                                    Optional: Create Account
                                                          ↓
                                                    Link Order to User

Auth:  Login → Cart (DB) → Checkout → Order (userId) → Confirmation (existing)
```

---

## Database Schema Changes

### Option A: Make `userId` Optional (Recommended)
**Pros:**
- Minimal schema change
- Clean separation of guest vs auth orders
- Easy to query guest orders

**Cons:**
- Need to handle nullable userId in queries

```prisma
model Order {
  id               String        @id @default(cuid())
  orderNumber      String        @unique @default(cuid())
  userId           String?       // ← Make nullable for guest orders
  guestEmail       String?       // ← Add for guest order tracking
  guestPhone       String?       // ← Add for contact
  // ... rest unchanged
  
  user    User?   @relation(fields: [userId], references: [id]) // ← Make optional
  
  @@index([guestEmail])  // ← Add index for guest order lookup
}
```

### Option B: Create GuestOrder Model (NOT Recommended)
Rejected - adds complexity and duplicates order logic.

---

## API Changes

### Backend: Modified Endpoints

#### 1. POST `/api/v1/orders` (Create Order)
**Current:** Requires authentication  
**New:** Optional authentication

```typescript
// BEFORE (order.controller.ts)
export const createOrder = async (req, res, next) => {
  const userId = req.user!.id;  // ← Requires auth
  const order = await orderService.createOrder(userId, req.body);
  // ...
};

// AFTER
export const createOrder = async (req, res, next) => {
  const userId = req.user?.id;  // ← Optional auth
  const isGuest = !userId;
  const order = await orderService.createOrder(req.body, userId, isGuest);
  // ...
};
```

**Request Body Changes:**
```typescript
interface CreateOrderData {
  // Existing fields
  shippingAddress: OrderAddress;
  billingAddress: OrderAddress;
  paymentMethod: PaymentMethod;
  notes?: string;
  sameAsShipping?: boolean;
  
  // NEW: Guest-specific fields (required if not authenticated)
  guestEmail?: string;      // Required for guest
  guestPhone?: string;      // Required for guest
  guestFullName?: string;   // Required for guest
  
  // NEW: Cart items (required for guest, ignored for auth users)
  items?: Array<{           // Required for guest (no DB cart)
    productId: string;
    variantId?: string;
    quantity: number;
  }>;
  
  // NEW: Optional account creation
  createAccount?: boolean;  // If true, create account on order placement
  password?: string;        // Required if createAccount=true
}
```

**Validation:**
- If authenticated: use existing cart from DB
- If guest: `items[]` array is required
- If guest: `guestEmail`, `guestPhone`, `guestFullName` required
- If `createAccount=true`: validate `password` (min 8 chars, complexity)

#### 2. POST `/api/v1/orders/track` (NEW - Guest Order Tracking)
**Purpose:** Allow guests to track orders without authentication

```typescript
POST /api/v1/orders/track
{
  "email": "guest@example.com",
  "orderNumber": "clxyz123"
}

Response:
{
  "success": true,
  "data": {
    "orderNumber": "clxyz123",
    "status": "PROCESSING",
    "items": [...],
    "shippingAddress": {...},
    "trackingNumber": "TRK123",
    "estimatedDelivery": "2026-08-05"
  }
}
```

**Security:**
- Rate limit: 5 requests per IP per 15 minutes
- No sensitive data returned (no payment info, no admin notes)
- Email must match order's `guestEmail`

#### 3. POST `/api/v1/orders/:orderId/convert-to-account` (NEW - Link Guest Order)
**Purpose:** Convert guest order to authenticated user order

```typescript
POST /api/v1/orders/:orderId/convert-to-account
{
  "email": "guest@example.com",      // Must match order's guestEmail
  "password": "SecurePass123!",
  "fullName": "John Doe"             // Optional, from order if not provided
}

Response:
{
  "success": true,
  "data": {
    "user": {...},
    "accessToken": "...",
    "refreshToken": "...",
    "linkedOrders": ["order123", "order456"]  // All guest orders with this email
  }
}
```

**Logic:**
1. Validate email matches order's `guestEmail`
2. Check if user with email already exists:
   - If yes: return error "Email already registered"
   - If no: create new user
3. Find all guest orders with this email
4. Update all orders: set `userId`, clear `guestEmail`
5. Return auth tokens

---

## Frontend Changes

### 1. Cart Store Update (`useCartStore`)

**Current:** Client-side only (localStorage)  
**No changes needed** - already localStorage-based

### 2. Checkout Flow Changes (`CheckoutClient.tsx`)

#### Step 1: Shipping Address
**Current:** Pre-fills from authenticated user profile  
**New:** 
- If authenticated: pre-fill from profile (existing behavior)
- If guest: empty form with all fields required
- Add "Already have an account? [Sign in]" link at top

#### Step 3: Review & Place Order
**Add:** Optional account creation checkbox (guests only)

```tsx
{!isAuthenticated && (
  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
    <label className="flex items-start gap-3 cursor-pointer">
      <input 
        type="checkbox" 
        checked={createAccount}
        onChange={(e) => setCreateAccount(e.target.checked)}
      />
      <div>
        <span className="font-bold">Create an account for faster checkout next time</span>
        <p className="text-sm text-gray-600 mt-1">
          Track your order and save your details for future purchases. 
          You'll just need to set a password.
        </p>
      </div>
    </label>
    
    {createAccount && (
      <div className="mt-3">
        <label>Password</label>
        <input 
          type="password" 
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 8 characters"
        />
        {passwordError && <p className="text-red-500 text-xs">{passwordError}</p>}
      </div>
    )}
  </div>
)}
```

### 3. Order Placement Logic Changes

**File:** `/app/actions/orders.ts`

```typescript
// BEFORE
export async function placeOrder(data: CreateOrderData) {
  const response = await apiClient('/orders', {
    method: 'POST',
    requireAuth: true,  // ← Blocks guests
    body: JSON.stringify(data),
  });
}

// AFTER
export async function placeOrder(
  data: CreateOrderData, 
  cartItems?: CartItem[],  // Pass from localStorage for guests
  createAccount?: boolean,
  password?: string
) {
  const response = await apiClient('/orders', {
    method: 'POST',
    requireAuth: false,  // ← Allow guests
    body: JSON.stringify({
      ...data,
      items: cartItems,  // Include cart items for guests
      createAccount,
      password
    }),
  });
}
```

### 4. New: Guest Order Tracking Page

**File:** `/app/track-order/page.tsx`

```tsx
'use client';

export default function TrackOrderPage() {
  const [email, setEmail] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleTrack = async () => {
    // Call POST /api/v1/orders/track
    // Display order details
  };

  return (
    // Form with email + order number inputs
    // Display order status, items, tracking info
  );
}
```

**SEO Metadata:**
```typescript
export const metadata = {
  title: 'Track Your Order - IBD',
  description: 'Track your Iqbal Book Depot order status and delivery.'
};
```

### 5. Order Success Screen Enhancement

**Current:** Shows "Track Your Order" link to `/user`  
**New:** 
- If guest + didn't create account: Show `/track-order` link
- If guest + created account: Show "Your account is ready! [Login]" message
- If authenticated: Show `/user` link (existing)

### 6. Email Template Updates

**Order Confirmation Email:**
- For guests: Add "Create Account" CTA button
- Link: `https://iqbalbookdepot.com/orders/{orderId}/create-account`
- Pre-fills email, requires only password

---

## Security Considerations

### 1. Rate Limiting
**Guest Order Tracking:**
- 5 requests per IP per 15 minutes
- Block after 10 failed attempts per email in 1 hour

**Guest Order Creation:**
- 3 orders per IP per day (prevent abuse)
- reCAPTCHA required (already implemented)

### 2. Data Validation
- Email format validation
- Phone number format (Pakistani format)
- All required fields validated on backend
- Cart items validated (stock, pricing, active products)

### 3. PII Protection
**Guest order tracking response excludes:**
- Payment details (even for COD)
- Admin notes
- User account info (if later linked)

### 4. Account Takeover Prevention
**Convert to account:**
- Email must exactly match order's `guestEmail`
- Password complexity requirements
- Email verification sent after account creation
- Can't convert if email already registered

---

## Migration Strategy

### Phase 1: Backend Foundation (Week 1)
1. ✅ Add `userId?`, `guestEmail`, `guestPhone` to Order model
2. ✅ Run Prisma migration
3. ✅ Update order service to handle guest orders
4. ✅ Add guest order tracking endpoint
5. ✅ Add convert-to-account endpoint
6. ✅ Update order validation logic
7. ✅ Add rate limiting middleware

### Phase 2: Frontend Implementation (Week 1-2)
1. ✅ Update checkout flow for guest mode
2. ✅ Add account creation checkbox
3. ✅ Update order placement action
4. ✅ Create guest order tracking page
5. ✅ Update order success screen
6. ✅ Update email templates

### Phase 3: Testing & QA (Week 2)
1. ✅ Test guest checkout end-to-end
2. ✅ Test account creation during checkout
3. ✅ Test post-purchase account creation
4. ✅ Test order tracking as guest
5. ✅ Test security (rate limiting, validation)
6. ✅ Test existing auth flow (no regressions)

### Phase 4: Deployment & Monitoring (Week 2)
1. ✅ Deploy backend changes
2. ✅ Deploy frontend changes
3. ✅ Monitor conversion rates
4. ✅ Monitor error logs
5. ✅ A/B test results

---

## Testing Requirements

### Unit Tests (Backend)
- ✅ Order service: createOrder with guest data
- ✅ Order service: trackGuestOrder
- ✅ Order service: convertGuestOrderToAccount
- ✅ Validation: guest order data
- ✅ Validation: cart items for guests
- ✅ Rate limiting middleware

### Integration Tests (Backend)
- ✅ POST /orders as guest (valid data)
- ✅ POST /orders as guest (invalid data)
- ✅ POST /orders with createAccount=true
- ✅ POST /orders/track (valid)
- ✅ POST /orders/track (invalid email)
- ✅ POST /orders/:id/convert-to-account
- ✅ POST /orders as authenticated (no regression)

### E2E Tests (Frontend)
- ✅ Guest checkout flow (cart → checkout → success)
- ✅ Guest checkout with account creation
- ✅ Guest order tracking
- ✅ Post-purchase account creation via email link
- ✅ Authenticated checkout (no regression)
- ✅ Mobile checkout flow (guest)

### Manual QA Checklist
- [ ] Guest can complete purchase without login
- [ ] Guest receives order confirmation email
- [ ] Guest can track order via email + order number
- [ ] Guest can create account during checkout
- [ ] Guest can create account after order (via email)
- [ ] Created account auto-links guest order
- [ ] Authenticated checkout still works
- [ ] Rate limiting blocks excessive requests
- [ ] Invalid data rejected properly
- [ ] Order emails formatted correctly
- [ ] Mobile UI works smoothly

---

## Success Metrics

### Primary KPIs
- **Cart Abandonment Rate:** Target <15% (from ~28%)
- **Checkout Completion Rate:** Target +35-45%
- **Guest Checkout Usage:** Target 60-70% of checkouts
- **Guest-to-Account Conversion:** Target 15-20%

### Secondary Metrics
- **Mobile Conversion Rate:** Should match desktop
- **Average Time to Complete Checkout:** Should decrease
- **First-Time Buyer Rate:** Should increase

### Monitoring
- Track guest vs auth order ratio
- Monitor post-purchase account creation rate
- Track order tracking page usage
- Monitor guest checkout errors/failures

---

## Edge Cases & Error Handling

### 1. Stock Depletion During Guest Checkout
**Scenario:** Guest adds item, stock runs out before checkout  
**Solution:** Validate stock on order placement, return clear error

### 2. Duplicate Email on Account Creation
**Scenario:** Guest creates account with email already registered  
**Solution:** Return error "Email already registered. [Login instead]"

### 3. Guest Order Linked to Wrong User
**Prevention:** Email must exactly match `order.guestEmail` to convert

### 4. Guest Cart Loss
**Mitigation:** LocalStorage persists. Show warning if user clears browser data.

### 5. Rate Limit Hit
**UX:** Show friendly message "Too many attempts. Try again in 15 minutes."

---

## Backward Compatibility

### Existing Features Unaffected
- ✅ Authenticated user checkout (no changes)
- ✅ User profile and saved addresses
- ✅ Order history page
- ✅ Admin order management
- ✅ Email notifications

### Migration
- Existing orders: `userId` required (unchanged)
- New guest orders: `userId` null, `guestEmail` set
- No data migration needed

---

## Future Enhancements (Out of Scope)

- **Guest cart sync:** Save guest cart to DB for recovery
- **Guest account auto-merge:** Automatically suggest account creation after N orders
- **Social login for guests:** "Checkout with Google" (skip password)
- **SMS order tracking:** Track via phone number instead of email

---

## Questions & Decisions

### Q1: Should we allow multiple guest orders with same email?
**A:** Yes. Users may buy for different recipients or multiple times.

### Q2: Should guest orders auto-link when user registers later?
**A:** Yes, if email matches. User confirms during account creation.

### Q3: Should we require email verification for guest-created accounts?
**A:** Yes, but don't block order placement. Send verification email, allow order tracking immediately.

### Q4: Should we show cart count for guests?
**A:** Yes, localStorage cart count already displayed in header.

---

## Implementation Checklist

### Backend (ibd-backend)
- [ ] Update Prisma schema
- [ ] Run migration
- [ ] Update order service
- [ ] Add guest order tracking endpoint
- [ ] Add convert-to-account endpoint
- [ ] Add rate limiting
- [ ] Write tests
- [ ] Update API documentation

### Frontend (ibd-frontend)
- [ ] Update checkout flow
- [ ] Add account creation checkbox
- [ ] Create order tracking page
- [ ] Update order actions
- [ ] Update email templates
- [ ] Write E2E tests
- [ ] Update this spec document

### Documentation
- [ ] Update backend spec file (ibd-backend/specs/)
- [ ] Update frontend CLAUDE.md if needed
- [ ] Update API docs
- [ ] Update README with new endpoints

---

**End of Specification**

---

## Addendum: Honeypot Protection

**Added:** 2026-07-31  
**Priority:** High (Security)

### Overview
Add honeypot field to checkout form to prevent bot submissions. This is a hidden field that legitimate users won't see or interact with, but bots will automatically fill out.

### Implementation

#### Frontend (Checkout Form)

**Location:** `CheckoutClient.tsx`

Add hidden field in shipping form:
```tsx
{/* Honeypot field - hidden from users */}
<div className="hidden" aria-hidden="true">
  <input
    type="text"
    name="website"
    id="website"
    tabIndex={-1}
    autoComplete="off"
    value={honeypot}
    onChange={(e) => setHoneypot(e.target.value)}
  />
</div>
```

**State:**
```typescript
const [honeypot, setHoneypot] = useState('');
```

**Validation:**
```typescript
const handlePlaceOrder = async () => {
  // Reject if honeypot is filled
  if (honeypot) {
    console.warn('[Security] Honeypot triggered - potential bot');
    setApiError('Unable to process order. Please try again.');
    setPlacing(false);
    return;
  }
  
  // ... rest of order logic
}
```

**Send to backend:**
```typescript
const orderData = {
  // ... other fields
  _honeypot: honeypot  // Empty for legitimate users
};
```

#### Backend Validation

**Location:** `order.controller.ts` or validation middleware

```typescript
export const createOrder = async (req, res, next) => {
  // Check honeypot
  if (req.body._honeypot) {
    logger.warn('[Security] Honeypot triggered', {
      ip: req.ip,
      honeypot: req.body._honeypot
    });
    
    return res.status(400).json({
      success: false,
      message: 'Invalid submission'
    });
  }
  
  // ... continue with order creation
};
```

### Security Benefits

1. **Passive protection** - No user interaction required
2. **Bot detection** - Bots auto-fill all fields
3. **Zero false positives** - Legitimate users never trigger it
4. **Complementary** - Works alongside reCAPTCHA
5. **No UX impact** - Completely invisible to users

### Best Practices

**Field naming:**
- Use generic names bots expect: "website", "email_confirm", "phone2"
- Avoid obvious names: "honeypot", "trap", "bot_field"

**CSS hiding:**
- Use `display: none` or `visibility: hidden`
- Add `position: absolute; left: -9999px` as fallback
- Include `aria-hidden="true"` for accessibility

**Backend handling:**
- Log but don't reveal why submission failed
- Return generic error message
- Consider rate-limiting triggered IPs

### Testing

**Manual:**
- [ ] Honeypot field is invisible in browser
- [ ] Filling honeypot blocks order placement
- [ ] Empty honeypot allows order placement
- [ ] Screen readers skip honeypot field

**Automated:**
- [ ] Unit test: honeypot filled → rejection
- [ ] Unit test: honeypot empty → allowed
- [ ] Integration test: bot simulation blocked

### Metrics to Monitor

- Honeypot trigger rate
- False positive rate (should be 0%)
- Correlation with reCAPTCHA failures

---

**End of Honeypot Addendum**
