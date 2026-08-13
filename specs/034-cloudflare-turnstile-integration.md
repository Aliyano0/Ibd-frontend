# Spec 034: Cloudflare Turnstile Integration (Frontend)

**Status**: Planned  
**Created**: 2026-08-12  
**Related**: Backend Spec 019

## Overview

Implement Cloudflare Turnstile widget integration across authentication pages, guest checkout, and review forms to prevent bot attacks. Uses native Cloudflare JavaScript API instead of React wrappers for better reliability and control.

## Background

### Why Native Implementation?

1. **No React Wrapper**: Previous attempt used `@marsidev/react-turnstile` which was reverted
2. **Better Control**: Direct access to `window.turnstile` API
3. **Official Support**: Cloudflare maintains the native script
4. **Smaller Bundle**: No additional dependencies
5. **More Reliable**: Less abstraction, fewer bugs

### Protected Surfaces

| Surface | Action Name | Priority |
|---------|-------------|----------|
| Login page | `login` | High |
| Registration page | `register` | High |
| Guest checkout | `checkout` | High |
| Review submission | `review` | Medium |

## Technical Architecture

### Widget Loading Strategy

**Global Script Loading** (app/layout.tsx):
```tsx
<Script
  src="https://challenges.cloudflare.com/turnstile/v0/api.js"
  strategy="lazyOnload"
  async
  defer
/>
```

**Why lazyOnload?**
- Doesn't block initial page render
- Loads after critical content
- Available when user interacts with forms

### Token Flow

```
┌──────────┐
│  User    │
│  Visits  │
│  Form    │
└────┬─────┘
     │
     ▼
┌──────────────────┐
│ Turnstile Widget │ ← Renders automatically or on interaction
│ (Cloudflare)     │
└────┬─────────────┘
     │
     │ User solves challenge (if needed)
     │
     ▼
┌──────────────────┐
│ cf-turnstile-    │ ← Hidden input field
│ response token   │
└────┬─────────────┘
     │
     │ Form submission
     │
     ▼
┌──────────────────┐
│ Extract token    │
│ Pass to backend  │
└────┬─────────────┘
     │
     ▼
┌──────────────────┐
│ Backend verifies │
│ with Cloudflare  │
└──────────────────┘
```

## Implementation Details

### 1. Environment Configuration

**File**: `.env.local`

```bash
# Cloudflare Turnstile (Bot Protection)
# Get site key from: https://dash.cloudflare.com/?to=/:account/turnstile
# This is PUBLIC and safe to expose in client-side code
NEXT_PUBLIC_TURNSTILE_SITE_KEY=0x4AAAAAAxxxxxxxxxxxxxxxx
```

**File**: `.env.example`

```bash
# Cloudflare Turnstile (Bot Protection)
NEXT_PUBLIC_TURNSTILE_SITE_KEY=your-site-key-here
```

### 2. Global Script Loading

**File**: `app/layout.tsx`

```tsx
import Script from 'next/script';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        
        {/* Cloudflare Turnstile */}
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js"
          strategy="lazyOnload"
          async
          defer
        />
      </body>
    </html>
  );
}
```

### 3. TypeScript Declarations

**File**: `types/turnstile.d.ts`

```typescript
/**
 * Cloudflare Turnstile Global API
 * @see https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/
 */

interface TurnstileOptions {
  sitekey: string;
  action?: string;
  cData?: string;
  callback?: (token: string) => void;
  'error-callback'?: () => void;
  'expired-callback'?: () => void;
  'timeout-callback'?: () => void;
  theme?: 'light' | 'dark' | 'auto';
  size?: 'normal' | 'compact';
  tabindex?: number;
  'response-field'?: boolean;
  'response-field-name'?: string;
  retry?: 'auto' | 'never';
  'retry-interval'?: number;
  'refresh-expired'?: 'auto' | 'manual' | 'never';
  appearance?: 'always' | 'execute' | 'interaction-only';
  execution?: 'render' | 'execute';
}

interface Turnstile {
  render: (
    container: string | HTMLElement,
    options: TurnstileOptions
  ) => string; // Returns widget ID
  
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
  getResponse: (widgetId?: string) => string | undefined;
  isExpired: (widgetId?: string) => boolean;
}

interface Window {
  turnstile?: Turnstile;
  onTurnstileLoad?: () => void;
}
```

