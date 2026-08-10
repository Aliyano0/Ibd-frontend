# Spec 033: Checkout Login/Guest Fork with Feature Flag

**Status:** Complete  
**Priority:** Medium  
**Dependencies:** Spec 029 (Checkout Refactoring)

## Implementation Status

✅ **All Features Complete**
- ✅ CheckoutGate component (`app/checkout/components/CheckoutGate.tsx`)
- ✅ Feature flag system (`lib/features.ts`)
- ✅ Login/guest fork UI with benefits comparison
- ✅ Analytics tracking for path selection
- ✅ Mobile-responsive design
- ✅ Integration in CheckoutClient (`app/checkout/CheckoutClient.tsx`)

**Completion Date:** 2026-08-09  
**Last Updated:** 2026-08-10

## Overview

Add a clear fork at checkout entry that guides users to either login for a faster checkout experience or continue as a guest. This improvement reduces friction for returning customers while maintaining a smooth guest checkout flow. Implemented as a feature-flagged component that can be toggled on/off without code changes.

## Problem Statement

Current checkout flow doesn't clearly communicate the benefits of logging in vs. guest checkout:
- Returning users with saved addresses must manually login before checkout
- New users don't understand the tradeoff between guest vs. account checkout
- No clear path to encourage account creation for better UX
- Users discover login option only after starting guest checkout

## Goals

1. **Reduce friction** for returning customers with saved information
2. **Increase conversion** by clearly presenting both paths
3. **Improve account creation rate** by highlighting benefits
4. **Maintain flexibility** to disable feature via configuration flag

## Scope

### In Scope
- CheckoutGate component with login/guest fork UI
- Feature flag system using environment variable
- Benefit comparison display (saved addresses, order history, faster checkout)
- Smooth transition to either login modal or guest checkout
- Mobile-responsive design
- Analytics tracking for path selection

### Out of Scope
- Express checkout (one-click, saved payment methods)
- Social login options (Google, Facebook)
- Guest-to-account migration during checkout (separate feature)
- Checkout progress preservation across login

## Technical Design

### Feature Flag System

**Environment Variable:**
```bash
# .env.local (gitignored)
NEXT_PUBLIC_ENABLE_CHECKOUT_GATE=true

# .env.example (committed)
# Enable login/guest fork at checkout entry
# Set to 'true' to show fork, 'false' to use legacy flow
NEXT_PUBLIC_ENABLE_CHECKOUT_GATE=false
```

**Config Access:**
```typescript
// lib/features.ts
export const features = {
  checkoutGate: process.env.NEXT_PUBLIC_ENABLE_CHECKOUT_GATE === 'true',
} as const;
```

### Component Structure

**Location:** `/app/checkout/components/CheckoutGate.tsx`

**Interface:**
```typescript
interface CheckoutGateProps {
  onGuestSelected: () => void;
  onLoginSelected: () => void;
}

export function CheckoutGate({ 
  onGuestSelected, 
  onLoginSelected 
}: CheckoutGateProps) {
  // Component implementation
}
```

**Visual Design:**

```
┌─────────────────────────────────────────────────────┐
│                    Checkout                         │
│                                                     │
│  ┌──────────────────┐    ┌──────────────────┐    │
│  │  Have Account?   │    │   New Customer?  │    │
│  │                  │    │                  │    │
│  │  ✓ Saved info   │    │  ✓ Quick start  │    │
│  │  ✓ Order history│    │  ✓ No signup    │    │
│  │  ✓ Fast checkout│    │  ✓ Optional acct│    │
│  │                  │    │                  │    │
│  │  [Login Button] │    │ [Guest Button]  │    │
│  └──────────────────┘    └──────────────────┘    │
│                                                     │
│         Your cart: 3 items • Rs. 15,000           │
└─────────────────────────────────────────────────────┘
```

### Implementation

**CheckoutGate Component:**

