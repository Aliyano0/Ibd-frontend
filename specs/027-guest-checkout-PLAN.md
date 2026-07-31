# Guest Checkout Implementation Plan

**Spec Number:** 027  
**Created:** 2026-07-31  
**Status:** Planning  
**Linked Spec:** [027-guest-checkout-system.md](./027-guest-checkout-system.md)

---

## Overview

This document outlines the step-by-step implementation plan for the Guest Checkout System. The work is divided into phases with clear dependencies and testing requirements.

**Estimated Timeline:** 2 weeks  
**Priority:** High  
**Risk Level:** Medium (authentication flow changes)

---

## Implementation Phases

### Phase 1: Backend Database & Core Logic (3-4 days)

#### 1.1 Database Schema Changes

**File:** `/mnt/c/Study/ibd-backend/prisma/schema.prisma`

**Changes:**
```prisma
model Order {
  id               String        @id @default(cuid())
  orderNumber      String        @unique @default(cuid())
  userId           String?       // ← Make nullable (was: String)
  guestEmail       String?       // ← NEW: Guest order email
  guestPhone       String?       // ← NEW: Guest contact
  // ... rest unchanged
  
  user    User?   @relation(fields: [userId], references: [id])  // ← Make optional
  
  @@index([guestEmail])  // ← NEW: Index for guest lookup
  @@index([userId])      // Existing
  @@index([orderNumber]) // Existing
}
```

**Migration Steps:**
1. Update schema.prisma
2. Run: `npx prisma migrate dev --name add_guest_order_support`
3. Run: `npx prisma generate`
4. Verify migration in Neon dashboard

**Validation:**
- [ ] Migration applied successfully
- [ ] Existing orders unaffected (userId still populated)
- [ ] New indexes created

---

#### 1.2 Update Order Service

**File:** `/mnt/c/Study/ibd-backend/src/services/order.service.ts`

**Changes to `createOrder` function:**

```typescript
// BEFORE
export const createOrder = async (userId: string, data: CreateOrderData) => {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    // ...
  });
  // ...
}

// AFTER
export const createOrder = async (
  data: CreateOrderData,
  userId?: string,  // ← Optional
  isGuest: boolean = false
) => {
  // Guest flow: use items from request body
  if (isGuest) {
    if (!data.items || data.items.length === 0) {
      throw new BadRequestError('Cart items are required for guest orders');
    }
    if (!data.guestEmail || !data.guestPhone || !data.guestFullName) {
      throw new BadRequestError('Guest contact information is required');
    }
    
    // Validate and process items directly (no DB cart)
    const orderItems = await validateAndPrepareGuestCartItems(data.items);
    
    // Create order with guestEmail, userId = null
    const order = await prisma.order.create({
      data: {
        userId: null,
        guestEmail: data.guestEmail,
        guestPhone: data.guestPhone,
        // ... rest of order data
        items: {
          create: orderItems
        }
      }
    });
    
    // Handle optional account creation
    if (data.createAccount && data.password) {
      const newUser = await createGuestAccount(data.guestEmail, data.password, data.guestFullName);
      // Link order to new user
      await prisma.order.update({
        where: { id: order.id },
        data: { 
          userId: newUser.id,
          guestEmail: null  // Clear guest fields
        }
      });
    }
    
    return order;
  }
  
  // Authenticated flow: use existing cart (unchanged)
  const cart = await prisma.cart.findUnique({
    where: { userId },
    // ... existing logic
  });
  // ...
}

// NEW helper function
async function validateAndPrepareGuestCartItems(items: CartItemInput[]) {
  const orderItems = [];
  
  for (const item of items) {
    const product = await prisma.product.findUnique({
      where: { id: item.productId },
      include: { variants: true }
    });
    
    if (!product || !product.isActive) {
      throw new BadRequestError(`Product not available`);
    }
    
    // Stock validation
    if (product.stockQuantity < item.quantity) {
      throw new BadRequestError(`Insufficient stock for ${product.name}`);
    }
    
    orderItems.push({
      productId: item.productId,
      variantId: item.variantId || null,
      quantity: item.quantity,
      unitPrice: Number(product.price),
      totalPrice: Number(product.price) * item.quantity,
      productName: product.name,
      sku: product.sku
    });
  }
  
  return orderItems;
}
```