### 4. Turnstile Hook

**File**: `hooks/useTurnstile.ts`

```typescript
'use client';

import { useEffect, useRef, useState } from 'react';

interface UseTurnstileOptions {
  siteKey?: string;
  action?: string;
  onSuccess?: (token: string) => void;
  onError?: () => void;
  onExpire?: () => void;
  theme?: 'light' | 'dark' | 'auto';
  appearance?: 'always' | 'execute' | 'interaction-only';
}

export function useTurnstile({
  siteKey,
  action,
  onSuccess,
  onError,
  onExpire,
  theme = 'auto',
  appearance = 'interaction-only',
}: UseTurnstileOptions = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [token, setToken] = useState<string>('');

  const actualSiteKey = siteKey || process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    if (!actualSiteKey) {
      console.warn('[Turnstile] NEXT_PUBLIC_TURNSTILE_SITE_KEY not configured');
      return;
    }

    // Wait for Turnstile script to load
    const checkTurnstile = () => {
      if (window.turnstile && containerRef.current && !widgetIdRef.current) {
        try {
          widgetIdRef.current = window.turnstile.render(containerRef.current, {
            sitekey: actualSiteKey,
            action,
            theme,
            appearance,
            callback: (responseToken: string) => {
              setToken(responseToken);
              onSuccess?.(responseToken);
            },
            'error-callback': () => {
              setToken('');
              onError?.();
            },
            'expired-callback': () => {
              setToken('');
              onExpire?.();
            },
          });
          setIsReady(true);
        } catch (error) {
          console.error('[Turnstile] Failed to render widget:', error);
        }
      }
    };

    // Check immediately
    checkTurnstile();

    // Poll for script load (backup)
    const interval = setInterval(checkTurnstile, 100);
    const timeout = setTimeout(() => clearInterval(interval), 5000);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [actualSiteKey, action, theme, appearance, onSuccess, onError, onExpire]);

  const reset = () => {
    if (widgetIdRef.current && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
      setToken('');
    }
  };

  const getResponse = () => {
    if (widgetIdRef.current && window.turnstile) {
      return window.turnstile.getResponse(widgetIdRef.current);
    }
    return token;
  };

  return {
    containerRef,
    isReady,
    token,
    reset,
    getResponse,
  };
}
```

### 5. Login Page Integration

**File**: `app/login/page.tsx`

```tsx
'use client';

import { useState } from 'react';
import { useTurnstile } from '@/hooks/useTurnstile';
import { loginUserAction } from '@/app/actions/auth-nextauth';

function LoginForm() {
  const [form, setForm] = useState({ email: '', password: '', rememberMe: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const {
    containerRef,
    token: turnstileToken,
    reset: resetTurnstile,
  } = useTurnstile({
    action: 'login',
    onSuccess: (token) => {
      console.log('[Login] Turnstile verified:', token.substring(0, 20) + '...');
      // Clear any previous turnstile errors
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.turnstile;
        return newErrors;
      });
    },
    onError: () => {
      setErrors((prev) => ({ ...prev, turnstile: 'Verification failed. Please try again.' }));
    },
    onExpire: () => {
      setErrors((prev) => ({ ...prev, turnstile: 'Verification expired. Please verify again.' }));
    },
  });

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password.trim()) e.password = 'Password is required';
    if (!turnstileToken) e.turnstile = 'Please complete the verification';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      const result = await loginUserAction(
        form.email,
        form.password,
        form.rememberMe,
        turnstileToken
      );

      if (!result.success) {
        throw new Error(result.error || 'Login failed');
      }

      // Success - redirect handled by loginUserAction
    } catch (err: any) {
      setErrors({ api: err.message || 'Login failed. Please try again.' });
      resetTurnstile(); // Reset widget on error
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Email field */}
      <div>
        <input
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder="Email"
        />
        {errors.email && <p className="error">{errors.email}</p>}
      </div>

      {/* Password field */}
      <div>
        <input
          type="password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          placeholder="Password"
        />
        {errors.password && <p className="error">{errors.password}</p>}
      </div>

      {/* Remember me */}
      <label>
        <input
          type="checkbox"
          checked={form.rememberMe}
          onChange={(e) => setForm({ ...form, rememberMe: e.target.checked })}
        />
        Remember me
      </label>

      {/* Turnstile Widget */}
      <div className="turnstile-container">
        <div ref={containerRef} />
        {errors.turnstile && (
          <p className="error text-center">{errors.turnstile}</p>
        )}
      </div>

      {/* Submit Button */}
      <button type="submit" disabled={loading || !turnstileToken}>
        {loading ? 'Signing in...' : 'Sign In'}
      </button>

      {errors.api && <p className="error">{errors.api}</p>}
    </form>
  );
}
```

