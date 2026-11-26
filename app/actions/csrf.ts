"use server";

/**
 * CSRF server action (Spec 039 — receipt upload / re-upload).
 *
 * The deployment target (Hugging Face Space free tier) does not pass custom
 * headers on browser→backend requests, so the backend may not be called
 * directly from the client. The CSRF pair is therefore fetched SERVER-side
 * here (GET /csrf-token returns both values in the response body) and handed
 * to the caller, which passes it into the receipt server actions — those
 * attach it as request headers on the server, where headers DO pass.
 * The backend's `optionalCsrfProtection` validates the pair from the
 * `X-XSRF-TOKEN` / `X-XSRF-SIGNATURE` headers (server-to-server path), so no
 * cookies are needed.
 */

import { backendFetch } from "@/lib/backend-fetch";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

export interface CSRFTokenPair {
  token: string;
  signature: string;
}

/**
 * Fetch a fresh CSRF token + signature pair from the backend (server-side).
 * Returns null when the backend is unreachable or the response is malformed.
 */
export async function getCSRFTokenPair(): Promise<CSRFTokenPair | null> {
  try {
    const response = await backendFetch(`${API_URL}/csrf-token`, {
      method: "GET",
      cache: "no-store",
    });

    if (!response.ok) return null;

    const data = (await response.json()) as {
      csrfToken?: string;
      csrfSignature?: string;
    };

    if (!data?.csrfToken || !data?.csrfSignature) return null;

    return { token: data.csrfToken, signature: data.csrfSignature };
  } catch {
    return null;
  }
}
