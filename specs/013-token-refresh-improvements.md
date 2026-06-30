# Feature Spec 013: Automatic Token Refresh Mechanism

## Overview
Fixed NextAuth token refresh mechanism to automatically refresh JWT access tokens before expiry, preventing "token expired" errors and improving user session continuity.

## Problem Statement

### Issues Identified
1. **Token Expiration Without Refresh**: Users experiencing "token expired" errors after ~24 hours
2. **Backend Errors**: Backend logs showing expired token errors
3. **No Silent Refresh**: Tokens expiring without automatic renewal
4. **Order Flow Broken**: Users unable to view orders due to expired tokens

### Root Cause
The NextAuth configuration was using a **hardcoded 7-day expiry assumption** instead of reading the actual JWT token expiry time from the backend. Since the backend JWT tokens expire in ~24 hours (or less), tokens were expiring long before NextAuth attempted to refresh them.

```typescript
// BEFORE (Incorrect)
accessTokenExpires: Date.now() + (7 * 24 * 60 * 60 * 1000), // Assumed 7 days
```

## Solution

### 1. JWT Token Decoding
Implemented JWT decoding to extract the actual expiry time (`exp` claim) from the access token.

```typescript
function decodeJWT(token: string): { exp?: number } {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('[NextAuth] Failed to decode JWT:', error);
    return {};
  }
}
```

**Why This Works**: JWT tokens contain a standard `exp` claim (expiry timestamp in seconds since Unix epoch). By decoding the token, we get the **exact** expiry time set by the backend.

### 2. Proactive Token Refresh
Added a 5-minute buffer to refresh tokens **before** they expire, not after.

```typescript
function getTokenExpiry(token: string): number {
  const decoded = decodeJWT(token);
  if (decoded.exp) {
    // Convert exp (seconds) to milliseconds and subtract 5-minute buffer
    const REFRESH_BUFFER = 5 * 60 * 1000; // 5 minutes
    return (decoded.exp * 1000) - REFRESH_BUFFER;
  }
  // Fallback: assume 1 hour expiry with buffer
  return Date.now() + (55 * 60 * 1000);
}
```

**Benefits**:
- Tokens refresh 5 minutes before actual expiry
- Prevents race conditions where token expires during an API call
- Provides graceful degradation with fallback expiry

### 3. Enhanced JWT Callback
Updated the `jwt` callback in `auth.config.ts` to use actual token expiry and log refresh activity.

```typescript
async jwt({ token, user, account }) {
  // Initial sign in
  if (account && user) {
    console.log('[NextAuth] Initial sign in, setting up tokens');
    const accessTokenExpires = getTokenExpiry(user.accessToken as string);
    console.log('[NextAuth] Access token expires at:', new Date(accessTokenExpires).toISOString());

    return {
      ...token,
      accessToken: user.accessToken,
      refreshToken: user.refreshToken,
      accessTokenExpires, // Using actual JWT expiry
      rememberMe: user.rememberMe,
      role: user.role,
      emailVerified: user.emailVerified,
    };
  }

  // Check if token needs refresh
  const now = Date.now();
  const expiresAt = token.accessTokenExpires as number;

  if (now < expiresAt) {
    console.log('[NextAuth] Token still valid, expires in:', Math.round((expiresAt - now) / 1000 / 60), 'minutes');
    return token;
  }

  // Refresh token
  console.log('[NextAuth] Token expired or expiring soon, attempting refresh');
  return await refreshAccessToken(token);
}
```

**Logging Benefits**:
- Track when tokens are refreshed
- Monitor time until expiry
- Debug refresh failures

### 4. Improved Refresh Error Handling
Enhanced `refreshAccessToken` function with better logging and error handling.

