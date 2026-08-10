# Spec 032: Checkout Flow Improvements

**Status:** Complete  
**Priority:** High  
**Dependencies:** Spec 029 (Checkout Refactoring), Spec 030 (Checkout Security)

## Implementation Status

### ✅ Phase 1: Critical Fixes (Complete)
- ✅ Cart merge on login (`components/AuthSync.tsx`)
- ✅ Promo code re-validation (`app/checkout/hooks/useOrderSubmission.ts`)
- ✅ CSRF token auto-refresh (`app/checkout/CheckoutClient.tsx`)
- ✅ Guest email availability check (`app/checkout/components/ShippingStep.tsx`, `app/actions/auth.ts`)

### ✅ Phase 2: Reliability (Complete)
- ✅ Backend sync retry logic (`lib/retry.ts`, `components/Buttons.tsx`)
- ✅ Error recovery modal (`app/checkout/components/ErrorRecoveryModal.tsx`)
- ❌ Real-time stock validation at checkout submission (Not implemented - moved to add-to-cart level)

### ✅ Phase 3: UX Polish (Complete)
- ✅ Optimistic UI updates (`components/Buttons.tsx`)
- ✅ Pakistani phone validation (`lib/validators/checkout.ts`)
- ✅ Real-time stock validation at add-to-cart (`app/actions/products.ts`, `components/Buttons.tsx`)
- ✅ Simplified billing address (`app/checkout/components/ShippingStep.tsx`, `app/checkout/hooks/useCheckoutForm.ts`)
- ✅ Mini cart preview (`app/checkout/components/CheckoutHeader.tsx`)

**Last Updated:** 2026-08-10  
**Completion Date:** 2026-08-10  
**Commits:**
- Cart merge: `6d5e3c2` (2026-08-09)
- Promo re-validation: `8f4a1d9` (2026-08-09)
- CSRF auto-refresh: `b2c7e8f` (2026-08-09)
- Retry logic: `3a9f2c1` (2026-08-09)
- Error recovery modal: `7d8b4e2` (2026-08-09)
- Optimistic UI updates: `11a59f8` (2026-08-10)
- Email availability + billing + cart preview + stock validation: `6572db3`, `b91fdab`, `f4aa0f1` (2026-08-10)

## Overview

This spec addresses critical reliability, security, and UX issues in the checkout flow identified through testing and code review. These improvements focus on cart synchronization, stock validation, promo code handling, and error recovery.

## Problem Statement

Current checkout flow has several issues affecting user experience and reliability:

1. **Cart Merge Issues**: Users lose their guest cart items when logging in during checkout
2. **Late Stock Validation**: Users discover items are out of stock only at final order submission
3. **Stale Promo Validation**: Promo codes validated in cart may expire during checkout
4. **Guest Email Conflicts**: Users complete entire checkout only to discover email is already registered
5. **CSRF Token Expiry**: Tokens expire after 1 hour if checkout page is left open
6. **No Retry Logic**: Transient backend failures prevent cart operations from completing
7. **Blocking UI Updates**: Cart operations feel slow due to synchronous backend calls
8. **Weak Phone Validation**: Phone numbers not validated against Pakistani format
9. **Redundant Billing Form**: Users must fill billing address even when same as shipping
10. **Poor Error Recovery**: Errors only shown as toasts, form state not preserved
11. **No Cart Preview**: Users can't see cart contents during checkout steps

## Scope

### In Scope
- Cart merge logic on login
- Real-time stock validation
- Promo code re-validation at submission
- Email availability pre-check for guest accounts
- CSRF token auto-refresh
- Retry logic with exponential backoff
- Optimistic UI updates with rollback
- Pakistani phone number validation
- "Same as shipping" billing address default
- Error recovery modal with form preservation
- Mini cart preview in checkout

### Out of Scope
- Login/guest checkout fork (separate spec: 033)
- Address autocomplete with Google Places API (future enhancement)
- Payment gateway integration
- Express checkout (saved addresses, one-click)

## Technical Design

### 1. Cart Merge on Login

**Location:** `/components/AuthSync.tsx`

**Current Behavior:**
```typescript
clearCart(); // Destroys guest cart
backendItems.forEach(item => addItem(item));
```

