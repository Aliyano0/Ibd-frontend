# Spec 029: Checkout Component Refactoring & UX Improvements

## Overview
Refactor the monolithic CheckoutClient component (825 lines) into maintainable, testable modules with improved loading states, form persistence, and error handling.

## Problems Identified

### 1. Monolithic Component (825 Lines)
**Location:** `CheckoutClient.tsx`

**Current State:**
- Single component handles all checkout logic
- 825 lines of mixed concerns
- State management, validation, API calls, and UI in one file
- Difficult to test individual pieces
- Hard to reuse logic

**Issues:**
- Poor maintainability
- Difficult to test
- Hard to understand flow
- No separation of concerns
- Cannot reuse validation logic

### 2. Console Logs in Production Code
**Location:** `CheckoutClient.tsx:203, 207, 268-269, 277`

**Current State:**
```typescript
console.log('[Checkout] Place order clicked');
console.log('[Checkout] Calling placeOrder API with data:', orderData);
console.log('[Checkout] API response:', response);
console.log('[Checkout] Order placed successfully:', response.data.id);
console.error('[Checkout] Order failed:', response.message);
```

**Issues:**
- Exposes internal logic to users
- Can leak sensitive data in production
- Performance overhead
- Unprofessional

### 3. No Loading States During Operations
**Location:** `CheckoutClient.tsx:188-193, 289-304`

**Current State:**
- No loading feedback during validation
- Promo code has fake `setTimeout` delay
- No visual feedback during async operations

**Issues:**
- Poor user experience
- Users don't know system is working
- May submit multiple times

### 4. Form State Not Persisted
**Location:** `CheckoutClient.tsx:100-110`

**Current State:**
- All form data lost on refresh
- No recovery from accidental navigation
- Must re-enter everything

**Issues:**
- Poor user experience
- High abandonment risk
- Lost work on errors

### 5. Password Validation Only Client-Side
**Location:** `CheckoutClient.tsx:216-222`

**Current State:**
```typescript
if (!isAuthenticated && createAccount) {
  if (!password || password.length < 8) {
    setPasswordError('Password must be at least 8 characters');
    setPlacing(false);
    return;
  }
}
```

**Issues:**
- Easy to bypass via API
- No strength requirements enforced
- Inconsistent with backend expectations

## Proposed Architecture

### Component Structure
```
app/checkout/
├── page.tsx                      # Server component wrapper
├── CheckoutClient.tsx            # Main orchestrator (200 lines)
├── components/
│   ├── CheckoutHeader.tsx        # Breadcrumb + step indicator
│   ├── ShippingStep.tsx          # Shipping address form
│   ├── PaymentStep.tsx           # Payment method selection
│   ├── ReviewStep.tsx            # Order review
│   ├── OrderSummary.tsx          # Price breakdown sidebar
│   ├── PromoCodeInput.tsx        # Promo code validation
│   ├── OrderSuccess.tsx          # Success screen
│   └── GuestAccountCreation.tsx  # Account creation option
├── hooks/
│   ├── useCheckoutForm.ts        # Form state management
│   ├── useCheckoutValidation.ts  # Validation logic
│   ├── useOrderSubmission.ts     # Order placement logic
│   ├── useFormPersistence.ts     # Auto-save to localStorage
│   ├── useShippingMethods.ts     # Fetch shipping options
│   └── usePromoCode.ts           # Promo code validation
├── utils/
│   ├── validation.ts             # Shared validation functions
│   ├── formatters.ts             # Price/phone formatters
│   └── logger.ts                 # Environment-aware logging
└── types.ts                      # Checkout-specific types
```

### Solution 1: Component Extraction