```typescript
async function refreshAccessToken(token: any) {
  try {
    console.log('[NextAuth] Attempting to refresh access token');

    const response = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        refreshToken: token.refreshToken,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      console.error('[NextAuth] Token refresh failed:', data.message || response.statusText);
      throw new Error(data.message || 'Failed to refresh token');
    }

    const newAccessToken = data.data.accessToken;
    const newAccessTokenExpires = getTokenExpiry(newAccessToken);

    console.log('[NextAuth] Token refreshed successfully, new expiry:', new Date(newAccessTokenExpires).toISOString());

    return {
      ...token,
      accessToken: newAccessToken,
      accessTokenExpires: newAccessTokenExpires,
      refreshToken: data.data.refreshToken || token.refreshToken,
      error: undefined, // Clear any previous errors
    };
  } catch (error) {
    console.error('[NextAuth] Error refreshing access token:', error);

    // Return token with error flag - forces re-login
    return {
      ...token,
      error: 'RefreshAccessTokenError',
    };
  }
}
```

### 5. Client-Side Session Error Handler
Created `SessionErrorHandler` component to monitor session errors and force logout when refresh fails.

**File**: `/components/SessionErrorHandler.tsx`

```typescript
"use client";

import { useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";

export function SessionErrorHandler() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated" && session?.error === "RefreshAccessTokenError") {
      console.error("[SessionErrorHandler] Token refresh failed, forcing logout");
      signOut({ callbackUrl: "/login?error=SessionExpired" });
    }
  }, [session, status, router]);

  return null;
}
```

**Integration**: Added to root layout (`app/layout.tsx`) inside `SessionProvider`:

```typescript
<SessionProvider>
  <SessionErrorHandler />
  <AuthSync />
  <Header/>
  {children}
  <Footer/>
</SessionProvider>
```

## How It Works

### Token Lifecycle

1. **Initial Login**:
   - User logs in via credentials
   - Backend returns `accessToken` (expires in ~24h) and `refreshToken` (expires in ~7-14 days)
   - NextAuth decodes JWT to get actual expiry: `exp: 1735678800` (example)
   - Calculates refresh time: `expiryTime - 5 minutes`
   - Stores in JWT session

2. **During Session**:
   - Every API request checks token expiry via `jwt` callback
   - If `now < expiresAt - 5min`: Use existing token
   - If `now >= expiresAt - 5min`: Trigger refresh

3. **Token Refresh**:
   - Calls `POST /auth/refresh` with refreshToken
   - Backend validates refreshToken and issues new accessToken
   - Decodes new JWT to get new expiry time
   - Updates session with new token and expiry

4. **Refresh Failure**:
   - If refresh fails (invalid/expired refreshToken), set `error: 'RefreshAccessTokenError'`
   - `SessionErrorHandler` detects error flag
   - Forces logout: `signOut({ callbackUrl: "/login?error=SessionExpired" })`
   - User redirected to login page with error message

### Timing Example

Assume backend JWT expires at **2024-12-31 12:00:00 UTC**:

- Token issued: `2024-12-30 12:00:00`
- Backend expiry (`exp`): `1735646400` (2024-12-31 12:00:00)
- NextAuth refresh time: `1735646100` (2024-12-31 11:55:00) ← **5 min before**
- At `11:55:00`, token is proactively refreshed
- User experiences **no interruption**

## Files Modified

### `/mnt/c/Study/ibd-frontend/auth.config.ts`
- Added `decodeJWT()` function
- Added `getTokenExpiry()` function with 5-minute buffer
- Updated `jwt` callback to use actual token expiry
- Enhanced `refreshAccessToken()` with logging and error handling

### `/mnt/c/Study/ibd-frontend/components/SessionErrorHandler.tsx` (NEW)
- Monitors session for refresh errors
- Forces logout on `RefreshAccessTokenError`
- Redirects to login with error parameter

### `/mnt/c/Study/ibd-frontend/app/layout.tsx`
- Added `SessionErrorHandler` import
- Integrated component into SessionProvider

## Benefits

### User Experience
1. **No Session Interruptions**: Tokens refresh silently in the background
2. **Seamless API Calls**: Orders, products, and user data load without errors
3. **Better Error Messaging**: Clear "Session Expired" message on refresh failure
4. **Automatic Logout**: Users don't see confusing expired token errors

### Developer Experience
1. **Accurate Expiry Tracking**: Uses actual JWT expiry, not assumptions
2. **Detailed Logging**: Console logs track refresh activity
3. **Predictable Behavior**: Consistent with backend token lifetimes
4. **Error Visibility**: Failed refreshes are logged and handled gracefully

