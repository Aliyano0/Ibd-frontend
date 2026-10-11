"use client";

import { useSession as useNextAuthSession } from "next-auth/react";

/**
 * Custom hook to access the current session
 * Wraps NextAuth's useSession for easier access
 */
export function useSession() {
  const { data: session, status, update } = useNextAuthSession();

  return {
    session,
    user: session?.user,
    status,
    isLoading: status === "loading",
    isAuthenticated: status === "authenticated",
    isUnauthenticated: status === "unauthenticated",
    update,
  };
}

/**
 * Custom hook to get current user data
 */
export function useUser() {
  const { user, status } = useSession();

  return {
    user,
    isLoading: status === "loading",
    isAuthenticated: !!user,
  };
}

/**
 * Custom hook to check if user is admin
 */
export function useIsAdmin() {
  const { user } = useUser();
  return user?.role === "ADMIN";
}

/**
 * Admin or moderator — may open the admin area (spec 045 Phase 6 / backend spec 048)
 */
export function useIsStaff() {
  const { user } = useUser();
  return user?.role === "ADMIN" || user?.role === "MODERATOR";
}

/**
 * Custom hook to get access token
 * Useful for API calls that need the token
 */
export function useAccessToken() {
  const { session } = useSession();
  return session?.accessToken;
}