**Testing:**
- [ ] Guest order creation works
- [ ] Authenticated order creation still works (no regression)
- [ ] Stock validation works for guest orders
- [ ] Account creation during checkout works

---

#### 1.3 Add Guest Order Tracking Endpoint

**File:** `/mnt/c/Study/ibd-backend/src/controllers/order.controller.ts`

**New Controller:**
```typescript
export const trackGuestOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, orderNumber } = req.body;
    const order = await orderService.trackGuestOrder(email, orderNumber);
    sendSuccess(res, order);
  } catch (error) {
    next(error);
  }
};
```

**File:** `/mnt/c/Study/ibd-backend/src/services/order.service.ts`

**New Service Function:**
```typescript
export const trackGuestOrder = async (email: string, orderNumber: string) => {
  const order = await prisma.order.findFirst({
    where: {
      orderNumber,
      OR: [
        { guestEmail: email },
        { user: { email } }  // Also allow tracking converted orders
      ]
    },
    include: {
      items: {
        include: {
          product: {
            select: {
              name: true,
              images: { take: 1 }
            }
          }
        }
      }
    }
  });
  
  if (!order) {
    throw new NotFoundError('Order not found or email does not match');
  }
  
  // Return sanitized order (no payment details, admin notes)
  return {
    orderNumber: order.orderNumber,
    status: order.status,
    items: order.items,
    shippingAddress: order.shippingAddress,
    total: order.total,
    trackingNumber: order.trackingNumber,
    estimatedDelivery: order.estimatedDelivery,
    createdAt: order.createdAt
  };
};
```

**Testing:**
- [ ] Valid email + order number returns order
- [ ] Invalid email returns 404
- [ ] Invalid order number returns 404
- [ ] No sensitive data leaked

---

#### 1.4 Add Rate Limiting Middleware

**File:** `/mnt/c/Study/ibd-backend/src/middleware/rateLimiter.ts`

**New Middleware:**
```typescript
import rateLimit from 'express-rate-limit';

export const guestOrderTrackingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: 'Too many order tracking attempts. Please try again in 15 minutes.',
  standardHeaders: true,
  legacyHeaders: false,
});

export const guestOrderCreationLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, // 24 hours
  max: 3, // 3 orders per day per IP
  message: 'Order limit reached. Please try again tomorrow.',
  skip: (req) => !!req.user, // Skip for authenticated users
});
```

**Testing:**
- [ ] Rate limit blocks after 5 tracking attempts
- [ ] Rate limit resets after 15 minutes
- [ ] Authenticated users bypass order creation limit

---

#### 1.5 Update Routes

**File:** `/mnt/c/Study/ibd-backend/src/routes/order.routes.ts`

**Changes:**
```typescript
import { guestOrderTrackingLimiter, guestOrderCreationLimiter } from '@middleware/rateLimiter.js';

// Update existing route
router.post(
  '/',
  guestOrderCreationLimiter,
  optionalAuth,  // ← Change from requireAuth
  validateCreateOrder,
  createOrder
);

// New route
router.post(
  '/track',
  guestOrderTrackingLimiter,
  validateTrackOrder,
  trackGuestOrder
);
```

**New Validator:** `/mnt/c/Study/ibd-backend/src/validators/order.validator.ts`

```typescript
export const validateTrackOrder = [
  body('email').isEmail().normalizeEmail(),
  body('orderNumber').isString().trim().notEmpty(),
  handleValidationErrors,
];
```

---

### Phase 2: Frontend Checkout Flow (4-5 days)

