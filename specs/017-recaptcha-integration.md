# 017 - Google reCAPTCHA v3 Integration

**Feature**: Invisible Bot Protection for Registration and Login
**Date**: 2026-07-17
**Status**: Implemented
**Priority**: Critical (Security)
**Related**: Backend spec 008-bot-protection-system.md

## Problem Statement

The frontend registration and login forms were vulnerable to automated bot attacks. While the backend implements multiple layers of protection (rate limiting, email validation, pattern detection), adding client-side bot detection provides an additional defense layer and improves the effectiveness of backend validation.

## Solution Overview

Integrated **Google reCAPTCHA v3** for invisible, frictionless bot detection:
- No user interaction required (no checkbox or puzzle)
- Score-based verification (0.0 = bot, 1.0 = human)
- Tokens generated automatically on form submission
- Graceful degradation when reCAPTCHA is not configured
- Integrated with both standard forms and NextAuth authentication

---

## Implementation Details

### Step 1: Install Dependencies

```bash
npm install react-google-recaptcha-v3
```

**Package**: `react-google-recaptcha-v3`
- Provides React hooks for reCAPTCHA v3
- Handles script loading and token generation
- Type-safe TypeScript support

---

### Step 2: Create reCAPTCHA Provider Component

**File**: `/mnt/c/Study/ibd-frontend/components/RecaptchaProvider.tsx` (New file)

```typescript
'use client';

import { GoogleReCaptchaProvider } from 'react-google-recaptcha-v3';

interface RecaptchaProviderProps {
  children: React.ReactNode;
}

/**
 * Wraps the app with Google reCAPTCHA v3 provider
 * Gracefully degrades if site key is not configured
 */
export function RecaptchaProvider({ children }: RecaptchaProviderProps) {
  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;

  // If no site key configured, render children without reCAPTCHA
  if (!siteKey) {
    console.warn('NEXT_PUBLIC_RECAPTCHA_SITE_KEY not configured - reCAPTCHA disabled');
    return <>{children}</>;
  }

  return (
    <GoogleReCaptchaProvider reCaptchaKey={siteKey}>
      {children}
    </GoogleReCaptchaProvider>
  );
}
```

**Key Features**:
- Client component (`'use client'`) for Next.js App Router
- Graceful degradation when not configured
- Wraps entire app to provide context

---

### Step 3: Integrate Provider into App Layout

**File**: `/mnt/c/Study/ibd-frontend/app/layout.tsx`

```typescript
import { RecaptchaProvider } from '@/components/RecaptchaProvider';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>
          <RecaptchaProvider>
            {children}
          </RecaptchaProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
```

**Provider Order**: SessionProvider → RecaptchaProvider → Children

---

### Step 4: Environment Configuration

**File**: `/mnt/c/Study/ibd-frontend/.env.local`

```bash
# Google reCAPTCHA v3 Site Key
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=6LcXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

**Getting Keys**:
1. Visit https://www.google.com/recaptcha/admin
2. Register a new site with reCAPTCHA v3
3. Copy the site key to `.env.local`
4. Copy the secret key to backend `.env`

---

### Step 5: Update Type Definitions

**File**: `/mnt/c/Study/ibd-frontend/types/api.ts`

```typescript
export interface RegisterData {
  email: string;
  password: string;
  fullName: string;
  phoneNumber?: string;
  recaptchaToken?: string; // Added for bot protection
}

