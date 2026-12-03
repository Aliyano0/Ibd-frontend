"use server";

import type { User } from "@/types/api";
import { thrownFields } from "@/lib/errors";
import { cookies } from "next/headers";

/**
 * Complete Google OAuth sign-in by reading temporary OAuth cookies
 * and creating a NextAuth session
 */
export async function completeGoogleOAuth(): Promise<{
  success: boolean;
  error?: string;
  accessToken?: string;
  refreshToken?: string;
  user?: Partial<User>;
}> {
  try {
    const cookieStore = await cookies();

    // Read temporary OAuth cookies set by backend
    const accessToken = cookieStore.get("oauth_temp_accessToken")?.value;
    const refreshToken = cookieStore.get("oauth_temp_refreshToken")?.value;
    const userJson = cookieStore.get("oauth_temp_user")?.value;

    if (!accessToken || !refreshToken || !userJson) {
      return {
        success: false,
        error: "OAuth tokens not found. Please try signing in again.",
      };
    }

    let user;
    try {
      user = JSON.parse(userJson);
    } catch {
      return {
        success: false,
        error: "Invalid user data received from OAuth provider.",
      };
    }

    // Return the data so the client can handle NextAuth sign-in
    // We can't directly call signIn here with arbitrary tokens
    return {
      success: true,
      accessToken,
      refreshToken,
      user,
    };
  } catch (error) {
    console.error("[Google OAuth] Error completing OAuth:", error);
    return {
      success: false,
      error: thrownFields(error).message || "Failed to complete Google sign-in",
    };
  }
}

/**
 * Clear temporary OAuth cookies after successful sign-in
 */
export async function clearOAuthCookies(): Promise<void> {
  const cookieStore = await cookies();

  // Delete temporary OAuth cookies
  cookieStore.delete("oauth_temp_accessToken");
  cookieStore.delete("oauth_temp_refreshToken");
  cookieStore.delete("oauth_temp_user");
}