#### 2.1 Update Checkout Component

**File:** `/mnt/c/Study/ibd-frontend/app/checkout/CheckoutClient.tsx`

**Changes:**

1. **Add authentication check:**
```typescript
import { useSession } from 'next-auth/react';

export default function CheckoutClient() {
  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;
  
  // ... rest of component
}
```

2. **Add guest-specific state:**
```typescript
const [createAccount, setCreateAccount] = useState(false);
const [password, setPassword] = useState('');
const [passwordError, setPasswordError] = useState('');
```

3. **Update shipping form validation:**
```typescript
// Existing validation works - just ensure all fields required for guests
```

4. **Add account creation checkbox (Step 3: Review):**
```typescript
{!isAuthenticated && (
  <div className={sectionCls}>
    <label className="flex items-start gap-3 cursor-pointer">
      <input 
        type="checkbox" 
        checked={createAccount}
        onChange={(e) => setCreateAccount(e.target.checked)}
        className="mt-1"
      />
      <div>
        <span className="font-jaldi font-bold text-sm text-ibd-dark">
          Create an account for faster checkout next time
        </span>
        <p className="font-jaldi text-xs text-gray-500 mt-1">
          Track your order and save your details. You'll just need to set a password.
        </p>
      </div>
    </label>
    
    <AnimatePresence>
      {createAccount && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="mt-4"
        >
          <Field label="Password" error={passwordError}>
            <input 
              type="password" 
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setPasswordError('');
              }}
              placeholder="Minimum 8 characters"
              className={inputCls(passwordError)}
            />
          </Field>
          {password && (
            <p className="font-jaldi text-xs text-gray-500 mt-1">
              Password strength: {getPasswordStrength(password)}
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  </div>
)}
```

5. **Update handlePlaceOrder:**
```typescript
const handlePlaceOrder = async () => {
  setPlacing(true);
  setApiError('');
  
  // Validate password if creating account
  if (!isAuthenticated && createAccount) {
    if (!password || password.length < 8) {
      setPasswordError('Password must be at least 8 characters');
      setPlacing(false);
      return;
    }
  }
  
  try {
    const orderData: CreateOrderData = {
      shippingAddress: {
        fullName: shipping.fullName,
        phoneNumber: shipping.phone,
        addressLine1: shipping.address,
        addressLine2: '',
        city: shipping.city,
        state: shipping.province,
        postalCode: shipping.postalCode,
        country: 'Pakistan',
      },
      billingAddress: {
        fullName: shipping.fullName,
        phoneNumber: shipping.phone,
        addressLine1: shipping.address,
        addressLine2: '',
        city: shipping.city,
        state: shipping.province,
        postalCode: shipping.postalCode,
        country: 'Pakistan',
      },
      paymentMethod: 'COD',
      notes: `Shipping: ${SHIPPING_OPTIONS.find(o => o.id === shippingId)?.label}`,
      sameAsShipping: true,
      
      // Guest-specific fields
      ...((!isAuthenticated) && {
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
    
    const response = await placeOrder(orderData);
    
    if (response.success && response.data) {
      setOrderId(response.data.id);
      clearCart();
      setPlaced(true);
    } else {
      setApiError(response.message || 'Failed to place order');
      setPlacing(false);
    }
  } catch (error: any) {
    setApiError(error.message || 'An error occurred');
    setPlacing(false);
  }
};
```

**Testing:**
- [ ] Guest checkout works without login
- [ ] Account creation checkbox appears for guests only
- [ ] Password validation works
- [ ] Order placement succeeds for guests
- [ ] Order placement still works for authenticated users

---

#### 2.2 Update Order Action

**File:** `/mnt/c/Study/ibd-frontend/app/actions/orders.ts`

**Changes:**
```typescript
export async function placeOrder(data: CreateOrderData): Promise<ApiResponse<Order>> {
  try {
    const response = await apiClient<Order>('/orders', {
      method: 'POST',
      requireAuth: false,  // ← Change from true
      body: JSON.stringify(data),
    });

    return response;
  } catch (error: any) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: undefined,
    };
  }
}
```