export interface LoginData {
  email: string;
  password: string;
  rememberMe?: boolean;
  recaptchaToken?: string; // Added for bot protection
}
```

**Changes**: Added optional `recaptchaToken` field to both interfaces

---

### Step 6: Registration Form Integration

**File**: `/mnt/c/Study/ibd-frontend/app/register/page.tsx`

#### Import the Hook

```typescript
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';
```

#### Add Hook to Component

```typescript
function RegisterForm() {
  const { executeRecaptcha } = useGoogleReCaptcha();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' });
  // ... other state
```

#### Generate Token on Submit

```typescript
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!validate()) return;

  setLoading(true);
  setApiError('');

  try {
    // Generate reCAPTCHA token if available
    let recaptchaToken: string | undefined;
    if (executeRecaptcha) {
      try {
        recaptchaToken = await executeRecaptcha('register');
        console.log('reCAPTCHA token generated for registration');
      } catch (error) {
        console.error('reCAPTCHA error:', error);
        // Continue without token if reCAPTCHA fails - backend will handle
      }
    }

    // Register user with token
    const result = await registerUser({
      fullName: form.fullName,
      email: form.email,
      phoneNumber: form.phone,
      password: form.password,
      recaptchaToken, // Include token in request
    });

    if (!result.success) {
      throw new Error(result.message || 'Registration failed');
    }

    // Success - redirect to login
    router.push('/login?registered=true');
  } catch (err: any) {
    setApiError(err.message ?? 'Registration failed. Please try again.');
  } finally {
    setLoading(false);
  }
};
```

**Key Points**:
- Token generated with action name `'register'`
- Wrapped in try-catch for graceful error handling
- Registration continues even if token generation fails
- Backend validates and enforces reCAPTCHA requirement

---

### Step 7: Login Form Integration

**File**: `/mnt/c/Study/ibd-frontend/app/login/page.tsx`

Similar implementation for login:

```typescript
function LoginForm() {
  const { executeRecaptcha } = useGoogleReCaptcha();
  // ... state

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setApiError('');

    try {
      // Generate reCAPTCHA token if available
      let recaptchaToken: string | undefined;
      if (executeRecaptcha) {
        try {
          recaptchaToken = await executeRecaptcha('login');
        } catch (error) {
          console.error('reCAPTCHA error:', error);
          // Continue without token if reCAPTCHA fails
        }
      }

      const result = await loginUserAction(
        form.email,
        form.password,
        form.rememberMe,
        recaptchaToken
      );

      if (!result.success) {
        throw new Error(result.error || 'Login failed');
      }

      await update(); // Update NextAuth session
      router.push(callbackUrl);
      router.refresh();
    } catch (err: any) {
      setApiError(err.message ?? 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };
```

---

### Step 8: Update Server Actions

**File**: `/mnt/c/Study/ibd-frontend/app/actions/auth-nextauth.ts`

```typescript
export async function loginUserAction(
  email: string,
  password: string,
  rememberMe: boolean = false,
  recaptchaToken?: string // Added parameter
): Promise<{ success: boolean; error?: string }> {
  try {
    await signIn('credentials', {
      email,
      password,
      rememberMe,
      recaptchaToken, // Pass to NextAuth
      redirect: false,
    });

    return { success: true };
  } catch (error) {
    // ... error handling
  }
}
```

---

### Step 9: NextAuth Configuration

**File**: `/mnt/c/Study/ibd-frontend/auth.config.ts`

#### Update Login Schema

```typescript
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  rememberMe: z.coerce.boolean().optional().default(false),
  recaptchaToken: z.string().optional(), // Added for bot protection
});
```

#### Pass Token to Backend

```typescript
Credentials({
  id: "credentials",
  name: "Credentials",
  credentials: {
    email: { label: "Email", type: "email" },
    password: { label: "Password", type: "password" },
    rememberMe: { label: "Remember Me", type: "checkbox" },
  },
  async authorize(credentials) {
    try {
      // Validate credentials
      const validatedFields = loginSchema.safeParse(credentials);
      if (!validatedFields.success) {
        return null;
      }

      const { email, password, rememberMe, recaptchaToken } = validatedFields.data;

      // Call backend login API with reCAPTCHA token
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, recaptchaToken }), // Include token
      });

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      // ... return user object
    } catch (error) {
      console.error('[NextAuth] Auth error:', error);
      return null;
    }
  },
}),
```

#### Google OAuth Provider

```typescript
Credentials({
  id: "google-oauth",
  name: "Google OAuth",
  // ... credentials
  async authorize(credentials) {
    // Google OAuth already has built-in bot protection
    // reCAPTCHA token not needed here
    // ... existing implementation
  },
}),
```

---

## User Experience

### Registration Flow

1. User fills out registration form
2. User clicks "Create Account" button
3. **reCAPTCHA v3 automatically generates token** (invisible, no interaction)
4. Token sent to backend with form data
5. Backend verifies token and checks score
6. If score >= 0.5: Registration proceeds
7. If score < 0.5: Registration blocked with error message

**User sees**: No difference from normal form - completely invisible!

### Login Flow

1. User enters email and password
2. User clicks "Sign In" button
3. **reCAPTCHA v3 automatically generates token** (invisible)
4. Token sent to backend via NextAuth
5. Backend verifies token (optional for login)
6. Login proceeds based on credentials + bot score

**User sees**: Normal login flow - no captcha challenge

---

## Error Handling

### Frontend Errors

```typescript
// reCAPTCHA token generation failed
try {
  recaptchaToken = await executeRecaptcha('register');
} catch (error) {
  console.error('reCAPTCHA error:', error);
  // Continue without token - backend will decide if required
}
```

**Behavior**:
- Log error to console
- Continue with form submission
- Backend enforces requirement

### Backend Errors

**Missing Token** (when reCAPTCHA is enabled):
```json
{
  "success": false,
  "message": "reCAPTCHA verification is required"
}
```

**Low Score** (< 0.5):
```json
{
  "success": false,
  "message": "reCAPTCHA verification failed"
}
```

**Network Error**:
```json
{
  "success": false,
  "message": "Network error during reCAPTCHA verification"
}
```

---

## Configuration Options

### Adjusting Score Threshold

Backend minimum score is configurable in `/src/utils/recaptcha.ts`:

```typescript
const MIN_SCORE = 0.5; // Adjust between 0.0 (lenient) and 1.0 (strict)
```

**Recommended Thresholds**:
- **0.3**: Very lenient - only blocks obvious bots
- **0.5**: Balanced - recommended default
- **0.7**: Strict - may block some legitimate users

### Disabling for Development

```bash
# Frontend .env.local
# Comment out or remove to disable
# NEXT_PUBLIC_RECAPTCHA_SITE_KEY=...