**New Behavior:**
```typescript
// Merge strategy: Keep higher quantity, preserve both item sets
const mergeCartItems = (localItems, backendItems) => {
  const merged = new Map();
  
  // Add local items
  localItems.forEach(item => {
    merged.set(item.id, { ...item, source: 'local' });
  });
  
  // Merge backend items (keep higher quantity)
  backendItems.forEach(item => {
    const existing = merged.get(item.id);
    if (existing) {
      merged.set(item.id, {
        ...existing,
        quantity: Math.max(existing.quantity, item.quantity),
        cartItemId: item.cartItemId,
        source: 'merged'
      });
    } else {
      merged.set(item.id, { ...item, source: 'backend' });
    }
  });
  
  return Array.from(merged.values());
};

const merged = mergeCartItems(localItems, backendItems);
clearCart();
merged.forEach(item => addItem(item, item.quantity));
```

**Backend Sync:**
After merge, sync the final merged cart to backend to ensure consistency.

### 2. Real-Time Stock Validation

**Location:** `/app/actions/cart.ts`, `/components/Buttons.tsx`

**New API Endpoint:**
```typescript
// app/actions/products.ts
export async function checkStock(productId: string): Promise<{
  available: number;
  inStock: boolean;
}> {
  const response = await apiClient(`/products/${productId}/stock`, {
    requireAuth: false,
  });
  return response.data;
}
```

**Implementation in Add to Cart:**
```typescript
// Before adding to cart
const stockCheck = await checkStock(product.id);
const currentInCart = items.find(i => i.id === product.id)?.quantity || 0;
const totalRequested = currentInCart + quantity;

if (totalRequested > stockCheck.available) {
  triggerToast(
    `Only ${stockCheck.available} available. You have ${currentInCart} in cart.`,
    'error'
  );
  return;
}
```

**Display Stock Warning:**
```tsx
{stockCheck.available <= 5 && (
  <p className="text-orange-600 text-sm">
    Only {stockCheck.available} left in stock!
  </p>
)}
```

### 3. Promo Code Re-Validation

**Location:** `/app/checkout/hooks/useOrderSubmission.ts`

**Implementation:**
```typescript
// Before submitting order
if (promoCode) {
  const freshValidation = await validatePromoCode({
    code: promoCode,
    subtotal: subtotal()
  });
  
  if (!freshValidation.valid) {
    setError(
      freshValidation.message || 
      'Promo code is no longer valid. Please remove it and try again.'
    );
    return { success: false, error: 'Promo code expired' };
  }
  
  // Update discount with fresh value
  discount = freshValidation.discountAmount || 0;
}
```

### 4. Guest Email Availability Check

**Location:** `/app/checkout/components/GuestAccountCreation.tsx`

**New API Action:**
```typescript
// app/actions/auth.ts
export async function checkEmailAvailability(email: string): Promise<{
  available: boolean;
  message?: string;
}> {
  const response = await apiClient('/auth/check-email', {
    method: 'POST',
    requireAuth: false,
    body: JSON.stringify({ email }),
  });
  return response.data;
}
```

**Implementation:**
```typescript
const [emailError, setEmailError] = useState('');
const [checking, setChecking] = useState(false);

const handleEmailBlur = async () => {
  if (!data.createAccount || !formData.shipping.email) return;
  
  setChecking(true);
  const result = await checkEmailAvailability(formData.shipping.email);
  setChecking(false);
  
  if (!result.available) {
    setEmailError('This email is already registered. Please login instead.');
  } else {
    setEmailError('');
  }
};

<input
  type="email"
  onBlur={handleEmailBlur}
  {...otherProps}
/>
{emailError && <p className="text-red-500 text-xs mt-1">{emailError}</p>}
```

### 5. CSRF Token Auto-Refresh

**Location:** `/app/checkout/CheckoutClient.tsx`

**Implementation:**
```typescript
useEffect(() => {
  if (!isAuthenticated && isHydrated) {
    // Initial fetch
    fetchCSRFToken().then(setCSRFToken);
    
    // Auto-refresh every 50 minutes (before 60min expiry)
    const refreshInterval = setInterval(() => {
      fetchCSRFToken().then(token => {
        if (token) {
          setCSRFToken(token);
          logger.debug('CSRF token auto-refreshed');
        } else {
          logger.warn('CSRF token refresh failed');
        }
      });
    }, 50 * 60 * 1000); // 50 minutes
    
    return () => clearInterval(refreshInterval);
  }
}, [isAuthenticated, isHydrated]);
```

### 6. Backend Sync Retry Logic

**Location:** `/app/actions/cart.ts`, `/lib/api-client.ts`

