'use server';

import { signIn, signOut } from '@/auth';
import { AuthError } from 'next-auth';
import { apiClient } from '@/lib/api-client';
import { handleApiError } from '@/lib/errors';
import type {
  ApiResponse,
  User,
  RegisterData,
} from '@/types/api';

/**
 * Login user with NextAuth
 */
export async function loginUserAction(
  email: string,
  password: string,
  rememberMe: boolean = false,
  recaptchaToken?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await signIn('credentials', {
      email,
      password,
      rememberMe,
      recaptchaToken,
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

/**
 * Logout user with NextAuth
 */
export async function logoutUserAction(): Promise<{ success: boolean }> {
  await signOut({ redirect: false });
  return { success: true };
}

/**
 * Register a new user
 * This still uses the backend API directly as NextAuth doesn't handle registration
 */
export async function registerUser(data: RegisterData): Promise<ApiResponse<{ user: User; message: string }>> {
  try {
    const response = await apiClient<{ user: User; message: string }>('/auth/register', {
      method: 'POST',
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

/**
 * Verify user email with token
 */
export async function verifyEmail(token: string): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Email verification failed',
    };
  }
}

/**
 * Resend verification email
 */
export async function resendVerificationEmail(email: string): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to resend verification email',
    };
  }
}

/**
 * Request password reset
 */
export async function requestPasswordReset(email: string): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to send password reset email',
    };
  }
}

/**
 * Reset password with token
 */
export async function resetPassword(token: string, newPassword: string): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password: newPassword }),
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Password reset failed',
    };
  }
}

/**
 * Change password for authenticated user
 */
export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>('/auth/change-password', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to change password',
    };
  }
}

/**
 * Logout from all devices
 */
export async function logoutAllDevices(): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>('/auth/logout-all', {
      method: 'POST',
      requireAuth: true,
    });

    // Also sign out from current session
    await signOut({ redirect: false });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to logout from all devices',
    };
  }
}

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
