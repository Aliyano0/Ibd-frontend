# 001 - NextAuth v5 (Auth.js) Integration

## Overview

Integration of NextAuth v5 (Auth.js) for authentication management in the IBD frontend application. This replaces direct API-based authentication with a robust session management system that works seamlessly with the existing JWT-based backend.

## Decision Context

### Why NextAuth v5?

Initially considered better-auth, but identified architectural mismatch:
- **better-auth** requires its own database and user management
- **NextAuth v5** supports external authentication backends via Credentials provider
- NextAuth allows frontend to remain stateless while backend handles user data

### Alternative Considered

- **Option 1**: Keep existing direct API calls
- **Option 2**: Implement better-auth (rejected - needs own DB)
- **Option 3**: NextAuth v5 (selected - works with existing backend)

## Configuration

### Session Management

| Parameter | Duration | Purpose |
|-----------|----------|---------|
| Access Token | 7 days | Primary authentication token |
| Refresh Token | 14 days | Token refresh without re-login |
| Remember Me | 30 days | Extended session for returning users |

### Features

- ✅ Silent token refresh for seamless UX
- ✅ Automatic token expiry management
- ✅ Remember me functionality
- ✅ Callback URL support (redirect to previous page after login)
- ✅ Route protection via Next.js 16 proxy.ts
- ✅ TypeScript type safety with custom type augmentation

### Cookie Configuration

```typescript
sessionToken: {
  name: `ibd.session-token`,
  options: {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production'
  }
}
```

## Architecture

### File Structure

```
ibd-frontend/
├── auth.config.ts              # NextAuth configuration
├── auth.ts                     # Core NextAuth export
├── proxy.ts                    # Route protection middleware
├── app/
│   ├── actions/
│   │   └── auth-nextauth.ts    # Server actions for auth operations
│   ├── api/
│   │   └── auth/
│   │       └── [...nextauth]/
│   │           └── route.ts    # NextAuth API handlers
│   ├── layout.tsx              # Root layout with SessionProvider
│   └── login/
│       └── page.tsx            # Login page with callback support
├── components/
│   └── SessionProvider.tsx     # Client-side session provider
├── lib/
│   └── hooks/
│       └── useAuth.ts          # Custom authentication hooks
└── types/
    └── next-auth.d.ts          # TypeScript type augmentation
```

## Implementation Details

### 1. Authentication Flow

```
User Login
    ↓
LoginForm calls loginUserAction()
    ↓
signIn() with credentials
    ↓
auth.config.ts authorize() calls backend /auth/login
    ↓
Backend validates & returns user + tokens
    ↓
JWT callback stores tokens with expiry
    ↓
Session callback populates session object
    ↓
User redirected to callbackUrl or home
```

### 2. Token Refresh Flow

```
API Request
    ↓
Check access token expiry in JWT callback
    ↓
If expired: Call refreshAccessToken()
    ↓
POST /auth/refresh with refresh token
    ↓
Backend returns new access token
    ↓
Update JWT with new token & expiry
    ↓
Continue with request
```

### 3. Route Protection

**Protected Routes:**
- `/user/*` - User dashboard and profile
- `/cart` - Shopping cart
- `/checkout` - Checkout process
- `/admin/*` - Admin panel (requires ADMIN role)

**Auth Routes (redirect if logged in):**
- `/login`
- `/register`

Implementation in `proxy.ts:11-42`

### 4. Backend Integration

**API Endpoints Used:**
- `POST /api/v1/auth/login` - User authentication
- `POST /api/v1/auth/refresh` - Token refresh