#### Main Orchestrator
```typescript
// CheckoutClient.tsx (simplified)
'use client';

import { useState } from 'react';
import { useCheckoutForm } from './hooks/useCheckoutForm';
import { useOrderSubmission } from './hooks/useOrderSubmission';
import CheckoutHeader from './components/CheckoutHeader';
import ShippingStep from './components/ShippingStep';
import PaymentStep from './components/PaymentStep';
import ReviewStep from './components/ReviewStep';
import OrderSummary from './components/OrderSummary';
import OrderSuccess from './components/OrderSuccess';

export default function CheckoutClient() {
  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;
  
  const [step, setStep] = useState<CheckoutStep>('shipping');
  
  const {
    formData,
    errors,
    updateField,
    validateStep,
    isHydrated,
  } = useCheckoutForm(isAuthenticated);
  
  const {
    submitOrder,
    isSubmitting,
    order,
    error: submitError,
  } = useOrderSubmission();
  
  // Redirect if cart empty
  useEffect(() => {
    if (isHydrated && cartItems.length === 0 && !order) {
      router.push('/cart');
    }
  }, [isHydrated, cartItems, order, router]);
  
  const handleNext = async (currentStep: CheckoutStep) => {
    const isValid = await validateStep(currentStep);
    if (isValid) {
      setStep(getNextStep(currentStep));
    }
  };
  
  const handleSubmit = async () => {
    await submitOrder(formData);
  };
  
  if (order) {
    return <OrderSuccess order={order} />;
  }
  
  return (
    <div className="min-h-screen bg-ibd-cream">
      <CheckoutHeader step={step} />
      
      <div className="max-w-300 mx-auto px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8">
          <div>
            {step === 'shipping' && (
              <ShippingStep
                data={formData.shipping}
                errors={errors.shipping}
                isAuthenticated={isAuthenticated}
                onChange={(field, value) => updateField('shipping', field, value)}
                onNext={() => handleNext('shipping')}
              />
            )}
            
            {step === 'payment' && (
              <PaymentStep
                data={formData.payment}
                onBack={() => setStep('shipping')}
                onNext={() => handleNext('payment')}
              />
            )}
            
            {step === 'review' && (
              <ReviewStep
                formData={formData}
                isAuthenticated={isAuthenticated}
                isSubmitting={isSubmitting}
                error={submitError}
                onBack={() => setStep('payment')}
                onEdit={(step) => setStep(step)}
                onSubmit={handleSubmit}
              />
            )}
          </div>
          
          <OrderSummary
            formData={formData}
            onPromoApplied={(promo) => updateField('promo', 'code', promo)}
          />
        </div>
      </div>
    </div>
  );
}
```

#### Custom Hooks

##### useCheckoutForm Hook
```typescript
// hooks/useCheckoutForm.ts
import { useState, useEffect } from 'react';
import { useFormPersistence } from './useFormPersistence';
import { validateShippingForm, validatePaymentForm } from '../utils/validation';
import type { CheckoutFormData, CheckoutErrors } from '../types';

export function useCheckoutForm(isAuthenticated: boolean) {
  const { profile } = useUserStore();
  
  const [formData, setFormData] = useState<CheckoutFormData>({
    shipping: {
      fullName: profile?.name ?? '',
      email: profile?.email ?? '',
      phone: profile?.phone ?? '',
      address: profile?.address ?? '',
      city: profile?.city ?? '',
      province: 'Sindh',
      postalCode: '',
      saveAddress: true,
    },
    payment: {
      method: 'cod',
    },
    shippingMethod: 'standard',
    promo: {
      code: null,
      applied: false,
    },
    guest: {
      createAccount: false,
      password: '',
      honeypot: '',
    },
  });
  
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [isHydrated, setIsHydrated] = useState(false);
  
  // Load from localStorage on mount
  const { savedData, save, clear } = useFormPersistence('checkout-form');
  
  useEffect(() => {
    if (savedData) {
      setFormData({ ...formData, ...savedData });
    }
    setIsHydrated(true);
  }, []);
  
  // Auto-save to localStorage (debounced)
  useEffect(() => {
    if (isHydrated) {
      const timer = setTimeout(() => {
        save(formData);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [formData, isHydrated]);
  
  const updateField = (
    section: keyof CheckoutFormData,
    field: string,
    value: any
  ) => {
    setFormData((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
    
    // Clear error for this field
    setErrors((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: undefined,
      },
    }));
  };
  
  const validateStep = async (step: CheckoutStep): Promise<boolean> => {
    let stepErrors = {};
    
    switch (step) {
      case 'shipping':
        stepErrors = validateShippingForm(formData.shipping);
        break;
      case 'payment':
        stepErrors = validatePaymentForm(formData.payment);
        break;
      case 'review':
        // Final validation before submission
        const shippingErrors = validateShippingForm(formData.shipping);
        const paymentErrors = validatePaymentForm(formData.payment);
        
        if (Object.keys(shippingErrors).length > 0) {
          stepErrors = { shipping: shippingErrors };
        }
        if (Object.keys(paymentErrors).length > 0) {
          stepErrors = { ...stepErrors, payment: paymentErrors };
        }
        break;
    }
    
    setErrors((prev) => ({ ...prev, ...stepErrors }));
    return Object.keys(stepErrors).length === 0;
  };
  
  const clearForm = () => {
    clear();
    setFormData(getInitialFormData());
    setErrors({});
  };
  
  return {
    formData,
    errors,
    updateField,
    validateStep,
    clearForm,
    isHydrated,
  };
}
```

