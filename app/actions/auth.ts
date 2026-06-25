'use server';

import { apiClient, setAuthCookies, clearAuthCookies, getRefreshToken } from '@/lib/api-client';
import { handleApiError, type ErrorResponse } from '@/lib/errors';
import type {
  ApiResponse,
  User,
  LoginData,
  LoginResponse,
  RegisterData,
} from '@/types/api';

/**
 * Register a new user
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
 * Login user and set authentication cookies
 */
export async function loginUser(data: LoginData): Promise<ApiResponse<LoginResponse>> {
  try {
    const response = await apiClient<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    if (response.success && response.data) {
      // Store tokens in HTTP-only cookies
      await setAuthCookies(response.data.accessToken, response.data.refreshToken);
    }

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
 * Logout user and clear authentication cookies
 */
export async function logoutUser(): Promise<ApiResponse<{ message: string }>> {
  try {
    const refreshToken = await getRefreshToken();

    if (refreshToken) {
      await apiClient('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });
    }

    await clearAuthCookies();

    return {
      success: true,
      message: 'Logged out successfully',
    };
  } catch (error: any) {
    // Clear cookies even if API call fails
    await clearAuthCookies();

    return {
      success: true,
      message: 'Logged out successfully',
    };
  }
}

/**
 * Logout user from all devices
 */
export async function logoutAllDevices(): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>('/auth/logout-all', {
      method: 'POST',
      requireAuth: true,
    });

    await clearAuthCookies();

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to logout from all devices',
    };
  }
}

/**
 * Get current authenticated user
 */
export async function getCurrentUser(): Promise<ApiResponse<User>> {
  try {
    const response = await apiClient<User>('/auth/me', {
      requireAuth: true,
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to get user data',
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
      body: JSON.stringify({ token, newPassword }),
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