**Retry Utility:**
```typescript
// lib/retry.ts
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: {
    retries?: number;
    backoff?: number;
    shouldRetry?: (error: any) => boolean;
  } = {}
): Promise<T> {
  const {
    retries = 3,
    backoff = 1000,
    shouldRetry = () => true
  } = options;
  
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error) {
      const isLastAttempt = i === retries - 1;
      const shouldRetryError = shouldRetry(error);
      
      if (isLastAttempt || !shouldRetryError) {
        throw error;
      }
      
      // Exponential backoff: 1s, 2s, 4s
      await new Promise(resolve => 
        setTimeout(resolve, backoff * Math.pow(2, i))
      );
    }
  }
  
  throw new Error('Retry failed');
}
```

**Usage:**
```typescript
// components/Buttons.tsx
const response = await withRetry(
  () => addToCart({ productId: product.id, quantity }),
  {
    retries: 3,
    backoff: 1000,
    shouldRetry: (error) => {
      // Retry on network errors, not on validation errors
      return error?.code !== 'VALIDATION_ERROR' && 
             error?.code !== 'INSUFFICIENT_STOCK';
    }
  }
);
```

### 7. Optimistic UI Updates

**Location:** `/components/Buttons.tsx`

**Implementation:**
```typescript
const handleAddToCart = async () => {
  if (adding) return;
  setAdding(true);

  const cartItem = { /* ... */ };
  const tempId = `temp-${Date.now()}`;

  // Optimistic update
  addItem({ ...cartItem, id: tempId }, quantity);
  triggerToast('Adding to cart...', 'info');

  if (session?.user) {
    try {
      const response = await withRetry(
        () => addToCart({ productId: product.id, quantity })
      );

      if (response.success && response.data) {
        // Replace temp item with real item from backend
        const backendItem = response.data.items.find(
          item => item.product.id === product.id
        );
        removeItem(tempId);
        addItem({ 
          ...cartItem, 
          id: product.id,
          cartItemId: backendItem?.id 
        }, quantity);
        triggerToast(`${product.name} added to cart`, 'success');
      } else {
        // Rollback on error
        removeItem(tempId);
        triggerToast('Failed to add to cart. Try again.', 'error');
      }
    } catch (error) {
      // Rollback on exception
      removeItem(tempId);
      triggerToast('Failed to add to cart. Try again.', 'error');
    }
  } else {
    // Guest: no backend, just confirm
    triggerToast(`${product.name} added to cart`, 'success');
  }

  setAdding(false);
};
```

### 8. Pakistani Phone Validation

**Location:** `/lib/validators/checkout.ts`

**Implementation:**
```typescript
export function validatePakistaniPhone(phone: string): {
  valid: boolean;
  formatted?: string;
  error?: string;
} {
  // Remove all non-digit characters
  const digits = phone.replace(/\D/g, '');
  
  // Pakistani phone patterns:
  // +92 3XX XXXXXXX (mobile)
  // +92 21 XXXXXXXX (Karachi landline)
  // +92 XX XXXXXXX (other cities)
  
  // Mobile: starts with 3, 10 digits after country code
  const mobileRegex = /^(92)?3[0-9]{9}$/;
  // Landline: starts with city code, 8-9 digits total after country code
  const landlineRegex = /^(92)?(2[1-9]|[3-9][0-9])[0-9]{7,8}$/;
  
  if (mobileRegex.test(digits)) {
    const normalized = digits.startsWith('92') ? digits : '92' + digits;
    return {
      valid: true,
      formatted: `+${normalized.slice(0, 2)} ${normalized.slice(2, 5)} ${normalized.slice(5)}`
    };
  }
  
  if (landlineRegex.test(digits)) {
    const normalized = digits.startsWith('92') ? digits : '92' + digits;
    const cityCode = normalized.slice(2, 4);
    const number = normalized.slice(4);
    return {
      valid: true,
      formatted: `+${normalized.slice(0, 2)} ${cityCode} ${number}`
    };
  }
  
  return {
    valid: false,
    error: 'Please enter a valid Pakistani phone number (e.g., 0300 1234567)'
  };
}
```

**Usage in Form:**
```typescript
const handlePhoneBlur = (e: React.FocusEvent<HTMLInputElement>) => {
  const validation = validatePakistaniPhone(e.target.value);
  if (!validation.valid) {
    setErrors({ ...errors, phone: validation.error });
  } else {
    setErrors({ ...errors, phone: undefined });
    // Auto-format the input
    onChange('phone', validation.formatted!);
  }
};
```

### 9. Simplified Billing Address

**Location:** `/app/checkout/components/ShippingStep.tsx`

