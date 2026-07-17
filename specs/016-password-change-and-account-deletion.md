# 016 - Password Change and Account Deletion

**Feature**: User Profile Settings - Password Change & Account Deletion
**Date**: 2026-07-17
**Status**: Implemented

## Overview

Implementation of two critical user account management features on the `/user` profile settings page:
1. **Change Password**: Allows users to update their password with proper validation
2. **Delete Account**: Enables users to permanently delete their account with soft delete pattern

Both features include comprehensive validation, error handling, loading states, and user feedback.

---

## 1. Change Password Feature

### Frontend Implementation

**File**: `/mnt/c/Study/ibd-frontend/app/user/ProfileClient.tsx`

#### State Management
```typescript
const [passwordForm, setPasswordForm] = useState({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
});
const [passwordChanging, setPasswordChanging] = useState(false);
const [passwordError, setPasswordError] = useState('');
const [passwordSuccess, setPasswordSuccess] = useState(false);
```

#### Handler Function (Lines 979-1025)
```typescript
const handlePasswordChange = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  setPasswordError('');
  setPasswordSuccess(false);

  // Validation
  if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
    setPasswordError('All fields are required');
    return;
  }

  if (passwordForm.newPassword.length < 8) {
    setPasswordError('New password must be at least 8 characters');
    return;
  }

  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    setPasswordError('New passwords do not match');
    return;
  }

  if (passwordForm.currentPassword === passwordForm.newPassword) {
    setPasswordError('New password must be different from current password');
    return;
  }

  setPasswordChanging(true);

  try {
    const { changePassword } = await import('@/app/actions/auth');
    const result = await changePassword(passwordForm.currentPassword, passwordForm.newPassword);

    if (!result.success) {
      setPasswordError(result.message || 'Failed to change password');
      return;
    }

    // Success
    setPasswordSuccess(true);
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setTimeout(() => setPasswordSuccess(false), 3000);
  } catch (error) {
    setPasswordError('An error occurred. Please try again.');
  } finally {
    setPasswordChanging(false);
  }
};
```

#### UI Features
- Controlled form inputs with proper state management
- Real-time error and success feedback
- Loading state with spinner during submission
- Disabled inputs during processing
- Auto-clearing success message after 3 seconds
- Form reset on successful password change

#### Validation Rules
1. All fields required (current password, new password, confirm password)
2. New password minimum 8 characters
3. New password and confirm password must match
4. New password must be different from current password
5. Current password verification on backend

### Backend Implementation

Backend endpoint already existed at `/api/v1/auth/change-password` (POST) with proper password verification and bcrypt hashing.

**Authentication**: Required (uses `authenticate` middleware)

---

## 2. Delete Account Feature

### Frontend Implementation

**File**: `/mnt/c/Study/ibd-frontend/app/user/ProfileClient.tsx`

#### State Management
```typescript
const [showDeleteDialog, setShowDeleteDialog] = useState(false);
const [deletePassword, setDeletePassword] = useState('');
const [deleting, setDeleting] = useState(false);
const [deleteError, setDeleteError] = useState('');
```

#### Handler Function (Lines 1027-1056)
```typescript
const handleDeleteAccount = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  setDeleteError('');

  // For non-OAuth users, password is required
  const isOAuthUser = profile.googleId;
  if (!isOAuthUser && !deletePassword) {
    setDeleteError('Password is required to delete your account');
    return;
  }

  setDeleting(true);

  try {
    const { deleteAccount } = await import('@/app/actions/auth');
    const result = await deleteAccount(isOAuthUser ? undefined : deletePassword);

    if (!result.success) {
      setDeleteError(result.message || 'Failed to delete account');
      return;
    }

    // Success - logout and redirect
    await logout();
  } catch (error) {
    setDeleteError('An error occurred. Please try again.');
  } finally {
    setDeleting(false);
  }
};
```

#### UI Features (Lines 1242-1310)
- Modal confirmation dialog with backdrop blur
- Conditional password input (only for non-OAuth users)
- Error feedback within dialog
- Cancel and Delete action buttons
- Loading state with spinner
- Disabled inputs during deletion
- Auto-logout and redirect on success
- Dialog state cleanup on cancel

### Backend Implementation

#### Service Layer
**File**: `/mnt/c/Study/ibd-backend/src/services/auth.service.ts`

