"use server";

import { thrownFields } from "@/lib/errors";
import { auth } from "@/auth";
import type { ApiResponse, User, LoginData } from "@/types/api";
import {
  loginUserAction,
  logoutUserAction,
  registerUser as registerUserNextAuth,
  verifyEmail as verifyEmailNextAuth,
  resendVerificationEmail as resendVerificationEmailNextAuth,
  requestPasswordReset as requestPasswordResetNextAuth,
  resetPassword as resetPasswordNextAuth,
  changePassword as changePasswordNextAuth,
  logoutAllDevices as logoutAllDevicesNextAuth,
  deleteAccount as deleteAccountNextAuth,
} from "./auth-nextauth";
import { backendFetch } from "@/lib/backend-fetch";

/**
 * Get current authenticated user using NextAuth
 */
export async function getCurrentUser(): Promise<ApiResponse<User>> {
  try {
    const session = await auth();

    if (!session || !session.user) {
      return {
        success: false,
        message: "Not authenticated",
        data: undefined,
      };
    }

    // Map NextAuth session to User type
    const user: User = {
      id: session.user.id!,
      email: session.user.email!,
      fullName: session.user.name || "",
      phoneNumber: null,
      role: session.user.role as "USER" | "ADMIN" | "MODERATOR",
      emailVerified: !!session.user.emailVerified,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return {
      success: true,
      message: "User retrieved successfully",
      data: user,
    };
  } catch (error) {
    return {
      success: false,
      message: thrownFields(error).message || "Failed to get user data",
      data: undefined,
    };
  }
}

/**
 * Login user with email and password
 */
export async function loginUser(
  data: LoginData,
): Promise<ApiResponse<{ user: User; message: string }>> {
  try {
    const result = await loginUserAction(data.email, data.password, data.rememberMe || false);

    if (!result.success) {
      return {
        success: false,
        message: result.error || "Login failed",
        data: undefined,
      };
    }

    // Get the current user after successful login
    const userResponse = await getCurrentUser();

    if (!userResponse.success || !userResponse.data) {
      return {
        success: false,
        message: "Login successful but failed to retrieve user data",
        data: undefined,
      };
    }

    return {
      success: true,
      message: "Login successful",
      data: {
        user: userResponse.data,
        message: "Login successful",
      },
    };
  } catch (error) {
    return {
      success: false,
      message: thrownFields(error).message || "Login failed",
      data: undefined,
    };
  }
}

/**
 * Logout user
 */
export async function logoutUser(): Promise<ApiResponse<{ message: string }>> {
  const result = await logoutUserAction();
  return {
    success: result.success,
    message: result.success ? "Logged out successfully" : "Logout failed",
  };
}

/**
 * Check if email is available for registration
 * Used in guest checkout to prevent email conflicts at order submission
 */
export async function checkEmailAvailability(email: string): Promise<
  ApiResponse<{
    available: boolean;
    message?: string;
  }>
> {
  try {
    const response = await backendFetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/check-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        message: data.message || "Failed to check email availability",
        data: { available: false },
      };
    }

    return {
      success: true,
      message: data.message,
      data: {
        available: data.available,
        message: data.message,
      },
    };
  } catch (error) {
    console.error("[Auth] Email availability check failed:", error);
    return {
      success: false,
      message: "Network error while checking email",
      data: { available: false },
    };
  }
}

// Re-export other functions
export const registerUser = registerUserNextAuth;
export const verifyEmail = verifyEmailNextAuth;
export const resendVerificationEmail = resendVerificationEmailNextAuth;
export const requestPasswordReset = requestPasswordResetNextAuth;
export const resetPassword = resetPasswordNextAuth;
export const changePassword = changePasswordNextAuth;
export const logoutAllDevices = logoutAllDevicesNextAuth;
export const deleteAccount = deleteAccountNextAuth;