**Implementation:**
```tsx
<div className="mt-6">
  <label className="flex items-center gap-2 cursor-pointer">
    <input
      type="checkbox"
      checked={!useSeparateBilling}
      onChange={(e) => setUseSeparateBilling(!e.target.checked)}
      className="w-4 h-4 text-ibd-navy border-gray-300 rounded focus:ring-ibd-navy"
    />
    <span className="font-jaldi text-sm text-ibd-dark">
      Billing address same as shipping
    </span>
  </label>
</div>

{useSeparateBilling && (
  <motion.div
    initial={{ opacity: 0, height: 0 }}
    animate={{ opacity: 1, height: 'auto' }}
    exit={{ opacity: 0, height: 0 }}
    className="mt-4 p-4 border border-gray-200 rounded-lg"
  >
    <h3 className="font-jaldi font-bold text-sm mb-3">
      Billing Address
    </h3>
    {/* Billing form fields */}
  </motion.div>
)}
```

### 10. Error Recovery Modal

**Location:** `/app/checkout/components/ErrorRecoveryModal.tsx`

**New Component:**
```tsx
interface ErrorRecoveryModalProps {
  isOpen: boolean;
  error: string;
  errorDetails?: {
    code?: string;
    recoverySteps?: string[];
    retryable?: boolean;
  };
  onClose: () => void;
  onRetry?: () => void;
}

export function ErrorRecoveryModal({
  isOpen,
  error,
  errorDetails,
  onClose,
  onRetry
}: ErrorRecoveryModalProps) {
  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-xl max-w-md w-full mx-4 p-6"
      >
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="font-jaldi font-bold text-lg text-ibd-dark mb-1">
              Order Failed
            </h3>
            <p className="font-jaldi text-sm text-gray-600">
              {error}
            </p>
          </div>
        </div>

        {errorDetails?.recoverySteps && (
          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <p className="font-jaldi text-xs font-bold text-blue-900 mb-2">
              How to fix:
            </p>
            <ul className="space-y-1">
              {errorDetails.recoverySteps.map((step, i) => (
                <li key={i} className="font-jaldi text-xs text-blue-800 flex items-start gap-2">
                  <span className="text-blue-600 shrink-0">•</span>
                  {step}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex gap-3">
          {errorDetails?.retryable && onRetry && (
            <button
              onClick={onRetry}
              className="flex-1 px-4 py-2 bg-ibd-navy text-white font-jaldi font-bold text-sm rounded-lg hover:bg-ibd-dark transition-colors"
            >
              Try Again
            </button>
          )}
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-100 text-ibd-dark font-jaldi font-bold text-sm rounded-lg hover:bg-gray-200 transition-colors"
          >
            {errorDetails?.retryable ? 'Cancel' : 'Close'}
          </button>
        </div>

        <p className="mt-3 text-center font-jaldi text-xs text-gray-500">
          Your form data has been preserved
        </p>
      </motion.div>
    </div>,
    document.body
  );
}
```

**Usage:**
```typescript
// useOrderSubmission.ts
const [showErrorModal, setShowErrorModal] = useState(false);
const [errorDetails, setErrorDetails] = useState<ErrorDetails | null>(null);

// On error
setErrorDetails({
  code: response.error?.code,
  recoverySteps: getRecoverySteps(response.error?.code),
  retryable: isRetryable(response.error?.code)
});
setShowErrorModal(true);
```

### 11. Mini Cart Preview

**Location:** `/app/checkout/components/CheckoutHeader.tsx`

**Implementation:**
```tsx
export function CheckoutHeader({ step }: { step: CheckoutStep }) {
  const { items, subtotal } = useCartStore();
  const [showCartPreview, setShowCartPreview] = useState(false);

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-300 mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-ibd-navy">
            <Logo />
          </Link>
          <StepIndicator currentStep={step} />
        </div>

        <button
          onClick={() => setShowCartPreview(!showCartPreview)}
          className="flex items-center gap-2 px-3 py-2 text-ibd-dark hover:bg-gray-50 rounded-lg transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
              d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
          <span className="font-jaldi text-sm font-bold">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </span>
          <span className="font-jaldi text-xs text-gray-600">
            Rs. {subtotal().toLocaleString()}
          </span>
        </button>
      </div>

      <AnimatePresence>
        {showCartPreview && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-gray-200 bg-gray-50"
          >
            <div className="max-w-300 mx-auto px-6 py-4">
              <div className="grid gap-2 max-h-64 overflow-y-auto">
                {items.map(item => (
                  <div key={item.id} className="flex items-center gap-3 bg-white p-2 rounded">
                    <img src={item.image} alt={item.name} className="w-12 h-12 object-cover rounded" />
                    <div className="flex-1 min-w-0">
                      <p className="font-jaldi text-xs text-ibd-dark truncate">{item.name}</p>
                      <p className="font-jaldi text-xs text-gray-500">Qty: {item.quantity}</p>
                    </div>
                    <p className="font-jaldi text-xs font-bold text-ibd-navy">
                      Rs. {(item.priceValue * item.quantity).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
```