```tsx
'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { motion } from 'motion/react';
import { useCartStore } from '@/store/useCartStore';

interface CheckoutGateProps {
  onGuestSelected: () => void;
}

export function CheckoutGate({ onGuestSelected }: CheckoutGateProps) {
  const { items, subtotal } = useCartStore();
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    await signIn('credentials', {
      callbackUrl: '/checkout',
      redirect: true,
    });
  };

  return (
    <div className="min-h-screen bg-ibd-cream flex items-center justify-center px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl w-full"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="font-jaldi font-bold text-3xl text-ibd-dark mb-2">
            Checkout
          </h1>
          <p className="font-jaldi text-sm text-gray-600">
            {items.length} {items.length === 1 ? 'item' : 'items'} • Rs. {subtotal().toLocaleString()}
          </p>
        </div>

        {/* Fork Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Login Path */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="bg-white rounded-2xl border-2 border-ibd-navy shadow-lg p-6 cursor-pointer"
            onClick={handleLogin}
          >
            <div className="text-center mb-4">
              <div className="w-16 h-16 bg-ibd-navy/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-8 h-8 text-ibd-navy" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h2 className="font-jaldi font-bold text-xl text-ibd-dark mb-1">
                Have an Account?
              </h2>
              <p className="font-jaldi text-xs text-gray-600">
                Login for a faster checkout
              </p>
            </div>

            <ul className="space-y-2 mb-6">
              <li className="flex items-start gap-2">
                <svg className="w-4 h-4 text-green-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="font-jaldi text-sm text-gray-700">
                  Use saved addresses
                </span>
              </li>
              <li className="flex items-start gap-2">
                <svg className="w-4 h-4 text-green-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="font-jaldi text-sm text-gray-700">
                  Track order history
                </span>
              </li>
              <li className="flex items-start gap-2">
                <svg className="w-4 h-4 text-green-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="font-jaldi text-sm text-gray-700">
                  Faster future checkouts
                </span>
              </li>
            </ul>

            <button
              disabled={isLoggingIn}
              className="w-full bg-ibd-navy text-white font-jaldi font-bold text-sm py-3 rounded-xl hover:bg-ibd-dark transition-colors disabled:opacity-50"
            >
              {isLoggingIn ? 'Redirecting...' : 'Login to Checkout'}
            </button>
          </motion.div>

          {/* Guest Path */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="bg-white rounded-2xl border-2 border-gray-200 shadow-lg p-6 cursor-pointer hover:border-gray-300 transition-colors"
            onClick={onGuestSelected}
          >
            <div className="text-center mb-4">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                    d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h2 className="font-jaldi font-bold text-xl text-ibd-dark mb-1">
                New Customer?
              </h2>
              <p className="font-jaldi text-xs text-gray-600">
                Checkout without an account
              </p>
            </div>

            <ul className="space-y-2 mb-6">
              <li className="flex items-start gap-2">
                <svg className="w-4 h-4 text-green-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="font-jaldi text-sm text-gray-700">
                  Quick checkout
                </span>
              </li>
              <li className="flex items-start gap-2">
                <svg className="w-4 h-4 text-green-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="font-jaldi text-sm text-gray-700">
                  No signup required
                </span>
              </li>
              <li className="flex items-start gap-2">
                <svg className="w-4 h-4 text-green-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="font-jaldi text-sm text-gray-700">
                  Create account later
                </span>
              </li>
            </ul>

            <button className="w-full bg-gray-100 text-ibd-dark font-jaldi font-bold text-sm py-3 rounded-xl hover:bg-gray-200 transition-colors">
              Continue as Guest
            </button>
          </motion.div>
        </div>

        {/* Security Badge */}
        <div className="mt-8 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-200 rounded-lg">
            <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <span className="font-jaldi text-xs text-green-800">
              Secure checkout • SSL encrypted
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
```

**Integration in CheckoutClient:**

```tsx
// app/checkout/CheckoutClient.tsx
import { features } from '@/lib/features';
import { CheckoutGate } from './components/CheckoutGate';

export default function CheckoutClient() {
  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;
  const [showGate, setShowGate] = useState(true);
  
  // Show gate only for non-authenticated users when feature is enabled
  const shouldShowGate = features.checkoutGate && !isAuthenticated && showGate;

  if (shouldShowGate) {
    return (
      <CheckoutGate 
        onGuestSelected={() => setShowGate(false)}
      />
    );
  }

  // Rest of checkout flow...
  return (
    <div className="min-h-screen bg-ibd-cream">
      {/* Existing checkout UI */}
    </div>
  );
}
```

### Analytics Tracking

**Location:** `/lib/analytics.ts`

```typescript
export function trackCheckoutPathSelected(path: 'login' | 'guest') {
  // Google Analytics
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', 'checkout_path_selected', {
      event_category: 'Checkout',
      event_label: path,
      value: path === 'login' ? 1 : 0,
    });
  }

  // Custom analytics
  console.log('[Analytics] Checkout path selected:', path);
}
```