##### useFormPersistence Hook
```typescript
// hooks/useFormPersistence.ts
import { useState, useCallback } from 'react';

export function useFormPersistence<T>(key: string) {
  const [savedData, setSavedData] = useState<T | null>(() => {
    if (typeof window === 'undefined') return null;
    
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch (error) {
      console.error('Failed to load saved form data:', error);
      return null;
    }
  });
  
  const save = useCallback((data: T) => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      setSavedData(data);
    } catch (error) {
      console.error('Failed to save form data:', error);
    }
  }, [key]);
  
  const clear = useCallback(() => {
    try {
      localStorage.removeItem(key);
      setSavedData(null);
    } catch (error) {
      console.error('Failed to clear form data:', error);
    }
  }, [key]);
  
  return { savedData, save, clear };
}
```

##### useOrderSubmission Hook
```typescript
// hooks/useOrderSubmission.ts
import { useState } from 'react';
import { placeOrder } from '@/app/actions/orders';
import { useCartStore } from '@/store/useCartStore';
import { logger } from '../utils/logger';
import type { CheckoutFormData, Order } from '../types';

export function useOrderSubmission() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { items, clearCart } = useCartStore();
  
  const submitOrder = async (formData: CheckoutFormData) => {
    logger.info('Submitting order', { itemCount: items.length });
    
    setIsSubmitting(true);
    setError(null);
    
    // Honeypot check
    if (formData.guest.honeypot) {
      logger.warn('Honeypot triggered');
      setError('Unable to process order. Please try again.');
      setIsSubmitting(false);
      return;
    }
    
    try {
      const orderData = transformFormDataToOrderData(formData, items);
      
      const response = await placeOrder(orderData);
      
      if (response.success && response.data) {
        logger.info('Order placed successfully', {
          orderNumber: response.data.orderNumber,
        });
        
        setOrder(response.data);
        clearCart();
        
        // Clear form persistence
        localStorage.removeItem('checkout-form');
      } else {
        logger.error('Order placement failed', {
          message: response.message,
        });
        
        setError(response.message || 'Failed to place order. Please try again.');
      }
    } catch (err: any) {
      logger.error('Order submission error', { error: err.message });
      setError(err.message || 'An error occurred while placing your order.');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return {
    submitOrder,
    isSubmitting,
    order,
    error,
  };
}
```

### Solution 2: Environment-Aware Logging