---

#### 2.3 Create Guest Order Tracking Page

**File:** `/mnt/c/Study/ibd-frontend/app/track-order/page.tsx`

**New Page:**
```typescript
'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Link from 'next/link';
import Image from 'next/image';

export default function TrackOrderPage() {
  const [email, setEmail] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleTrack = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, orderNumber })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setOrder(data.data);
      } else {
        setError(data.message || 'Order not found');
      }
    } catch (err: any) {
      setError('Failed to track order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-ibd-cream">
      {/* Header */}
      <div className="bg-ibd-navy py-10">
        <div className="max-w-300 mx-auto px-6">
          <h1 className="font-jacquesShadow text-white text-3xl md:text-4xl tracking-widest uppercase">
            Track Your Order
          </h1>
        </div>
      </div>

      <div className="max-w-180 mx-auto px-6 py-10">
        {!order ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100"
          >
            <p className="font-jaldi text-gray-600 mb-6">
              Enter your email and order number to track your order status.
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl font-jaldi"
                />
              </div>
              
              <div>
                <label className="block font-jaldi font-bold text-xs uppercase tracking-widest text-gray-500 mb-2">
                  Order Number
                </label>
                <input
                  type="text"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="e.g., clxyz123abc"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl font-jaldi"
                />
              </div>
              
              {error && (
                <p className="font-jaldi text-sm text-red-500">{error}</p>
              )}
              
              <button
                onClick={handleTrack}
                disabled={loading || !email || !orderNumber}
                className="w-full btn-primary disabled:opacity-50"
              >
                {loading ? 'Tracking...' : 'Track Order'}
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Order Status */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h2 className="font-jaldi font-bold text-lg text-ibd-dark mb-4">
                Order #{order.orderNumber}
              </h2>
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${
                  order.status === 'DELIVERED' ? 'bg-green-500' :
                  order.status === 'CANCELLED' ? 'bg-red-500' :
                  'bg-yellow-500'
                }`} />
                <span className="font-jaldi font-bold text-sm">
                  {order.status}
                </span>
              </div>
              {order.trackingNumber && (
                <p className="font-jaldi text-sm text-gray-600 mt-2">
                  Tracking: {order.trackingNumber}
                </p>
              )}
            </div>
            
            {/* Order Items */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h3 className="font-jaldi font-bold text-sm uppercase tracking-widest text-gray-500 mb-4">
                Order Items
              </h3>
              <div className="space-y-3">
                {order.items?.map((item: any) => (
                  <div key={item.id} className="flex items-center gap-4">
                    <div className="relative w-16 h-16 rounded-lg bg-gray-50" />
                    <div className="flex-1">
                      <p className="font-jaldi font-bold text-sm">{item.productName}</p>
                      <p className="font-jaldi text-xs text-gray-500">Qty: {item.quantity}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <button
              onClick={() => {
                setOrder(null);
                setEmail('');
                setOrderNumber('');
              }}
              className="text-ibd-navy hover:underline font-jaldi text-sm"
            >
              ← Track Another Order
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
```

**Metadata:**
```typescript
export const metadata = {
  title: 'Track Your Order - Iqbal Book Depot',
  description: 'Track your order status and delivery.'
};
```

**Testing:**
- [ ] Page renders correctly
- [ ] Form validation works
- [ ] Order tracking succeeds with valid data
- [ ] Error messages display properly
- [ ] Order details render correctly

---

### Phase 3: Testing & QA (2-3 days)

#### 3.1 Backend Unit Tests

**File:** `/mnt/c/Study/ibd-backend/tests/services/order.service.test.ts`

**New Tests:**
- [ ] `createOrder` with guest data creates order
- [ ] `createOrder` with guest + createAccount creates user and links order
- [ ] `createOrder` validates stock for guest items
- [ ] `trackGuestOrder` returns order for valid email
- [ ] `trackGuestOrder` rejects invalid email
- [ ] Rate limiters work correctly

#### 3.2 Backend Integration Tests

**New Test File:** `/mnt/c/Study/ibd-backend/tests/integration/guest-checkout.test.ts`

- [ ] POST /orders as guest (valid)
- [ ] POST /orders as guest (invalid items)
- [ ] POST /orders as guest with account creation
- [ ] POST /orders/track (valid)
- [ ] POST /orders/track (rate limit)
- [ ] POST /orders as authenticated user (no regression)

#### 3.3 Frontend E2E Tests

**Consider using Playwright or similar:**

- [ ] Guest can add items to cart
- [ ] Guest can complete checkout
- [ ] Guest can create account during checkout
- [ ] Guest can track order
- [ ] Auth user checkout still works

#### 3.4 Manual QA Checklist

**Guest Checkout:**
- [ ] Add items to cart without login
- [ ] Complete checkout form
- [ ] Place order successfully
- [ ] Receive confirmation email
- [ ] Check account creation checkbox
- [ ] Create account during checkout
- [ ] Login with new account
- [ ] See order in user dashboard

**Order Tracking:**
- [ ] Access /track-order page
- [ ] Enter valid email + order number
- [ ] View order status
- [ ] Try invalid email (should fail)
- [ ] Hit rate limit (should block)

**Regression Testing:**
- [ ] Authenticated checkout still works
- [ ] User profile works
- [ ] Admin order management works
- [ ] Email notifications sent correctly

---

### Phase 4: Deployment (1 day)

#### 4.1 Backend Deployment

**Steps:**
1. Run database migration on production
2. Deploy backend with new code
3. Monitor logs for errors
4. Test guest order creation in production

**Rollback Plan:**
- Revert to previous backend version
- Database schema is backward compatible (userId still works)

#### 4.2 Frontend Deployment

**Steps:**
1. Build frontend
2. Deploy to production
3. Test checkout flow
4. Monitor analytics

**Rollback Plan:**
- Revert frontend to previous version
- Backend still supports authenticated checkout

#### 4.3 Monitoring

**Metrics to Watch:**
- Guest checkout conversion rate
- Error rates in order creation
- Rate limit hits
- Email delivery rates
- Database query performance

---

## Risk Mitigation

### High Priority Risks

**Risk:** Order creation fails for guests  
**Mitigation:** Extensive testing, fallback error messages, backend validation

**Risk:** Account creation during checkout fails  
**Mitigation:** Make account creation non-blocking (order still placed if it fails)

**Risk:** Stock depletion race condition  
**Mitigation:** Use database transactions for stock updates

**Risk:** Rate limiting too aggressive  
**Mitigation:** Monitor hit rates, adjust limits if needed

**Risk:** Email delivery fails  
**Mitigation:** Queue emails, retry failed sends, log all attempts

---

## Success Criteria

- [ ] Guest can complete purchase without authentication
- [ ] Conversion rate increases by 15%+
- [ ] No regressions in authenticated checkout
- [ ] Guest order tracking works
- [ ] Post-checkout account creation works
- [ ] All tests pass
- [ ] Production deployment successful
- [ ] Email notifications working

---

## Post-Launch Tasks

1. Monitor conversion rates for 1 week
2. Gather user feedback
3. Optimize checkout flow based on data
4. Consider A/B testing variations
5. Document learnings

---

**Next Steps:**
1. Get approval for implementation plan
2. Start Phase 1: Backend changes
3. Daily standups to track progress
4. Weekly review of metrics after launch

---

**End of Implementation Plan**

---

## Phase 2.4: Honeypot Protection (Added Security)

### Overview
Add invisible honeypot field to checkout form to catch bot submissions. This is a passive security measure that works alongside reCAPTCHA.

### Frontend Implementation

**File:** `/mnt/c/Study/ibd-frontend/app/checkout/CheckoutClient.tsx`

#### 1. Add State
```typescript
const [honeypot, setHoneypot] = useState('');
```

#### 2. Add Hidden Field (in shipping form section)
```typescript
{/* Honeypot - invisible to users, visible to bots */}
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

#### 3. Update handlePlaceOrder
```typescript
const handlePlaceOrder = async () => {
  setPlacing(true);
  setApiError('');
  
  // Honeypot check (first line of defense)
  if (honeypot) {
    console.warn('[Security] Honeypot triggered');
    setApiError('Unable to process order. Please try again.');
    setPlacing(false);
    return;
  }
  
  // Password validation for account creation
  if (!isAuthenticated && createAccount) {
    if (!password || password.length < 8) {
      setPasswordError('Password must be at least 8 characters');
      setPlacing(false);
      return;
    }
  }
  
  // ... rest of order placement logic
}
```

#### 4. Include in Request Body
```typescript
const orderData: CreateOrderData = {
  // ... all existing fields
  _honeypot: honeypot,  // Empty for real users
};
```

### Backend Implementation

**File:** `/mnt/c/Study/ibd-backend/src/controllers/order.controller.ts`

```typescript
export const createOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Honeypot validation
    if (req.body._honeypot) {
      logger.warn('[Security] Honeypot triggered', {
        ip: req.ip,
        userAgent: req.get('user-agent'),
        honeypotValue: req.body._honeypot
      });
      
      return res.status(400).json({
        success: false,
        message: 'Invalid submission'
      });
    }
    
    // Remove honeypot from body before processing
    delete req.body._honeypot;
    
    // Continue with order creation
    const userId = req.user?.id;
    const isGuest = !userId;
    const order = await orderService.createOrder(req.body, userId, isGuest);
    sendCreated(res, order, 'Order created successfully');
  } catch (error) {
    next(error);
  }
};
```

### Testing Checklist

**Visual Tests:**
- [ ] Honeypot field is completely invisible on desktop
- [ ] Honeypot field is completely invisible on mobile
- [ ] Honeypot doesn't affect form layout
- [ ] Honeypot doesn't cause layout shift

**Functional Tests:**
- [ ] Empty honeypot: Order places successfully
- [ ] Filled honeypot: Order blocked with generic error
- [ ] Backend logs honeypot trigger
- [ ] Error message doesn't reveal honeypot exists

**Accessibility Tests:**
- [ ] Screen reader skips honeypot field (test with NVDA/JAWS)
- [ ] Tab navigation skips honeypot
- [ ] aria-hidden properly set

**Bot Simulation:**
- [ ] Auto-fill tools fill honeypot (triggers block)
- [ ] Manual form submission bypasses honeypot

### Security Notes

**Field Naming Strategy:**
- Use generic field name: "website_url", "company_name", "phone2"
- Avoid obvious names: "honeypot", "trap", "bot_field"
- Makes bots more likely to fill it

**Hiding Strategy:**
- Multiple CSS techniques for robustness:
  - Absolute positioning off-screen
  - Zero opacity
  - Pointer events disabled
  - Aria-hidden for screen readers
  - Negative tab index

**Response Strategy:**
- Return generic error (don't reveal honeypot)
- Log trigger for security monitoring
- Don't block IP immediately (rate limiter handles that)

**Limitations:**
- Only catches unsophisticated bots
- Smart bots may detect and skip hidden fields
- Use alongside reCAPTCHA for comprehensive protection

### Monitoring

**Metrics to Track:**
- Honeypot trigger rate (should be very low)
- Correlation with reCAPTCHA failures
- IP addresses triggering honeypot
- User-agent patterns of triggers

**Expected Results:**
- Trigger rate: < 0.1% of submissions
- False positives: 0% (if properly hidden)
- Bot reduction: 20-40% decrease in spam orders

---