**Usage:**
```tsx
// CheckoutGate.tsx
import { trackCheckoutPathSelected } from '@/lib/analytics';

const handleLogin = async () => {
  trackCheckoutPathSelected('login');
  setIsLoggingIn(true);
  await signIn('credentials', { callbackUrl: '/checkout' });
};

const onGuestSelected = () => {
  trackCheckoutPathSelected('guest');
  setShowGate(false);
};
```

## Configuration Guide

### Enabling the Feature

**Step 1: Update .env.local**
```bash
NEXT_PUBLIC_ENABLE_CHECKOUT_GATE=true
```

**Step 2: Restart Development Server**
```bash
npm run dev
```

**Step 3: Test**
- Navigate to `/checkout` while logged out
- Verify gate appears
- Test both paths (login and guest)

### Disabling the Feature

**Step 1: Update .env.local**
```bash
NEXT_PUBLIC_ENABLE_CHECKOUT_GATE=false
```

**Step 2: Restart Development Server**
- Gate will not appear
- Users go directly to checkout form

### Production Deployment

**Option 1: Environment Variable (Recommended)**
```bash
# Vercel Dashboard → Project → Settings → Environment Variables
NEXT_PUBLIC_ENABLE_CHECKOUT_GATE=true
```

**Option 2: Build-Time Configuration**
```bash
# .env.production
NEXT_PUBLIC_ENABLE_CHECKOUT_GATE=true
```

**Option 3: Feature Flag Service**
```typescript
// For advanced usage with services like LaunchDarkly, Split.io
import { useLDClient } from 'launchdarkly-react-client-sdk';

const ldClient = useLDClient();
const checkoutGateEnabled = ldClient?.variation('checkout-gate', false);
```

## Testing Requirements

### Manual Testing

**Scenario 1: Gate Enabled, Guest Path**
1. Enable feature flag
2. Add items to cart (logged out)
3. Navigate to `/checkout`
4. Verify gate appears
5. Click "Continue as Guest"
6. Verify checkout form appears
7. Complete guest checkout

**Scenario 2: Gate Enabled, Login Path**
1. Enable feature flag
2. Add items to cart (logged out)
3. Navigate to `/checkout`
4. Verify gate appears
5. Click "Login to Checkout"
6. Login with valid credentials
7. Verify redirected to checkout (no gate)
8. Complete authenticated checkout

**Scenario 3: Gate Disabled**
1. Disable feature flag
2. Add items to cart (logged out)
3. Navigate to `/checkout`
4. Verify no gate (direct to form)
5. Complete checkout normally

**Scenario 4: Already Authenticated**
1. Login first
2. Add items to cart
3. Navigate to `/checkout`
4. Verify no gate (even if enabled)
5. Goes directly to checkout form

### Automated Tests

**Unit Tests:**
```typescript
// __tests__/CheckoutGate.test.tsx
describe('CheckoutGate', () => {
  it('renders login and guest options', () => {
    render(<CheckoutGate onGuestSelected={jest.fn()} />);
    expect(screen.getByText(/Have an Account/i)).toBeInTheDocument();
    expect(screen.getByText(/New Customer/i)).toBeInTheDocument();
  });

  it('calls onGuestSelected when guest button clicked', () => {
    const mockFn = jest.fn();
    render(<CheckoutGate onGuestSelected={mockFn} />);
    fireEvent.click(screen.getByText(/Continue as Guest/i));
    expect(mockFn).toHaveBeenCalledTimes(1);
  });

  it('tracks analytics when path selected', () => {
    const mockTrack = jest.fn();
    (window as any).gtag = mockTrack;
    render(<CheckoutGate onGuestSelected={jest.fn()} />);
    fireEvent.click(screen.getByText(/Continue as Guest/i));
    expect(mockTrack).toHaveBeenCalledWith('event', 'checkout_path_selected', {
      event_category: 'Checkout',
      event_label: 'guest',
      value: 0
    });
  });
});
```

**Integration Tests:**
```typescript
// __tests__/checkout-flow.test.tsx
describe('Checkout with Gate', () => {
  it('shows gate for unauthenticated users when enabled', () => {
    process.env.NEXT_PUBLIC_ENABLE_CHECKOUT_GATE = 'true';
    render(<CheckoutClient />);
    expect(screen.getByText(/Checkout/i)).toBeInTheDocument();
    expect(screen.getByText(/Have an Account/i)).toBeInTheDocument();
  });

  it('skips gate when feature disabled', () => {
    process.env.NEXT_PUBLIC_ENABLE_CHECKOUT_GATE = 'false';
    render(<CheckoutClient />);
    expect(screen.queryByText(/Have an Account/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Shipping Address/i)).toBeInTheDocument();
  });

  it('skips gate for authenticated users', () => {
    process.env.NEXT_PUBLIC_ENABLE_CHECKOUT_GATE = 'true';
    mockSession({ user: { id: '123', email: 'test@example.com' } });
    render(<CheckoutClient />);
    expect(screen.queryByText(/Have an Account/i)).not.toBeInTheDocument();
  });
});
```