### 6. Register Page Integration

**File**: `app/register/page.tsx`

```tsx
'use client';

import { useState } from 'react';
import { useTurnstile } from '@/hooks/useTurnstile';
import { registerUser } from '@/app/actions/auth';

export default function RegisterPage() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const {
    containerRef,
    token: turnstileToken,
    reset: resetTurnstile,
  } = useTurnstile({
    action: 'register',
    onSuccess: () => {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.turnstile;
        return newErrors;
      });
    },
    onError: () => {
      setErrors((prev) => ({ ...prev, turnstile: 'Verification failed. Please try again.' }));
    },
    onExpire: () => {
      setErrors((prev) => ({ ...prev, turnstile: 'Verification expired. Please verify again.' }));
    },
  });

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.phone.trim()) e.phone = 'Phone number is required';
    if (!form.password) e.password = 'Password is required';
    if (form.password !== form.confirm) e.confirm = 'Passwords do not match';
    if (!acceptedTerms) e.terms = 'You must accept the terms and conditions';
    if (!turnstileToken) e.turnstile = 'Please complete the verification';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      const result = await registerUser({
        fullName: form.fullName,
        email: form.email,
        phoneNumber: form.phone,
        password: form.password,
        turnstileToken,
      });

      if (!result.success) {
        throw new Error(result.message);
      }

      // Success - show verification email message
    } catch (err: any) {
      setErrors({ api: err.message || 'Registration failed. Please try again.' });
      resetTurnstile(); // Reset widget on error
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Form fields... */}

      {/* Terms Checkbox */}
      <label>
        <input
          type="checkbox"
          checked={acceptedTerms}
          onChange={(e) => setAcceptedTerms(e.target.checked)}
        />
        I accept the terms and conditions
      </label>
      {errors.terms && <p className="error">{errors.terms}</p>}

      {/* Turnstile Widget */}
      <div className="turnstile-container">
        <div ref={containerRef} />
        {errors.turnstile && (
          <p className="error text-center">{errors.turnstile}</p>
        )}
      </div>

      {/* Submit Button */}
      <button type="submit" disabled={loading || !turnstileToken}>
        {loading ? 'Creating account...' : 'Create Account'}
      </button>

      {errors.api && <p className="error">{errors.api}</p>}
    </form>
  );
}
```

### 7. Update Frontend Type Definitions

**File**: `types/api.ts`

```typescript
export interface RegisterData {
  email: string;
  password: string;
  fullName: string;
  phoneNumber?: string;
  turnstileToken?: string;  // ADD THIS
}

export interface LoginData {
  email: string;
  password: string;
  rememberMe?: boolean;
  turnstileToken?: string;  // ADD THIS
}
```

### 8. Update Auth Actions

**File**: `app/actions/auth-nextauth.ts`

