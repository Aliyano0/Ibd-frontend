'use client';

import { useRouter } from 'next/navigation';
import { logoutUser } from '@/app/actions/auth';
import { useUserStore } from '@/store/userStore';

/**
 * Custom hook for handling logout
 * Clears both backend cookies and Zustand store
 */
export function useLogout() {
  const router = useRouter();
  const { logout: logoutStore } = useUserStore();

  async function handleLogout() {
    try {
      // Clear backend authentication
      await logoutUser();

      // Clear Zustand store
      logoutStore();

      // Redirect to home
      router.push('/');
      router.refresh();
    } catch (error) {
      console.error('Logout error:', error);
      // Even on error, clear local state
      logoutStore();
      router.push('/');
      router.refresh();
    }
  }

  return handleLogout;
}