## Mobile Responsiveness

**Breakpoints:**
- Mobile (<768px): Stacked cards, full width
- Tablet (768px-1024px): Side-by-side cards, slightly reduced padding
- Desktop (>1024px): Side-by-side cards, full design

**Mobile Optimizations:**
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
  {/* Cards automatically stack on mobile */}
</div>
```

## Accessibility

- **Keyboard Navigation:** Both cards are keyboard accessible with Enter key
- **Screen Readers:** Proper ARIA labels and semantic HTML
- **Focus States:** Clear focus indicators on interactive elements
- **Color Contrast:** Meets WCAG AA standards (4.5:1 ratio)

```tsx
<motion.div
  role="button"
  tabIndex={0}
  aria-label="Login to checkout with saved information"
  onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
  // ...rest of props
>
```

## Performance Considerations

- Gate component is client-side only (use client directive)
- No additional network requests
- Minimal bundle size impact (~2KB gzipped)
- Animation uses GPU-accelerated transforms
- No layout shift (full-page component)

## Success Metrics

Track these metrics with/without the gate:

**Conversion Metrics:**
- Checkout completion rate
- Cart abandonment rate
- Time to complete checkout
- Login rate at checkout

**Engagement Metrics:**
- Path selection ratio (login vs. guest)
- Account creation rate from guest checkout
- Returning customer identification rate

**Target Improvements:**
- 5-10% increase in login rate at checkout
- 3-5% decrease in checkout time for returning customers
- 15-20% increase in account creation during checkout

## Rollout Strategy

### Phase 1: Internal Testing (1 week)
- Enable for internal team only
- Collect feedback on UX
- Fix any bugs or issues

### Phase 2: A/B Test (2 weeks)
- 50% of users see gate
- 50% see legacy flow
- Compare metrics

### Phase 3: Gradual Rollout (1 week)
- Enable for 100% of users
- Monitor conversion rates
- Be ready to rollback if issues

### Phase 4: Optimization (Ongoing)
- Analyze path selection data
- Iterate on copy and design
- Test variations

## Rollback Plan

**Immediate Rollback:**
```bash
# Set environment variable
NEXT_PUBLIC_ENABLE_CHECKOUT_GATE=false

# Redeploy (no code changes needed)
vercel --prod
```

**Reasons to Rollback:**
- Significant decrease in conversion rate (>5%)
- Increase in cart abandonment (>10%)
- Critical bugs blocking checkout
- Negative user feedback (>20% complaints)

## Future Enhancements

1. **Social Login:** Add Google/Facebook login buttons to gate
2. **Remember Choice:** Cookie to remember user's preference
3. **Personalized Copy:** Show benefits based on user's cart value
4. **Progressive Disclosure:** Start with simple question, expand details on hover
5. **Animation Variants:** Test different entry animations
6. **Smart Routing:** Auto-detect returning users by email and suggest login

## Documentation

### Developer Documentation

**How to Add New Benefits:**
```tsx
// CheckoutGate.tsx
const loginBenefits = [
  { icon: CheckIcon, text: 'Use saved addresses' },
  { icon: CheckIcon, text: 'Track order history' },
  { icon: CheckIcon, text: 'Faster future checkouts' },
  // Add new benefit here
];
```

**How to Customize Styling:**
```tsx
// Modify colors in CheckoutGate.tsx
const cardStyles = {
  login: 'border-ibd-navy', // Change primary card border
  guest: 'border-gray-200', // Change secondary card border
};
```

### User Documentation

**Help Article: "Should I create an account or checkout as guest?"**
- Explain benefits of each option
- Note that guest users can create account later
- Mention data privacy and security

## Dependencies

**Frontend:**
- framer-motion (already installed)
- next-auth (already installed)

**Backend:**
- No backend changes required

## Notes

- Feature flag system is extensible for future features
- No database changes required
- Fully backward compatible
- Can be combined with other checkout improvements
- Mobile-first design approach
- Analytics integration ready
- Accessible by default