```typescript
// utils/logger.ts
type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogMetadata {
  [key: string]: any;
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development';
  
  private log(level: LogLevel, message: string, metadata?: LogMetadata) {
    if (!this.isDevelopment && level === 'debug') {
      return; // Skip debug logs in production
    }
    
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;
    
    if (this.isDevelopment) {
      // Rich logging in development
      console[level === 'info' ? 'log' : level](
        `${prefix} ${message}`,
        metadata || ''
      );
    } else if (level === 'error' || level === 'warn') {
      // Only errors and warnings in production
      // In real production, send to logging service
      console[level](prefix, message, this.sanitizeMetadata(metadata));
    }
  }
  
  private sanitizeMetadata(metadata?: LogMetadata): LogMetadata | undefined {
    if (!metadata) return undefined;
    
    // Remove sensitive fields
    const sanitized = { ...metadata };
    const sensitiveKeys = ['password', 'token', 'apiKey', 'creditCard'];
    
    for (const key of sensitiveKeys) {
      if (key in sanitized) {
        sanitized[key] = '[REDACTED]';
      }
    }
    
    return sanitized;
  }
  
  info(message: string, metadata?: LogMetadata) {
    this.log('info', message, metadata);
  }
  
  warn(message: string, metadata?: LogMetadata) {
    this.log('warn', message, metadata);
  }
  
  error(message: string, metadata?: LogMetadata) {
    this.log('error', message, metadata);
  }
  
  debug(message: string, metadata?: LogMetadata) {
    this.log('debug', message, metadata);
  }
}

export const logger = new Logger();
```

### Solution 3: Loading States

```typescript
// components/ShippingStep.tsx
export function ShippingStep({ data, errors, onChange, onNext }: Props) {
  const [isValidating, setIsValidating] = useState(false);
  
  const handleNext = async () => {
    setIsValidating(true);
    try {
      await onNext();
    } finally {
      setIsValidating(false);
    }
  };
  
  return (
    <motion.div variants={fadeUp} initial="hidden" animate="visible">
      {/* Form fields */}
      
      <div className="flex justify-end">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleNext}
          disabled={isValidating}
          className="btn-primary flex items-center gap-2 disabled:opacity-70"
        >
          {isValidating ? (
            <>
              <SpinnerIcon className="w-4 h-4 animate-spin" />
              Validating...
            </>
          ) : (
            <>
              Continue to Payment
              <ArrowRightIcon className="w-4 h-4" />
            </>
          )}
        </motion.button>
      </div>
    </motion.div>
  );
}
```

```typescript
// hooks/usePromoCode.ts
import { useState } from 'react';
import { validatePromoCode } from '@/app/actions/promos';
import { logger } from '../utils/logger';

export function usePromoCode() {
  const [code, setCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState('');
  
  const apply = async (subtotal: number) => {
    if (!code.trim()) return;
    
    setIsValidating(true);
    setError('');
    
    try {
      const response = await validatePromoCode(code.trim().toUpperCase(), subtotal);
      
      if (response.success && response.data?.valid) {
        setAppliedPromo(response.data);
        setCode('');
        logger.info('Promo code applied', { code: response.data.code });
      } else {
        setError(response.data?.message || 'Invalid promo code');
        logger.warn('Promo code validation failed', { code });
      }
    } catch (err: any) {
      setError('Failed to validate promo code. Please try again.');
      logger.error('Promo validation error', { error: err.message });
    } finally {
      setIsValidating(false);
    }
  };
  
  const remove = () => {
    setAppliedPromo(null);
    setError('');
    logger.info('Promo code removed');
  };
  
  return {
    code,
    setCode,
    appliedPromo,
    isValidating,
    error,
    apply,
    remove,
  };
}
```

### Solution 4: Enhanced Password Validation