```typescript
export async function loginUserAction(
  email: string,
  password: string,
  rememberMe: boolean = false,
  turnstileToken?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await signIn('credentials', {
      email,
      password,
      rememberMe,
      turnstileToken,
      redirect: false,
    });

    return { success: true };
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case 'CredentialsSignin':
          return { success: false, error: 'Invalid email or password' };
        default:
          return { success: false, error: 'Something went wrong' };
      }
    }
    throw error;
  }
}
```

**File**: `app/actions/auth.ts`

```typescript
export async function registerUser(data: RegisterData): Promise<ApiResponse<{ user: User; message: string }>> {
  try {
    const response = await apiClient<{ user: User; message: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data), // includes turnstileToken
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

### 9. Update NextAuth Configuration

**File**: `auth.config.ts`

```typescript
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  rememberMe: z.coerce.boolean().optional().default(false),
  turnstileToken: z.string().optional(),  // ADD THIS
});

export default {
  providers: [
    Credentials({
      id: "credentials",
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        rememberMe: { label: "Remember Me", type: "checkbox" },
        turnstileToken: { label: "Turnstile Token", type: "text" },  // ADD THIS
      },
      async authorize(credentials) {
        // Validate
        const validatedFields = loginSchema.safeParse(credentials);
        if (!validatedFields.success) {
          return null;
        }

        const { email, password, turnstileToken } = validatedFields.data;

        // Call backend with turnstile token
        const response = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, turnstileToken }),
        });

        // ... rest of authorization logic
      },
    }),
  ],
  // ... rest of config
};
```

## Widget Configuration Options

### Appearance Modes

**`interaction-only` (Recommended)**:
- Invisible by default
- Only shows challenge if user looks suspicious
- Best UX for most cases
- **Use for**: Login, Register, Checkout

**`always`**:
- Always visible
- User sees widget immediately
- More intrusive but clearer
- **Use for**: High-security actions (rare)

**`execute`**:
- Completely invisible
- Challenges in background
- **Use for**: Page protection (not form-specific)

### Theme Options

**`auto` (Recommended)**:
- Matches system preference
- Light mode for light theme
- Dark mode for dark theme

**`light`** / **`dark`**:
- Force specific theme
- Use if your site has fixed theme

### Size Options

**`normal`**: Standard size (default)  
**`compact`**: Smaller, for tight spaces

## Styling

**File**: `app/globals.css`

```css
/* Turnstile Widget Container */
.turnstile-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  margin: 1rem 0;
}

/* Center the widget */
.turnstile-container > div {
  display: flex;
  justify-content: center;
}

/* Error message */
.turnstile-container .error {
  color: #dc2626;
  font-size: 0.875rem;
  margin-top: 0.25rem;
}

/* Responsive adjustments */
@media (max-width: 640px) {
  .turnstile-container {
    margin: 0.75rem 0;
  }
}
```

## Error Handling

### User-Facing Messages

```typescript
const TURNSTILE_ERRORS = {
  required: 'Please complete the verification',
  failed: 'Verification failed. Please try again.',
  expired: 'Verification expired. Please verify again.',
  network: 'Connection error. Please check your internet and try again.',
};
```

### Logging Strategy

```typescript
// Success
console.log('[Turnstile] Widget loaded successfully');
console.log('[Turnstile] Verification complete:', token.substring(0, 20));