```typescript
/**
 * Delete user account (soft delete)
 * Sets isActive to false to preserve order history and data integrity
 */
export const deleteAccount = async (userId: string, password?: string) => {
  // Get user
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      orders: true,
    },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  // If user has a password (not OAuth), verify it
  if (user.password && password) {
    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Password is incorrect');
    }
  } else if (user.password && !password) {
    throw new BadRequestError('Password is required to delete your account');
  }

  // Soft delete: set isActive to false
  await prisma.user.update({
    where: { id: userId },
    data: { isActive: false },
  });

  // Invalidate all user sessions
  await prisma.session.deleteMany({
    where: { userId },
  });

  return {
    message: 'Account deleted successfully',
    ordersCount: user.orders.length,
  };
};
```

#### Controller Layer
**File**: `/mnt/c/Study/ibd-backend/src/controllers/auth.controller.ts`

```typescript
/**
 * DELETE /api/v1/auth/account
 * Delete user account (soft delete)
 */
export const deleteAccount = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { password } = req.body;
    const result = await authService.deleteAccount(userId, password);
    sendSuccess(res, null, result.message);
  } catch (error) {
    next(error);
  }
};
```

#### Route Configuration
**File**: `/mnt/c/Study/ibd-backend/src/routes/auth.routes.ts`

```typescript
// Delete account (soft delete)
router.delete('/account', authenticate, authController.deleteAccount);
```

#### Frontend Action
**File**: `/mnt/c/Study/ibd-frontend/app/actions/auth-nextauth.ts`

```typescript
/**
 * Delete user account (soft delete)
 */
export async function deleteAccount(
  password?: string
): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>('/auth/account', {
      method: 'DELETE',
      requireAuth: true,
      body: password ? JSON.stringify({ password }) : undefined,
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to delete account',
    };
  }
}
```

---

## API Documentation

### Change Password

**Endpoint**: `POST /api/v1/auth/change-password`
**Authentication**: Required (Bearer Token)

**Request Body**:
```json
{
  "currentPassword": "string (required)",
  "newPassword": "string (required, min 8 chars)"
}
```

