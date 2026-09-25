/**
 * Client-side CSRF token handling
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

/**
 * Audit F3 (spec 041 §7.3) — the CSRF pair is memory-only.
 *
 * This module used to write the signature to `sessionStorage`, where any script on
 * the origin could read it for the lifetime of the tab. That signature is the HMAC
 * that makes the guest CSRF pair valid, so a single XSS (including one delivered by
 * any third-party script) could harvest a live pair and forge guest actions. With
 * XPay's SDK now running on /checkout, the value of an XSS foothold on this page
 * went up, so the JS-readable copy goes away.
 *
 * Nothing ever read the key — every consumer already holds the pair in React state
 * (`CheckoutClient`) or a ref (`useDraftOrder`) and passes it to the server action
 * as an argument. A grep for `csrf-signature` returns only this file, so no
 * in-memory module accessor is needed; if a non-React caller ever appears it must
 * use such an accessor, never persistent storage.
 *
 * The stale key is purged on load so browsers that saw the old code stop carrying a
 * harvestable copy across reloads. The httpOnly `XSRF-SIGNATURE` cookie for the
 * same-domain double-submit flow is untouched — F3 is about the JS-readable copy.
 */
const LEGACY_CSRF_STORAGE_KEY = 'csrf-signature';

if (typeof window !== 'undefined') {
  try {
    sessionStorage.removeItem(LEGACY_CSRF_STORAGE_KEY);
  } catch {
    // sessionStorage can throw when storage is disabled or partitioned; purging is
    // best-effort and must never break checkout.
  }
}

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

    // Returned in memory only — no sessionStorage write (audit F3). The caller keeps
    // the pair in React state; a reload simply re-fetches.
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
