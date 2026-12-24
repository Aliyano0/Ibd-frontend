"use server";

import { signIn, signOut } from "@/auth";
import { AuthError, CredentialsSignin } from "next-auth";
import { apiClient } from "@/lib/api-client";
import { handleApiError, thrownFields } from "@/lib/errors";
import type { ApiResponse, User, RegisterData } from "@/types/api";

/**
 * Login user with NextAuth.
 *
 * Spec 050 §2: a rate-limited login returns the wait time so the form can show
 * "try again in X minutes" instead of "invalid email or password". The backend's
 * 429 is carried out of `authorize` as a `CredentialsSignin` code.
 */
export async function loginUserAction(
  email: string,
  password: string,
  rememberMe: boolean = false,
): Promise<{ success: boolean; error?: string; retryAfter?: number }> {
  try {
    await signIn("credentials", {
      email,
      password,
      rememberMe,
      redirect: false,
    });

    return { success: true };
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin") {
        const code = (error as CredentialsSignin).code;
        if (code?.startsWith("rate_limit_")) {
          const seconds = Number(code.slice("rate_limit_".length));
          return {
            success: false,
            error: "Too many sign-in attempts.",
            ...(Number.isFinite(seconds) && seconds > 0 ? { retryAfter: seconds } : {}),
          };
        }
        if (code === "email_not_verified") {
          return { success: false, error: "Please verify your email before signing in." };
        }
        return { success: false, error: "Invalid email or password" };
      }
      return { success: false, error: "Something went wrong" };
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
export async function registerUser(
  data: RegisterData,
): Promise<ApiResponse<{ user: User; message: string }>> {
  try {
    const response = await apiClient<{ user: User; message: string }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });

    return response;
  } catch (error) {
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
    const response = await apiClient<{ message: string }>("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ token }),
    });

    return response;
  } catch (error) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message || "Email verification failed",
      error: errorResponse.error,
      data: undefined,
    };
  }
}

/**
 * Resend verification email
 */
export async function resendVerificationEmail(
  email: string,
): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>("/auth/resend-verification", {
      method: "POST",
      body: JSON.stringify({ email }),
    });

    return response;
  } catch (error) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message || "Failed to resend verification email",
      error: errorResponse.error,
      data: undefined,
    };
  }
}

/**
 * Request password reset
 */
export async function requestPasswordReset(
  email: string,
): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });

    return response;
  } catch (error) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message || "Failed to send password reset email",
      error: errorResponse.error,
      data: undefined,
    };
  }
}

/**
 * Reset password with token
 */
export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, password: newPassword }),
    });

    return response;
  } catch (error) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message || "Password reset failed",
      error: errorResponse.error,
      data: undefined,
    };
  }
}

/**
 * Change password for authenticated user
 */
export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>("/auth/change-password", {
      method: "POST",
      requireAuth: true,
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    return response;
  } catch (error) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message || "Failed to change password",
      error: errorResponse.error,
      data: undefined,
    };
  }
}

/**
 * Logout from all devices
 */
export async function logoutAllDevices(): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>("/auth/logout-all", {
      method: "POST",
      requireAuth: true,
    });

    // Also sign out from current session
    await signOut({ redirect: false });

    return response;
  } catch (error) {
    return {
      success: false,
      message: thrownFields(error).message || "Failed to logout from all devices",
    };
  }
}

/**
 * Delete user account (soft delete)
 */
export async function deleteAccount(password?: string): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>("/auth/account", {
      method: "DELETE",
      requireAuth: true,
      body: password ? JSON.stringify({ password }) : undefined,
    });

    return response;
  } catch (error) {
    return {
      success: false,
      message: thrownFields(error).message || "Failed to delete account",
    };
  }
}