# Backend .env
# Comment out or remove to disable
# RECAPTCHA_SECRET_KEY=...
```

**Effect**: Forms work normally without reCAPTCHA verification

---

## Testing

### Test with Valid Token

1. Configure site key in `.env.local`
2. Fill out registration form
3. Submit form
4. Check browser console for "reCAPTCHA token generated"
5. Backend should accept and log score

### Test without Site Key

1. Remove `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` from `.env.local`
2. Restart dev server
3. Fill out registration form
4. Submit form
5. Should see warning: "NEXT_PUBLIC_RECAPTCHA_SITE_KEY not configured"
6. Form should still work (no token sent)

### Test Backend Enforcement

1. Configure backend `RECAPTCHA_SECRET_KEY`
2. Remove frontend site key
3. Try to register
4. Should see error: "reCAPTCHA verification is required"

### Test Low Score

Cannot test directly (Google generates real scores), but can:
1. Check backend logs for score values
2. Monitor legitimate vs bot registrations
3. Adjust threshold based on false positive rate

---

## Security Considerations

### 1. Never Expose Secret Key

```typescript
// ✓ Correct - using public site key
const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;

// ✗ Wrong - never put secret key in frontend
const secretKey = process.env.RECAPTCHA_SECRET_KEY; // NEVER DO THIS
```

### 2. Always Verify on Backend

```typescript
// ✗ Wrong - trusting client
if (recaptchaToken) {
  // Client could send fake token
  await registerUser(data);
}

// ✓ Correct - backend verification
// Backend independently verifies with Google servers
const result = await verifyRecaptcha(recaptchaToken);
if (result.success) {
  await registerUser(data);
}
```

### 3. Use Action Names

```typescript
// ✓ Correct - specific action names
executeRecaptcha('register')
executeRecaptcha('login')
executeRecaptcha('contact')