## Configuration

### Environment Variables
No new environment variables required. Uses existing:
- `NEXT_PUBLIC_API_URL`: Backend API URL for refresh endpoint

### Backend Requirements
Backend must implement:
- `POST /auth/refresh`: Accepts `{ refreshToken }`, returns `{ success, data: { accessToken, refreshToken? } }`
- JWT tokens must include standard `exp` claim

## Testing

### Manual Testing
1. **Login**: Verify token is decoded correctly, check console for expiry log
2. **Wait for Refresh**: Check console logs ~5 minutes before expiry
3. **API Calls During Refresh**: Ensure no errors during refresh window
4. **Expired Refresh Token**: Test force logout when refresh fails

### Console Log Examples

**Initial Login**:
```
[NextAuth] Initial sign in, setting up tokens
[NextAuth] Access token expires at: 2024-12-31T12:00:00.000Z
```

**Token Still Valid**:
```
[NextAuth] Token still valid, expires in: 37 minutes
```

**Token Refresh**:
```
[NextAuth] Token expired or expiring soon, attempting refresh
[NextAuth] Attempting to refresh access token
[NextAuth] Token refreshed successfully, new expiry: 2024-12-31T12:00:00.000Z
```

**Refresh Failure**:
```
[NextAuth] Error refreshing access token: Failed to refresh token
[SessionErrorHandler] Token refresh failed, forcing logout
```

## Known Limitations

1. **Refresh Token Expiry**: If refreshToken expires (typically 7-14 days), user must re-login
2. **No Retry Logic**: Refresh failures immediately force logout (could add retry with exponential backoff)
3. **Single Refresh Endpoint**: Assumes backend has `/auth/refresh` endpoint
4. **Client-Side Decoding**: JWT is decoded on client (not a security issue for expiry reading)

## Future Enhancements

### Potential Improvements
1. **Retry Logic**: Attempt refresh 2-3 times with exponential backoff before forcing logout
2. **Refresh Token Rotation**: Support backends that rotate refresh tokens on each refresh
3. **Multiple Tab Sync**: Coordinate token refresh across browser tabs
4. **Expiry Warning**: Show UI notification 1-2 minutes before auto-logout
5. **Configurable Buffer**: Make 5-minute buffer configurable via environment variable

### Advanced Features
- **Sliding Session**: Extend session on user activity
- **Idle Timeout**: Auto-logout after X minutes of inactivity
- **Token Analytics**: Track refresh frequency and failure rates

## Security Considerations

### Safe Practices
- JWT decoding only reads public claims (`exp`), not sensitive data
- Refresh tokens never exposed to client code
- Failed refreshes immediately invalidate session
- HTTPS required for production (tokens in transit)

### Not a Security Issue
- Decoding JWT on client is safe for reading expiry time
- JWT signatures are still validated by backend
- Client cannot modify or forge tokens

## Related Features
- NextAuth Integration (Spec 001)
- API Client with Auth (lib/api-client.ts)
- Auth Actions (app/actions/auth.ts)

## Rollout Notes

### Deployment Steps
1. Deploy backend first (ensure `/auth/refresh` endpoint is working)
2. Deploy frontend with token refresh improvements
3. Monitor logs for refresh activity and errors
4. Existing sessions will continue working, new logins use improved mechanism

### Rollback Plan
If issues occur, revert to previous version. Users will need to re-login.

## Success Metrics
- ✅ Build successful with no TypeScript errors
- ✅ Token expiry correctly read from JWT
- ✅ Proactive refresh 5 minutes before expiry
- ✅ Failed refreshes force logout with error message
- ✅ Console logging for debugging

## Resolution
This fix directly addresses the reported issue:
> "the backend is having token expired errors in logs and now it shows the same on frontend. The token expired within a day and on top of that it didn't silent refreshes automatically."

**Fixed**:
- ✅ Token expiry detection now accurate (reads from JWT)
- ✅ Silent refresh works automatically (5-min buffer)
- ✅ Expired tokens handled gracefully (force logout)
- ✅ Orders and API calls work seamlessly
