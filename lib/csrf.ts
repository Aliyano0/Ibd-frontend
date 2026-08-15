/**
 * Client-side CSRF token handling
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export interface CSRFTokenResponse {
  success: boolean;
  csrfToken: string;
  csrfSignature: string;
}

/**
 * Fetch CSRF token for guest checkout
 * This must be called from the client side as it sets cookies
 */
export async function fetchCSRFToken(): Promise<{ token: string; signature: string } | null> {
  try {
    const response = await fetch(`${API_URL}/csrf-token`, {
      method: 'GET',
      credentials: 'include', // Important: include cookies
    });

    if (!response.ok) {
      console.error('[CSRF] Failed to fetch token:', response.status);
      return null;
    }

    const data: CSRFTokenResponse = await response.json();

    // Store signature in sessionStorage for server actions to access
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('csrf-signature', data.csrfSignature);
    }

    return {
      token: data.csrfToken,
      signature: data.csrfSignature
    };
  } catch (error) {
    console.error('[CSRF] Error fetching token:', error);
    return null;
  }
}

/**
 * Get CSRF token from cookie (client-side only)
 */
export function getCSRFTokenFromCookie(): string | null {
  if (typeof document === 'undefined') return null;

  const name = 'XSRF-TOKEN=';
  const cookies = document.cookie.split(';');

  for (let cookie of cookies) {
    cookie = cookie.trim();
    if (cookie.startsWith(name)) {
      return cookie.substring(name.length);
    }
  }

  return null;
}