**Backend Response Format:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "string",
      "email": "string",
      "fullName": "string",
      "role": "USER|ADMIN",
      "emailVerified": "boolean"
    },
    "accessToken": "string",
    "refreshToken": "string"
  }
}
```

## Key Components

### auth.config.ts

Credentials provider configuration with custom authorize logic:
- Validates email/password using Zod schema
- Calls backend login API
- Returns user object with tokens
- Handles token refresh in JWT callback
- Manages session population

### Custom Hooks (lib/hooks/useAuth.ts)

```typescript
useSession()      // Full session access
useUser()         // Current user object
useIsAdmin()      // Admin role check
useAccessToken()  // JWT access token
```

### Server Actions (app/actions/auth-nextauth.ts)

```typescript
loginUserAction(email, password, rememberMe)
logoutUserAction()
resendVerificationEmail(email)
```

## Type Safety

Extended NextAuth types to include custom fields:

```typescript
// Session
interface Session {
  user: {
    id: string;
    role: string;
    emailVerified: Date | null;
  } & DefaultSession["user"];
  accessToken: string;
  error?: string;
}

// JWT
interface JWT {
  accessToken: string;
  refreshToken: string;
  accessTokenExpires: number;
  refreshTokenExpires: number;
  rememberMe: boolean;
  role: string;
  emailVerified: Date | null;
  error?: string;
}
```

## Security Considerations

1. **HTTPOnly Cookies**: Session tokens stored in httpOnly cookies, inaccessible to JavaScript
2. **Secure Flag**: Enabled in production for HTTPS-only transmission
3. **SameSite**: Set to 'lax' to prevent CSRF attacks
4. **Token Expiry**: Automatic expiry and refresh management
5. **Role-Based Access**: Admin routes protected by role check
6. **No Token Exposure**: Access tokens never sent to client-side code directly

## Usage Examples

### Server Components

```typescript
import { auth } from '@/auth';

export default async function Page() {
  const session = await auth();

  if (!session) {
    redirect('/login');
  }

  return <div>Welcome {session.user.name}</div>;
}
```

### Client Components

```typescript
'use client';
import { useSession, useIsAdmin } from '@/lib/hooks/useAuth';

export default function Component() {
  const { user, isAuthenticated, isLoading } = useSession();
  const isAdmin = useIsAdmin();

  if (isLoading) return <Spinner />;
  if (!isAuthenticated) return <LoginPrompt />;

  return (
    <div>
      <p>Welcome {user?.name}</p>
      {isAdmin && <AdminPanel />}
    </div>
  );
}
```

### API Routes

```typescript
import { auth } from '@/auth';

export async function GET() {
  const session = await auth();

  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Use session.accessToken for backend API calls
  const response = await fetch(`${API_URL}/protected-resource`, {
    headers: {
      'Authorization': `Bearer ${session.accessToken}`
    }
  });

  return Response.json(await response.json());
}
```

## Testing Checklist

- [ ] Login with valid credentials
- [ ] Login with invalid credentials
- [ ] Remember me functionality (30-day session)
- [ ] Token refresh after 7 days
- [ ] Logout functionality
- [ ] Protected route access (logged out)
- [ ] Protected route access (logged in)
- [ ] Admin route access (non-admin user)
- [ ] Admin route access (admin user)
- [ ] Callback URL redirect after login
- [ ] Email verification flow
- [ ] Session persistence across page reloads

## Migration Notes

### Breaking Changes from Previous Auth

1. **Session Access**: Changed from `useAuth()` hook to NextAuth `useSession()`
2. **Server Actions**: New `loginUserAction()` replaces direct API calls
3. **Token Storage**: Moved from localStorage to httpOnly cookies
4. **Route Protection**: Moved from `middleware.ts` to `proxy.ts` (Next.js 16)

### Compatibility

- ✅ Works with existing backend JWT API
- ✅ No database changes required
- ✅ No backend modifications needed
- ✅ Maintains existing user roles and permissions

## Future Enhancements

1. OAuth providers (Google, GitHub) integration
2. Two-factor authentication (2FA)
3. Session activity monitoring
4. Device management
5. Magic link authentication
6. Passwordless login options

## References

- NextAuth v5 Documentation: https://authjs.dev
- Credentials Provider: https://authjs.dev/getting-started/authentication/credentials
- JWT Session Strategy: https://authjs.dev/concepts/session-strategies#jwt
- Next.js 16 Proxy: https://nextjs.org/docs/app/api-reference/file-conventions/proxy

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2026-06-27 | Initial NextAuth v5 integration |