**Success Response** (200):
```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

**Error Responses**:
- `400 Bad Request`: Validation error
- `401 Unauthorized`: Current password incorrect
- `401 Unauthorized`: No authentication token

### Delete Account

**Endpoint**: `DELETE /api/v1/auth/account`
**Authentication**: Required (Bearer Token)

**Request Body** (for non-OAuth users):
```json
{
  "password": "string (required for password-based accounts)"
}
```

**Success Response** (200):
```json
{
  "success": true,
  "message": "Account deleted successfully"
}
```

**Error Responses**:
- `400 Bad Request`: Password required for non-OAuth users
- `401 Unauthorized`: Password incorrect
- `401 Unauthorized`: No authentication token
- `404 Not Found`: User not found

---

## Security Features

### Password Change
1. **Current Password Verification**: Backend verifies current password before allowing change
2. **Password Strength**: Minimum 8 characters enforced
3. **Password Uniqueness**: New password must differ from current
4. **Session Preservation**: User remains logged in after password change

### Delete Account
1. **Soft Delete Pattern**: Sets `isActive: false` instead of hard delete
2. **Data Preservation**: Order history and related data preserved
3. **Password Verification**: Required for non-OAuth accounts
4. **Session Invalidation**: All user sessions deleted on account deletion
5. **OAuth Exception**: Password not required for Google OAuth users
6. **Confirmation Dialog**: Prevents accidental deletion
7. **Auto-Logout**: User logged out immediately after deletion

---

## Type System Updates

### UserProfile Interface
**File**: `/mnt/c/Study/ibd-frontend/store/userStore.ts`

Added `googleId` field to support OAuth user detection:
```typescript
export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  avatar: string;
  isAdmin: boolean;
  googleId?: string | null; // Added
}
```

### Store Update Function
Updated `updateFromApiUser` to map `googleId`:
```typescript
updateFromApiUser: (apiUser: User) => {
  set({
    profile: {
      name: apiUser.fullName,
      email: apiUser.email,
      phone: apiUser.phoneNumber || "",
      address: "",
      city: "",
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(apiUser.fullName)}&background=1e3a5f&color=fff`,
      isAdmin: apiUser.role === "ADMIN",
      googleId: (apiUser as any).googleId || null, // Added
    },
  });
},
```

---

## User Flow

### Change Password Flow
1. User navigates to `/user` page
2. Clicks "Settings" tab
3. Fills in "Change Password" form:
   - Current Password
   - New Password
   - Confirm New Password
4. Clicks "Update Password" button
5. Frontend validates input
6. Backend verifies current password
7. Backend updates password with bcrypt
8. Success message shown for 3 seconds
9. Form resets

### Delete Account Flow
1. User navigates to `/user` page
2. Clicks "Settings" tab
3. Scrolls to "Danger Zone" section
4. Clicks "Delete Account" button
5. Confirmation dialog appears
6. For non-OAuth users: Enter password
7. For OAuth users: Direct confirmation
8. Clicks "Delete Account" in dialog
9. Backend verifies password (if applicable)
10. Backend sets `isActive: false`
11. Backend invalidates all sessions
12. User logged out automatically
13. Redirected to homepage

---

## Test Cases

### Change Password

#### Valid Cases
1. ✓ Change password with correct current password
2. ✓ Form resets after successful change
3. ✓ Success message displays for 3 seconds
4. ✓ User remains logged in after change

#### Invalid Cases
1. ✓ Empty current password → Error: "All fields are required"
2. ✓ Empty new password → Error: "All fields are required"
3. ✓ Empty confirm password → Error: "All fields are required"
4. ✓ New password < 8 chars → Error: "New password must be at least 8 characters"
5. ✓ Passwords don't match → Error: "New passwords do not match"
6. ✓ New = current password → Error: "New password must be different from current password"
7. ✓ Incorrect current password → Error from backend
8. ✓ Network error → Error: "An error occurred. Please try again."

#### UI States
1. ✓ Loading state shows spinner and disables inputs
2. ✓ Error message displays in red box
3. ✓ Success message displays in green box with checkmark
4. ✓ Button text changes to "Updating..." during submission

### Delete Account

#### Valid Cases
1. ✓ Delete account with correct password (non-OAuth)
2. ✓ Delete account without password (OAuth user)
3. ✓ User logged out after deletion
4. ✓ All sessions invalidated
5. ✓ Account marked as inactive (isActive: false)

#### Invalid Cases
1. ✓ Empty password (non-OAuth) → Error: "Password is required to delete your account"
2. ✓ Incorrect password → Error from backend
3. ✓ Network error → Error: "An error occurred. Please try again."

#### UI States
1. ✓ Dialog opens on button click
2. ✓ Password field shows only for non-OAuth users
3. ✓ Loading state shows spinner and disables inputs
4. ✓ Cancel button closes dialog and clears state
5. ✓ Error message displays in red box within dialog
6. ✓ Button text changes to "Deleting..." during submission
7. ✓ Backdrop blur effect on dialog

---

## Database Schema

No schema changes required. Uses existing `User` model:

```prisma
model User {
  id                  String    @id @default(cuid())
  email               String    @unique
  emailVerified       Boolean   @default(false)
  password            String?
  googleId            String?   @unique
  profilePicture      String?
  fullName            String
  phoneNumber         String?
  role                UserRole  @default(USER)
  isActive            Boolean   @default(true)  // Used for soft delete
  // ... other fields
}
```

---

## Notes

1. **Soft Delete Rationale**: Preserves order history, customer data, and referential integrity
2. **OAuth Handling**: Google OAuth users don't have passwords, so password verification is skipped
3. **Session Management**: All sessions invalidated on deletion to prevent reuse of tokens
4. **User Experience**: Auto-logout and redirect provide clear feedback that deletion succeeded
5. **Error Handling**: Comprehensive error messages for all failure scenarios
6. **Security**: Password verification required for sensitive operations
7. **Responsive Design**: Dialog and forms work on all device sizes

---

## Files Modified

### Frontend
- `/mnt/c/Study/ibd-frontend/app/user/ProfileClient.tsx` (Lines 946-1313)
- `/mnt/c/Study/ibd-frontend/store/userStore.ts` (Lines 8-17, 164)
- `/mnt/c/Study/ibd-frontend/app/actions/auth.ts` (Lines 15, 122)
- `/mnt/c/Study/ibd-frontend/app/actions/auth-nextauth.ts` (New function added)

### Backend
- `/mnt/c/Study/ibd-backend/src/services/auth.service.ts` (New function added)
- `/mnt/c/Study/ibd-backend/src/controllers/auth.controller.ts` (New function added)
- `/mnt/c/Study/ibd-backend/src/routes/auth.routes.ts` (Line 89)

---

## Future Enhancements

1. **Account Recovery**: Add ability to reactivate soft-deleted accounts within X days
2. **Email Confirmation**: Send confirmation email before deletion
3. **Data Export**: Allow users to download their data before deletion (GDPR compliance)
4. **Deletion Reason**: Collect optional feedback on why user is deleting account
5. **Grace Period**: Implement 30-day grace period before permanent deletion
6. **Admin Notification**: Notify admins when accounts are deleted
7. **Password Strength Meter**: Visual indicator of password strength
8. **Password History**: Prevent reuse of last N passwords