// Failure
console.error('[Turnstile] Failed to load widget');
console.warn('[Turnstile] Verification failed');
console.warn('[Turnstile] Verification expired');
```

## Testing Strategy

### Manual Testing Checklist

**Widget Loading**:
- [ ] Widget appears on login page
- [ ] Widget appears on register page
- [ ] Widget respects theme (auto/light/dark)
- [ ] Widget is responsive on mobile

**Interaction**:
- [ ] Legitimate user: no challenge shown (interaction-only mode)
- [ ] Challenge appears when needed
- [ ] Challenge can be completed successfully
- [ ] Token is generated after completion

**Form Submission**:
- [ ] Cannot submit without completing widget
- [ ] Form validates turnstile token
- [ ] Backend receives token correctly
- [ ] Success message shown on valid submission

**Error Cases**:
- [ ] Widget fails to load → graceful error
- [ ] Verification fails → clear message + retry
- [ ] Verification expires → can re-verify
- [ ] Backend rejects token → form error + widget reset

**Token Reuse**:
- [ ] Submit form → error → widget resets
- [ ] Cannot reuse same token twice
- [ ] New challenge required after error

### Browser Compatibility

- ✓ Chrome/Edge (Chromium)
- ✓ Firefox
- ✓ Safari
- ✓ Mobile browsers (iOS Safari, Chrome Mobile)

### Testing Environments

**Development**:
- Domain: `localhost`, `127.0.0.1`
- Actual Turnstile keys (get from Cloudflare dashboard)
- Test with real widget

**Production**:
- Domain: Actual production domain
- Production keys
- Monitor verification rates

## Performance Considerations

- **Script Size**: ~20KB (minified + gzipped)
- **Load Time**: Lazy loaded, doesn't block render
- **Challenge Time**: 0ms (invisible) to 5s (interactive)
- **API Latency**: Backend verification adds ~100-300ms

## Accessibility

- ✓ Keyboard navigable
- ✓ Screen reader friendly
- ✓ WCAG 2.1 AA compliant
- ✓ High contrast mode support

## Security Best Practices

1. **Never Trust Client**: Always verify on backend
2. **Single-Use Tokens**: Reset widget after errors
3. **Action Validation**: Use specific action names
4. **Hostname Check**: Backend validates origin
5. **HTTPS Only**: Turnstile requires HTTPS in production

## Deployment Checklist

### Frontend

- [ ] Add `NEXT_PUBLIC_TURNSTILE_SITE_KEY` to Vercel/production env
- [ ] Register production domain in Cloudflare dashboard
- [ ] Test widget loads on production domain
- [ ] Verify theme matches site design
- [ ] Test mobile responsiveness
- [ ] Monitor widget load errors

### Configuration

```bash
# Production Environment Variables
NEXT_PUBLIC_TURNSTILE_SITE_KEY=0x4AAAAAAxxxxxxxxxx
```

### Cloudflare Dashboard Setup

1. Go to https://dash.cloudflare.com/?to=/:account/turnstile
2. Create new widget
3. Add domains:
   - Development: `localhost`, `127.0.0.1`
   - Production: `yourdomain.com`, `www.yourdomain.com`
4. Select mode: `Managed` (recommended)
5. Copy site key → frontend env
6. Copy secret key → backend env

## Rollback Plan

If Turnstile causes issues:

1. **Quick Disable**: Remove `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
2. **Code Handles**: Hook returns empty token, backend skips verification
3. **Graceful Degradation**: Forms still work with backend validations

## Future Enhancements

1. **Analytics**: Track verification completion rates
2. **A/B Testing**: Measure impact on conversion
3. **Custom Styling**: Match brand colors
4. **Multiple Languages**: Localize challenge text
5. **Advanced Challenges**: Adjust difficulty per action

## Troubleshooting

### Widget Doesn't Appear

- Check `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set
- Check script loaded (Network tab)
- Check domain registered in Cloudflare dashboard
- Check browser console for errors

### Token Always Empty

- Widget might not be rendered yet
- Check `isReady` state from hook
- Ensure user completed challenge

### Backend Rejects Token

- Token might be expired (5min TTL)
- Token might be reused (single-use)
- Hostname mismatch (localhost vs 127.0.0.1)
- Secret key mismatch

## References

- [Cloudflare Turnstile Documentation](https://developers.cloudflare.com/turnstile/)
- [Turnstile Implementation Prompt](https://developers.cloudflare.com/turnstile/spin/prompt.md)
- [Client-Side Rendering](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/)
- [Migration from reCAPTCHA](https://developers.cloudflare.com/turnstile/migration/)
- Backend Spec: `ibd-backend/specs/019-cloudflare-turnstile-integration.md`