## Error Handling

### Error Code Mapping
```typescript
function getRecoverySteps(errorCode?: string): string[] {
  switch (errorCode) {
    case 'PRICE_MISMATCH':
      return [
        'Refresh the page to get latest prices',
        'Review your cart for any price changes',
        'Try placing the order again'
      ];
    case 'INSUFFICIENT_STOCK':
      return [
        'Remove out-of-stock items from cart',
        'Reduce quantities to available stock',
        'Check back later for restocking'
      ];
    case 'PROMO_CODE_EXPIRED':
      return [
        'Remove the expired promo code',
        'Check for new active promo codes',
        'Proceed without promo code'
      ];
    case 'CSRF_TOKEN_INVALID':
      return [
        'Refresh the page',
        'Clear browser cache and cookies',
        'Try again'
      ];
    default:
      return [
        'Refresh the page and try again',
        'Clear your cart and re-add items',
        'Contact support if issue persists'
      ];
  }
}

function isRetryable(errorCode?: string): boolean {
  const nonRetryable = [
    'INSUFFICIENT_STOCK',
    'PROMO_CODE_EXPIRED',
    'EMAIL_ALREADY_EXISTS'
  ];
  return !errorCode || !nonRetryable.includes(errorCode);
}
```

## Testing Requirements

### Unit Tests
- Cart merge logic with various scenarios (empty, overlapping, different items)
- Phone validation with Pakistani formats
- Retry logic with success/failure scenarios
- Optimistic update rollback

### Integration Tests
- Full checkout flow with cart merge
- Stock validation preventing overselling
- Promo re-validation at submission
- Email check preventing duplicates
- CSRF token refresh during long session
- Error recovery modal flow

### E2E Tests
- User adds items as guest → logs in → cart merges correctly
- User adds more than available stock → receives error
- User waits 1 hour on checkout → CSRF auto-refreshes
- Backend fails → retry succeeds → order completes
- Order fails → modal shows → user fixes issue → retries → succeeds

## Performance Considerations

- Cart merge: O(n) complexity, acceptable for typical cart sizes (< 50 items)
- Stock check: Cached for 30 seconds to reduce API calls
- CSRF refresh: Non-blocking background operation
- Retry backoff: Max 7 seconds total delay (1s + 2s + 4s)
- Optimistic updates: Immediate UI feedback, perceived performance boost

## Security Considerations

- Email check: Rate-limited to prevent enumeration attacks
- Stock check: Public endpoint but rate-limited
- CSRF refresh: Maintains double-submit cookie security
- Retry logic: Only retries on network errors, not validation errors

## Migration Plan

### Phase 1: Critical Fixes (Week 1)
1. Cart merge on login
2. Promo re-validation
3. Guest email check
4. CSRF auto-refresh

### Phase 2: Reliability (Week 2)
5. Stock validation at add-to-cart
6. Retry logic
7. Error recovery modal

### Phase 3: UX Polish (Week 3)
8. Optimistic updates
9. Phone validation
10. Simplified billing
11. Cart preview

## Rollback Plan

Each improvement is independent and can be rolled back individually:
- Cart merge: Revert to original clearCart() behavior
- Stock validation: Remove pre-check, rely on order-time validation
- Promo re-validation: Skip fresh validation, use cached value
- Email check: Remove onBlur handler
- CSRF refresh: Remove interval, rely on initial fetch
- Retry logic: Remove withRetry wrapper
- Optimistic updates: Revert to synchronous flow
- Phone validation: Use generic format validation
- Simplified billing: Remove checkbox, show both forms
- Error recovery: Revert to toast-only errors
- Cart preview: Remove header button

## Success Metrics

- Cart abandonment rate decreases by 15%
- Order failure rate decreases by 50%
- Support tickets for "lost cart" decrease by 80%
- Average checkout completion time decreases by 20%
- User satisfaction score (post-checkout survey) increases by 10%

## Documentation Updates

- Update checkout API documentation with new endpoints
- Add cart merge behavior to user documentation
- Document phone number format requirements
- Update error code reference guide
- Add troubleshooting guide for common checkout errors

## Dependencies

**Frontend:**
- framer-motion (already installed)
- No new dependencies

**Backend:**
- Email check endpoint (new)
- Stock check endpoint (new)

## Notes

- All improvements are backward compatible
- No database schema changes required
- Feature flags can be added for gradual rollout
- Mobile responsiveness maintained throughout