// ✗ Wrong - generic or no action
executeRecaptcha('submit') // Too generic
executeRecaptcha() // No action specified
```

**Why**: Action names help Google detect context-specific bot patterns

### 4. Handle Token Expiration

```typescript
// Tokens expire after 2 minutes
// Generate fresh token on each submit, not on page load
const handleSubmit = async () => {
  const token = await executeRecaptcha('register'); // Fresh token
  await registerUser({ ...data, recaptchaToken: token });
};
```

---

## Performance Impact

### Script Loading

- **Size**: ~30KB (gzipped)
- **Load time**: ~100-200ms
- **Caching**: Cached by Google CDN
- **Impact**: Minimal - loads asynchronously

### Token Generation

- **Time**: ~50-100ms per token
- **Impact**: Adds slight delay to form submission
- **User perception**: Not noticeable (< 100ms)

### Best Practices

1. **Lazy load**: Only load script on auth pages
2. **Preconnect**: Add DNS prefetch for Google domains
3. **Error handling**: Don't block form if reCAPTCHA fails

---

## Monitoring and Analytics

### Frontend Logging

```typescript
// Log token generation
if (executeRecaptcha) {
  const token = await executeRecaptcha('register');
  console.log('reCAPTCHA token generated:', {
    action: 'register',
    length: token.length,
  });
}
```

### Backend Logging

```typescript
// In auth.service.ts
console.log('reCAPTCHA verification successful:', {
  email,
  score: recaptchaResult.score,
  action: recaptchaResult.action,
});
```

### Metrics to Track

1. **Token generation rate**: How often tokens are generated
2. **Verification failure rate**: How many verifications fail
3. **Score distribution**: Average scores for legitimate users
4. **False positive rate**: Legitimate users blocked

---

## Troubleshooting

### "reCAPTCHA placeholder element must be empty"

**Cause**: Multiple GoogleReCaptchaProvider instances
**Solution**: Ensure provider only wraps app once in layout.tsx

### "reCAPTCHA has already been loaded"

**Cause**: Script loaded multiple times
**Solution**: Remove duplicate provider or manual script tags

### "Invalid site key"

**Cause**: Wrong site key or not configured
**Solution**: Check `.env.local` and restart dev server

### "Token verification failed"

**Cause**: Backend secret key mismatch
**Solution**: Ensure backend secret key matches frontend site key pair

### High false positive rate

**Cause**: Score threshold too strict
**Solution**: Lower MIN_SCORE in backend (try 0.4 or 0.3)

---

## Files Modified

### New Files
1. `/components/RecaptchaProvider.tsx` - reCAPTCHA context provider

### Modified Files
1. `/app/layout.tsx` - Added RecaptchaProvider wrapper
2. `/app/register/page.tsx` - Token generation on registration
3. `/app/login/page.tsx` - Token generation on login
4. `/app/actions/auth-nextauth.ts` - Pass token to NextAuth
5. `/auth.config.ts` - Schema update and backend API call
6. `/types/api.ts` - Added recaptchaToken to RegisterData and LoginData
7. `/package.json` - Added react-google-recaptcha-v3 dependency

---

## Summary

### What Was Added

✅ Google reCAPTCHA v3 provider component
✅ Environment configuration for site key
✅ Token generation on registration form
✅ Token generation on login form
✅ NextAuth integration for login flow
✅ Type definitions updated
✅ Graceful degradation when not configured

### Security Benefits

- **Invisible protection**: No user friction
- **Score-based detection**: Catches sophisticated bots
- **Multi-layer defense**: Combined with backend validation
- **Action validation**: Context-specific bot detection

### User Impact

- **Zero friction**: Completely invisible to users
- **No accessibility issues**: No visual challenge
- **Mobile friendly**: Works on all devices
- **Fast**: < 100ms overhead

---

## Next Steps

1. ✓ Deploy to production with environment variables
2. ⏳ Monitor score distribution and adjust threshold
3. ⏳ Set up alerting for high verification failure rates
4. ⏳ Consider adding reCAPTCHA to other forms (contact, password reset)
5. ⏳ Review Google reCAPTCHA Admin Console analytics

---

## References

- Google reCAPTCHA v3: https://developers.google.com/recaptcha/docs/v3
- react-google-recaptcha-v3: https://github.com/t49tran/react-google-recaptcha-v3
- reCAPTCHA Admin Console: https://www.google.com/recaptcha/admin
- Best Practices: https://developers.google.com/recaptcha/docs/v3#interpreting_the_score