```typescript
// utils/validation.ts
export interface PasswordValidation {
  isValid: boolean;
  errors: string[];
  strength: 'weak' | 'fair' | 'good' | 'strong';
}

export function validatePassword(password: string): PasswordValidation {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Must contain at least one uppercase letter');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('Must contain at least one lowercase letter');
  }
  
  if (!/[0-9]/.test(password)) {
    errors.push('Must contain at least one number');
  }
  
  // Calculate strength
  let strength: PasswordValidation['strength'] = 'weak';
  
  if (errors.length === 0) {
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    const isLongEnough = password.length >= 12;
    
    if (isLongEnough && hasSpecialChar) {
      strength = 'strong';
    } else if (isLongEnough || hasSpecialChar) {
      strength = 'good';
    } else {
      strength = 'fair';
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    strength,
  };
}
```

```typescript
// components/GuestAccountCreation.tsx
export function GuestAccountCreation({ value, onChange }: Props) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const validation = validatePassword(password);
  
  return (
    <div className={sectionCls}>
      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={value.createAccount}
          onChange={(e) => onChange({ ...value, createAccount: e.target.checked })}
        />
        <div>
          <span className="font-jaldi font-bold text-sm text-ibd-dark">
            Create an account for faster checkout next time
          </span>
          <p className="font-jaldi text-xs text-gray-500 mt-1">
            Track your order and save your details.
          </p>
        </div>
      </label>
      
      <AnimatePresence>
        {value.createAccount && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 space-y-3"
          >
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  onChange({ ...value, password: e.target.value });
                }}
                placeholder="Create a password"
                className={inputCls(!validation.isValid && password ? 'error' : '')}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
            
            {password && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-gray-200 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        validation.strength === 'strong' ? 'bg-green-500 w-full' :
                        validation.strength === 'good' ? 'bg-blue-500 w-3/4' :
                        validation.strength === 'fair' ? 'bg-yellow-500 w-1/2' :
                        'bg-red-500 w-1/4'
                      }`}
                    />
                  </div>
                  <span className="font-jaldi text-xs text-gray-500 capitalize">
                    {validation.strength}
                  </span>
                </div>
                
                {validation.errors.length > 0 && (
                  <ul className="space-y-1">
                    {validation.errors.map((error, i) => (
                      <li key={i} className="font-jaldi text-xs text-red-500 flex items-center gap-1">
                        <XCircleIcon className="w-3 h-3" />
                        {error}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
```

## Implementation Plan

### Phase 1: Utility & Hooks (Week 1)
1. Create environment-aware logger
2. Implement form persistence hook
3. Extract validation functions
4. Create shared types

### Phase 2: Component Extraction (Week 1-2)
1. Extract ShippingStep component
2. Extract PaymentStep component
3. Extract ReviewStep component
4. Extract OrderSummary component
5. Extract PromoCodeInput component
6. Extract GuestAccountCreation component

### Phase 3: Hook Extraction (Week 2)
1. Create useCheckoutForm hook
2. Create useOrderSubmission hook
3. Create usePromoCode hook
4. Create useShippingMethods hook

### Phase 4: Integration & Testing (Week 2-3)
1. Update main CheckoutClient orchestrator
2. Remove all console.logs
3. Add loading states
4. Test form persistence
5. Test password validation
6. End-to-end testing

## Testing Requirements

### Unit Tests
1. Password validation logic
2. Form validation functions
3. Logger sanitization
4. Form persistence save/load

### Component Tests
1. Each step component in isolation
2. Form state updates
3. Error display
4. Loading states

### Integration Tests
1. Full checkout flow
2. Form persistence across refresh
3. Password strength indicator
4. Promo code validation with loading

## Success Metrics

1. **Maintainability**
   - Average component size < 200 lines
   - 100% test coverage on utility functions
   - No console.logs in production

2. **User Experience**
   - Form recovery rate > 90%
   - Visible loading feedback on all async operations
   - Clear password strength indication

3. **Code Quality**
   - ESLint violations: 0
   - TypeScript strict mode: enabled
   - Reusable hooks: 5+

## Documentation

- Component architecture diagram
- Hook usage guide
- Form persistence behavior
- Logger usage guidelines
