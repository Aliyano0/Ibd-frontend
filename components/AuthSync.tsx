'use client';

import { useEffect } from 'react';
import { useUserStore } from '@/store/userStore';
import { getCurrentUser } from '@/app/actions/auth';

/**
 * AuthSync Component
 *
 * Automatically syncs the Zustand store's isLoggedIn state with the actual
 * authentication status from the backend. This ensures the UI always reflects
 * the true authentication state.
 *
 * Usage: Place this component in the root layout to run on every page load.
 */
export function AuthSync() {
  const { login, logout, updateFromApiUser, isHydrated } = useUserStore();

  useEffect(() => {
    // Wait for Zustand to hydrate from localStorage before checking auth
    if (!isHydrated) return;

    async function syncAuthState() {
      try {
        const result = await getCurrentUser();

        if (result.success && result.data) {
          // User is authenticated, update Zustand with profile data
          updateFromApiUser(result.data);
          login();
        } else {
          // User is not authenticated, update Zustand
          logout();
        }
      } catch (error) {
        // On error, assume not logged in
        logout();
      }
    }

    syncAuthState();
  }, [isHydrated, login, logout, updateFromApiUser]);

  // This component doesn't render anything
  return null;
}
