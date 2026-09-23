# 037 - PayFast Payment Gateway Integration (Frontend)

> ⛔ **SUPERSEDED — DO NOT IMPLEMENT.**
> PayFast was never implemented. The payment gateway decision changed to **XPay (by PostEX / XStak)**, which replaces this spec entirely.
> **→ See `041-xpay-payment-gateway.md`** (rev 2.2 — embedded XPay Element checkout, XPay Web SDK v5 usage, frontend audit fixes F1–F3, definitive-vs-indeterminate outcome handling, `actionRequired` state, CSP/iframe hardening).
> Retained for historical context only: the card form, OTP verification modal, bank dropdown, payment tabs and **return-page/redirect polling** described below are **deleted from scope** — XPay Element renders the payment fields inside our checkout and handles 3DS/OTP itself, so we build no card-entry UI and there is **no redirect and no return page**.

## Overview
Frontend implementation for PayFast Pakistan payment gateway integration. Provides a secure, user-friendly interface for card, bank account, and wallet payments with OTP verification.

**Status**: Implementation Pending  
**Priority**: High  
**Estimated Effort**: 3-4 days  
**Dependencies**: Backend spec 021-payfast-integration  
**Related Backend Spec**: `ibd-backend/specs/021-payfast-integration.md`

---

## Table of Contents
1. [User Experience Requirements](#user-experience-requirements)
2. [UI Components](#ui-components)
3. [Payment Flow](#payment-flow)
4. [API Integration](#api-integration)
5. [Form Validation](#form-validation)
6. [State Management](#state-management)
7. [Error Handling](#error-handling)
8. [Security Considerations](#security-considerations)
9. [Responsive Design](#responsive-design)
10. [Accessibility](#accessibility)
11. [Testing Strategy](#testing-strategy)
12. [Implementation Phases](#implementation-phases)

---

## User Experience Requirements

### Functional Requirements
- **FR-1**: Seamless integration into existing checkout flow
- **FR-2**: Support for 3 payment methods (Card, Bank Account, Wallet)
- **FR-3**: Real-time form validation with clear error messages
- **FR-4**: OTP input with auto-submit and resend capability
- **FR-5**: Payment status indication with progress feedback
- **FR-6**: Mobile-responsive payment interface
- **FR-7**: Accessible to screen readers and keyboard navigation
- **FR-8**: Session timeout handling with clear user messaging

### User Journey
1. User completes checkout → selects "Online Payment"
2. Chooses payment method (Card/Account/Wallet)
3. Fills payment details → submits
4. Receives OTP on registered mobile
5. Enters OTP → payment processes
6. Sees success/failure message
7. Redirects to order confirmation

---

## UI Components

### 1. Payment Method Selector

**Component**: `PaymentMethodSelector.tsx`

**UI Design**:
```
┌─────────────────────────────────────────┐
│  Select Payment Method                   │
│                                          │
│  ○ Cash on Delivery                      │
│  ○ Bank Transfer                         │
│  ● Online Payment (Card/Account/Wallet)  │
│                                          │
└─────────────────────────────────────────┘
```

**Features**:
- Radio button selection
- Icons for each payment method
- Conditional rendering of payment details form

---

### 2. PayFast Payment Form

**Component**: `PayFastPaymentForm.tsx`

**Tabs for Payment Types**:
```
┌─────────────────────────────────────────────────────┐
│  [Card] [Bank Account] [Wallet]                     │
├─────────────────────────────────────────────────────┤
│                                                      │
│  Card Payment                                        │
│                                                      │
│  Select Bank *                                       │
│  [Select bank...                        ▼]          │
│                                                      │
│  Card Number *                                       │
│  [1234 5678 9012 3456                  ] 💳         │
│                                                      │
│  Expiry Date *           CVV *                       │
│  [MM / YY      ]         [123]                      │
│                                                      │
│  ☐ Save card for future payments (Coming soon)     │
│                                                      │
│  [Continue to OTP Verification]                     │
│                                                      │
│  🔒 Your payment information is secure              │
│     We never store your card details                │
│                                                      │
└─────────────────────────────────────────────────────┘
```

**Bank Account Tab**:
```
┌─────────────────────────────────────────────────────┐
│  Bank Account Payment                                │
│                                                      │
│  Select Bank *                                       │
│  [Select bank...                        ▼]          │
│                                                      │
│  Account Number *                                    │
│  [1234567890                            ]           │
│                                                      │
│  Account Title                                       │
│  [John Doe                              ]           │
│                                                      │
│  CNIC Number *                                       │
│  [42101-1234567-1                       ]           │
│                                                      │
│  [Continue to OTP Verification]                     │
│                                                      │
└─────────────────────────────────────────────────────┘
```

**Wallet Tab**:
```
┌─────────────────────────────────────────────────────┐
│  Wallet Payment                                      │
│                                                      │
│  Select Wallet Provider *                            │
│  [Select wallet...                      ▼]          │
│                                                      │
│  Mobile Number *                                     │
│  [03001234567                           ]           │
│                                                      │
│  Account Number (if required)                        │
│  [1234567890                            ]           │
│                                                      │
│  CNIC Number *                                       │
│  [42101-1234567-1                       ]           │
│                                                      │
│  [Continue to OTP Verification]                     │
│                                                      │
└─────────────────────────────────────────────────────┘
```

---

### 3. OTP Verification Modal

**Component**: `OTPVerificationModal.tsx`

**UI Design**:
```
┌─────────────────────────────────────────────────────┐
│                 Enter OTP                        ×  │
├─────────────────────────────────────────────────────┤
│                                                      │
│  An OTP has been sent to your registered            │
│  mobile number ending with ****567                  │
│                                                      │
│     ┌───┐  ┌───┐  ┌───┐  ┌───┐  ┌───┐  ┌───┐     │
│     │ 1 │  │ 2 │  │ 3 │  │ 4 │  │ 5 │  │ 6 │     │
│     └───┘  └───┘  └───┘  └───┘  └───┘  └───┘     │
│                                                      │
│  Time remaining: 02:30                              │
│                                                      │
│  [Verify Payment]                                   │
│                                                      │
│  Didn't receive OTP? [Resend OTP]                  │
│                                                      │
└─────────────────────────────────────────────────────┘
```

**Features**:
- 6-digit OTP input with auto-focus
- Auto-submit on complete
- Countdown timer (3 minutes)
- Resend OTP button (enabled after 30s)
- Loading state during verification
- Error display for invalid OTP

---

### 4. Payment Processing Indicator

**Component**: `PaymentProcessing.tsx`

**UI Design**:
```
┌─────────────────────────────────────────────────────┐
│                                                      │
│              🔄 Processing Payment                   │
│                                                      │
│  Please wait while we process your payment...       │
│  This may take a few seconds.                       │
│                                                      │
│  ▓▓▓▓▓▓▓▓░░░░░░░░ 60%                              │
│                                                      │
│  Do not refresh or close this page                  │
│                                                      │
└─────────────────────────────────────────────────────┘
```

**States**:
- Initiating payment (20%)
- Sending OTP (40%)
- Verifying OTP (60%)
- Processing payment (80%)
- Finalizing (100%)

---

### 5. Payment Success

**Component**: `PaymentSuccess.tsx`

**UI Design**:
```
┌─────────────────────────────────────────────────────┐
│                                                      │
│                    ✅                                │
│                                                      │
│            Payment Successful!                       │
│                                                      │
│  Order #ORDER-123456                                │
│  Amount: Rs. 1,000.00                               │
│  Transaction ID: TXN123456789                       │
│                                                      │
│  A confirmation email has been sent to              │
│  your@email.com                                     │
│                                                      │
│  [View Order Details]  [Continue Shopping]          │
│                                                      │
└─────────────────────────────────────────────────────┘
```

---

### 6. Payment Failure

**Component**: `PaymentFailure.tsx`

**UI Design**:
```
┌─────────────────────────────────────────────────────┐
│                                                      │
│                    ❌                                │
│                                                      │
│            Payment Failed                            │
│                                                      │
│  Your payment could not be processed.               │
│                                                      │
│  Reason: Insufficient funds                         │
│  Transaction ID: TXN123456789                       │
│                                                      │
│  Your order is still pending. You can try           │
│  paying again or choose a different payment method. │
│                                                      │
│  [Try Again]  [Choose Different Method]             │
│                                                      │
└─────────────────────────────────────────────────────┘
```

---

## Payment Flow

### Complete User Flow Diagram

```
START
  │
  ├─→ User on Checkout Page
  │
  ├─→ Selects "Online Payment"
  │
  ├─→ PayFastPaymentForm rendered
  │     │
  │     ├─→ User selects payment type (Card/Account/Wallet)
  │     │
  │     ├─→ User fills payment details
  │     │
  │     ├─→ Client-side validation
  │     │     │
  │     │     ├─→ Invalid? Show errors → retry
  │     │     └─→ Valid? Continue
  │     │
  │     └─→ User clicks "Continue to OTP"
  │
  ├─→ Call API: POST /api/v1/payfast/initiate
  │     │
  │     ├─→ Loading state shown
  │     │
  │     ├─→ API Error?
  │     │     └─→ Show error toast → allow retry
  │     │
  │     └─→ API Success
  │           └─→ Receive instrumentToken + transactionId
  │
  ├─→ OTPVerificationModal opens
  │     │
  │     ├─→ OTP sent to user's phone
  │     │
  │     ├─→ User enters OTP
  │     │
  │     ├─→ Auto-submit or manual submit
  │     │
  │     └─→ User clicks "Verify Payment"
  │
  ├─→ Call API: POST /api/v1/payfast/complete
  │     │
  │     ├─→ PaymentProcessing indicator shown
  │     │
  │     ├─→ API Error?
  │     │     │
  │     │     ├─→ Invalid OTP? (Retries < 3)
  │     │     │     └─→ Show error → allow retry
  │     │     │
  │     │     ├─→ Invalid OTP? (Retries >= 3)
  │     │     │     └─→ Lock form → contact support
  │     │     │
  │     │     └─→ Other error?
  │     │           └─→ Show PaymentFailure component
  │     │
  │     └─→ API Success
  │           │
  │           ├─→ Payment Status: PAID
  │           │     └─→ Show PaymentSuccess component
  │           │           └─→ Redirect to order confirmation (3s)
  │           │
  │           ├─→ Payment Status: PENDING
  │           │     └─→ Poll status every 5s (max 12 times)
  │           │           │
  │           │           ├─→ Becomes PAID?
  │           │           │     └─→ Show PaymentSuccess
  │           │           │
  │           │           └─→ Still pending after 60s?
  │           │                 └─→ Show timeout message
  │           │
  │           └─→ Payment Status: FAILED
  │                 └─→ Show PaymentFailure component
  │
END
```

---

## API Integration

### API Service Layer

**File**: `lib/api/payfast.ts`

```typescript
import { apiClient } from '@/lib/api/client';

export interface PaymentDetails {
  type: 'card' | 'account' | 'wallet';
  bankCode: string;
  
  // Card fields
  cardNumber?: string;
  expiryMonth?: string;
  expiryYear?: string;
  cvv?: string;
  
  // Account/Wallet fields
  accountNumber?: string;
  cnicNumber?: string;
  accountTitle?: string;
  mobileNumber?: string;
}

export interface InitiatePaymentRequest {
  orderId: string;
  paymentDetails: PaymentDetails;
}

export interface InitiatePaymentResponse {
  instrumentToken: string;
  transactionId: string;
  otpRequired: boolean;
  message: string;
}

export interface CompletePaymentRequest {
  orderId: string;
  instrumentToken: string;
  transactionId: string;
  otp: string;
}

export interface CompletePaymentResponse {
  orderId: string;
  paymentStatus: 'PAID' | 'PENDING' | 'FAILED';
  transactionId: string;
  statusCode: string;
  statusMessage: string;
}

export interface PaymentStatus {
  transactionId: string;
  statusCode: string;
  statusMessage: string;
  basketId: string;
  isPending: boolean;
  isSuccess: boolean;
  isFailed: boolean;
}

export interface Bank {
  bankCode: string;
  name: string;
  recurringAllowed: boolean;
  otpRequired: boolean;
}

// Get supported banks
export async function getBanks(): Promise<Bank[]> {
  const response = await apiClient.get('/payfast/banks');
  return response.data.banks;
}

// Initiate payment
export async function initiatePayment(
  data: InitiatePaymentRequest
): Promise<InitiatePaymentResponse> {
  const response = await apiClient.post('/payfast/initiate', data);
  return response.data;
}

// Complete payment with OTP
export async function completePayment(
  data: CompletePaymentRequest
): Promise<CompletePaymentResponse> {
  const response = await apiClient.post('/payfast/complete', data);
  return response.data;
}

// Check payment status
export async function getPaymentStatus(
  transactionId: string
): Promise<PaymentStatus> {
  const response = await apiClient.get(`/payfast/status/${transactionId}`);
  return response.data;
}

// Poll payment status with retry logic
export async function pollPaymentStatus(
  transactionId: string,
  maxAttempts = 12,
  intervalMs = 5000
): Promise<PaymentStatus> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const status = await getPaymentStatus(transactionId);
    
    if (!status.isPending) {
      return status;
    }
    
    // Wait before next poll
    await new Promise(resolve => setTimeout(resolve, intervalMs));
  }
  
  // Timeout
  throw new Error('Payment status check timeout');
}
```

---

## Form Validation

### Validation Rules

**Card Number**:
```typescript
const validateCardNumber = (value: string) => {
  // Remove spaces
  const cleaned = value.replace(/\s/g, '');
  
  // Check length (13-19 digits)
  if (cleaned.length < 13 || cleaned.length > 19) {
    return 'Card number must be 13-19 digits';
  }
  
  // Luhn algorithm
  let sum = 0;
  let isEven = false;
  
  for (let i = cleaned.length - 1; i >= 0; i--) {
    let digit = parseInt(cleaned[i]);
    
    if (isEven) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    
    sum += digit;
    isEven = !isEven;
  }
  
  if (sum % 10 !== 0) {
    return 'Invalid card number';
  }
  
  return null;
};
```

**Expiry Date**:
```typescript
const validateExpiryDate = (month: string, year: string) => {
  const monthNum = parseInt(month);
  const yearNum = parseInt(year);
  
  if (monthNum < 1 || monthNum > 12) {
    return 'Invalid month';
  }
  
  const now = new Date();
  const currentYear = now.getFullYear() % 100; // Last 2 digits
  const currentMonth = now.getMonth() + 1;
  
  if (yearNum < currentYear) {
    return 'Card has expired';
  }
  
  if (yearNum === currentYear && monthNum < currentMonth) {
    return 'Card has expired';
  }
  
  return null;
};
```

**CVV**:
```typescript
const validateCVV = (value: string) => {
  if (!/^\d{3,4}$/.test(value)) {
    return 'CVV must be 3 or 4 digits';
  }
  return null;
};
```

**CNIC**:
```typescript
const validateCNIC = (value: string) => {
  // Format: 42101-1234567-1
  const cleaned = value.replace(/-/g, '');
  
  if (cleaned.length !== 13) {
    return 'CNIC must be 13 digits';
  }
  
  if (!/^\d+$/.test(cleaned)) {
    return 'CNIC must contain only digits';
  }
  
  return null;
};
```

**Account Number**:
```typescript
const validateAccountNumber = (value: string) => {
  if (value.length < 8 || value.length > 20) {
    return 'Account number must be 8-20 digits';
  }
  
  if (!/^\d+$/.test(value)) {
    return 'Account number must contain only digits';
  }
  
  return null;
};
```

**Mobile Number**:
```typescript
const validateMobileNumber = (value: string) => {
  // Pakistani format: 03XX-XXXXXXX
  const cleaned = value.replace(/[-\s]/g, '');
  
  if (!/^03\d{9}$/.test(cleaned)) {
    return 'Invalid mobile number format (03XXXXXXXXX)';
  }
  
  return null;
};
```

---

## State Management

### Payment Context

**File**: `contexts/PaymentContext.tsx`

```typescript
interface PaymentState {
  // Current payment step
  step: 'details' | 'otp' | 'processing' | 'success' | 'failed';
  
  // Payment data
  orderId: string | null;
  paymentType: 'card' | 'account' | 'wallet' | null;
  bankCode: string | null;
  instrumentToken: string | null;
  transactionId: string | null;
  
  // Loading states
  isInitiating: boolean;
  isVerifying: boolean;
  isPolling: boolean;
  
  // Error state
  error: string | null;
  
  // OTP state
  otpRetries: number;
  otpMaxRetries: number;
  
  // Result
  paymentResult: CompletePaymentResponse | null;
}

interface PaymentContextType extends PaymentState {
  initiatePayment: (orderId: string, details: PaymentDetails) => Promise<void>;
  verifyOTP: (otp: string) => Promise<void>;
  resetPayment: () => void;
  setError: (error: string | null) => void;
}
```

---

## Error Handling

### Error Messages Mapping

```typescript
const ERROR_MESSAGES: Record<string, string> = {
  // Network errors
  NETWORK_ERROR: 'Network connection failed. Please check your internet connection.',
  TIMEOUT: 'Request timed out. Please try again.',
  
  // Payment errors
  INSUFFICIENT_BALANCE: 'Insufficient funds in your account. Please try a different payment method.',
  CARD_EXPIRED: 'Your card has expired. Please use a different card.',
  INVALID_CARD: 'Invalid card details. Please check and try again.',
  INVALID_OTP: 'Invalid OTP. Please check and try again.',
  OTP_EXPIRED: 'OTP has expired. Please request a new one.',
  MAX_OTP_RETRIES: 'Maximum OTP attempts exceeded. Please contact support.',
  TRANSACTION_LIMIT: 'Transaction limit exceeded. Please contact your bank.',
  
  // System errors
  PAYMENT_FAILED: 'Payment could not be processed. Please try again.',
  SYSTEM_ERROR: 'A system error occurred. Please try again later.',
  
  // Default
  DEFAULT: 'An unexpected error occurred. Please try again.',
};

export function getErrorMessage(errorCode: string): string {
  return ERROR_MESSAGES[errorCode] || ERROR_MESSAGES.DEFAULT;
}
```

### Error Toast Component

```typescript
// Display error with retry option
<Toast
  type="error"
  title="Payment Failed"
  message={getErrorMessage(errorCode)}
  action={retryable ? {
    label: "Try Again",
    onClick: handleRetry
  } : undefined}
/>
```

---

## Security Considerations

### 1. Sensitive Data Handling
- **Never store card details** in state, localStorage, or cookies
- **Clear sensitive fields** after submission
- **Mask card numbers** in UI (show last 4 digits only)
- **No logging** of sensitive data to console

### 2. Input Sanitization
```typescript
// Sanitize card number input
const sanitizeCardNumber = (value: string) => {
  return value.replace(/[^\d\s]/g, '').slice(0, 19);
};

// Sanitize CVV
const sanitizeCVV = (value: string) => {
  return value.replace(/\D/g, '').slice(0, 4);
};

// Sanitize CNIC
const sanitizeCNIC = (value: string) => {
  return value.replace(/[^\d-]/g, '').slice(0, 15);
};
```

### 3. HTTPS Only
- All API calls over HTTPS
- No payment forms on HTTP
- Verify SSL certificate

### 4. XSS Prevention
- Escape all user inputs
- Use React's built-in XSS protection
- No dangerouslySetInnerHTML with user data

---

## Responsive Design

### Breakpoints
- Mobile: < 640px
- Tablet: 640px - 1024px
- Desktop: > 1024px

### Mobile Optimizations
- Full-width payment form
- Larger touch targets (min 44x44px)
- Numeric keyboard for card/account inputs
- Simplified OTP input (single field with auto-advance)
- Bottom sheet for OTP modal

### Tablet Optimizations
- 2-column layout for form fields
- Side-by-side expiry and CVV
- Modal OTP input

### Desktop Optimizations
- Max-width container (600px)
- Centered layout
- Modal OTP input

---

## Accessibility

### ARIA Labels
```tsx
<input
  type="text"
  inputMode="numeric"
  aria-label="Card number"
  aria-required="true"
  aria-invalid={!!errors.cardNumber}
  aria-describedby={errors.cardNumber ? "card-error" : undefined}
/>

{errors.cardNumber && (
  <span id="card-error" role="alert" className="text-red-600">
    {errors.cardNumber}
  </span>
)}
```

### Keyboard Navigation
- Tab order follows logical flow
- Enter key submits forms
- Escape key closes modals
- Arrow keys navigate OTP digits

### Screen Reader Support
- Announce loading states
- Announce errors immediately
- Describe payment progress
- Label all form fields

### Focus Management
- Trap focus in OTP modal
- Return focus after modal close
- Visible focus indicators
- Skip to main content link

---

## Testing Strategy

### Unit Tests
- Form validation functions
- Input sanitization
- Error message mapping
- Card number formatting
- CNIC formatting

### Component Tests
- PayFastPaymentForm rendering
- Tab switching
- Form submission
- Error display
- OTP input behavior

### Integration Tests
- Complete payment flow (happy path)
- OTP retry flow
- Payment failure flow
- Network error handling
- Timeout handling

### E2E Tests
```typescript
describe('PayFast Payment Flow', () => {
  it('completes card payment successfully', async () => {
    // 1. Navigate to checkout
    await page.goto('/checkout');
    
    // 2. Select online payment
    await page.click('[data-testid="payment-online"]');
    
    // 3. Select card tab
    await page.click('[data-testid="tab-card"]');
    
    // 4. Fill card details
    await page.fill('[name="cardNumber"]', '4111111111111111');
    await page.fill('[name="expiryMonth"]', '12');
    await page.fill('[name="expiryYear"]', '25');
    await page.fill('[name="cvv"]', '123');
    
    // 5. Submit
    await page.click('[data-testid="btn-continue-otp"]');
    
    // 6. Wait for OTP modal
    await page.waitForSelector('[data-testid="otp-modal"]');
    
    // 7. Enter OTP
    await page.fill('[data-testid="otp-input"]', '123456');
    
    // 8. Verify payment
    await page.click('[data-testid="btn-verify-payment"]');
    
    // 9. Wait for success
    await page.waitForSelector('[data-testid="payment-success"]');
    
    // 10. Verify order confirmation
    expect(page.url()).toContain('/order-confirmation');
  });
});
```

---

## Implementation Phases

### Phase 1: UI Components (Day 1)
- [ ] Payment method selector
- [ ] PayFast payment form (all tabs)
- [ ] Form validation
- [ ] Input formatting and masking
- [ ] Bank dropdown population

### Phase 2: Payment Flow (Day 2)
- [ ] OTP verification modal
- [ ] Payment processing indicator
- [ ] Success/failure components
- [ ] API integration layer
- [ ] Payment context/state management

### Phase 3: Polish & Testing (Day 3)
- [ ] Error handling
- [ ] Loading states
- [ ] Responsive design
- [ ] Accessibility audit
- [ ] Unit tests
- [ ] Component tests

### Phase 4: Integration & E2E (Day 4)
- [ ] Backend integration
- [ ] E2E tests
- [ ] Cross-browser testing
- [ ] Performance optimization
- [ ] Documentation

---

## Code Organization

```
app/
├── (protected)/
│   └── checkout/
│       ├── components/
│       │   ├── PaymentMethodSelector.tsx
│       │   ├── PayFastPaymentForm.tsx
│       │   ├── OTPVerificationModal.tsx
│       │   ├── PaymentProcessing.tsx
│       │   ├── PaymentSuccess.tsx
│       │   └── PaymentFailure.tsx
│       └── page.tsx
│
lib/
├── api/
│   └── payfast.ts
├── validators/
│   └── payment.ts
└── utils/
    └── formatting.ts

contexts/
└── PaymentContext.tsx

types/
└── payfast.ts
```

---

## Performance Considerations

### Optimization Strategies
1. **Lazy load** payment components
2. **Debounce** card validation (300ms)
3. **Memoize** bank list
4. **Optimize** re-renders with React.memo
5. **Code splitting** for payment flow

### Bundle Size
- Keep payment components < 50KB gzipped
- Lazy load heavy libraries
- Tree-shake unused code

---

## Browser Support

### Minimum Requirements
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+
- Mobile Safari 14+
- Chrome Android 90+

### Polyfills
- Not required (modern browsers only)

---

## References

- Backend Spec: `ibd-backend/specs/021-payfast-integration.md`
- Design System: Tailwind CSS + shadcn/ui
- Form Library: React Hook Form
- Validation: Zod
- API Client: Axios

---

## Change Log

| Date | Version | Changes | Author |
|------|---------|---------|--------|
| 2026-09-04 | 1.0 | Initial specification | System |

---

## Approval

- [ ] Product Owner
- [ ] Tech Lead
- [ ] UX Designer
- [ ] QA Lead
