"use server";

/**
 * Payment server actions (Spec 023/039 — Bank Transfer)
 * All bank-transfer endpoints are handled here per the project rule:
 * "All the backend APIs must be handled in Next.js Server Actions."
 */

import { auth, authWithToken } from "@/auth";
import { apiClient } from "@/lib/api-client";
import { handleApiError, parseRetryAfterHeader, thrownFields } from "@/lib/errors";
import type {
  ApiResponse,
  PaymentAccountsResponse,
  ReceiptUploadResponse,
  ReceiptReUploadResponse,
  ReceiptThumbnailResponse,
  XpayConfigResponse,
  XpayIntentResponse,
  XpayMethod,
  XpayStatusResponse,
} from "@/types/api";
import { backendFetch } from "@/lib/backend-fetch";

// ─── Bank / Wallet Details ─────────────────────────────────────────────

/**
 * Get bank/wallet account details for the checkout payment step.
 * Public endpoint (backend caches 1h) — account numbers are never hardcoded client-side.
 */
export async function getPaymentAccounts(): Promise<ApiResponse<PaymentAccountsResponse>> {
  try {
    return await apiClient<PaymentAccountsResponse>("/payment/bank-details", {
      requireAuth: false,
    });
  } catch (error) {
    console.error("[SERVER ACTION] getPaymentAccounts error:", error);
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: undefined,
    };
  }
}

// ─── Receipt Upload ────────────────────────────────────────────────────

/**
 * Pre-upload a payment receipt BEFORE order placement (guests allowed).
 * Forwards the multipart payload to POST /api/payment/receipts and returns
 * the opaque receiptToken that must be attached to the order.
 *
 * Auth is optional — an authenticated session token is attached when present,
 * guests upload anonymously. For guests the backend's `optionalCsrfProtection`
 * enforces the CSRF pair, which is forwarded as headers (the same pattern as
 * guest order placement / draft saving) because the server-side fetch does not
 * share the browser's cookie jar.
 */
export async function uploadPaymentReceipt(
  file: File,
  honeypot: string = "",
  csrfToken?: string | null,
  csrfSignature?: string | null,
): Promise<ApiResponse<ReceiptUploadResponse>> {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

  try {
    const formData = new FormData();
    formData.append("receipt", file);
    formData.append("_honeypot", honeypot);

    const headers: Record<string, string> = {};

    // Attach session token when available (guests upload without auth)
    const session = await authWithToken();
    if (session?.accessToken) {
      headers["Authorization"] = `Bearer ${session.accessToken}`;
    } else if (csrfToken && csrfSignature) {
      // Guest upload — CSRF pair forwarded as headers (required by the backend)
      headers["X-XSRF-TOKEN"] = csrfToken;
      headers["X-XSRF-SIGNATURE"] = csrfSignature;
    }

    const response = await backendFetch(`${API_URL}/payment/receipts`, {
      method: "POST",
      body: formData,
      headers,
    });

    // Parse defensively — the 429 rate-limit body (and some proxy errors) are not
    // JSON. Reading as text first means a raw SyntaxError can never surface in the
    // upload UI, and lets us map 429 → RATE_LIMIT_EXCEEDED with a retry window.
    const rawBody = await response.text();
    let data: ApiResponse<ReceiptUploadResponse> | null = null;
    if (rawBody) {
      try {
        data = JSON.parse(rawBody);
      } catch {
        data = null;
      }
    }

    if (!response.ok) {
      if (response.status === 429) {
        const retryAfter =
          parseRetryAfterHeader(response.headers.get("retry-after")) ??
          (data?.error?.details as { retryAfter?: number } | undefined)?.retryAfter;

        return {
          success: false,
          message: data?.message || "Too many receipt uploads. Please try again later.",
          error: {
            code: "RATE_LIMIT_EXCEEDED",
            details: retryAfter !== undefined ? { retryAfter } : undefined,
          },
        };
      }

      return {
        success: false,
        message: data?.message || "Failed to upload receipt. Please try again.",
        error: {
          code: data?.error?.code || "UPLOAD_FAILED",
          details: data?.error?.details,
        },
      };
    }

    if (!data) {
      return {
        success: false,
        message: "The server returned an unexpected response. Please try again.",
        error: { code: "UPLOAD_FAILED" },
      };
    }

    return data;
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
 * Re-upload a receipt after a payment rejection.
 * POST /api/orders/:orderId/receipt — ownership via JWT (authenticated) or
 * guestEmail match (guests), mirroring the track-order trust model.
 * Guests must also forward the CSRF pair as headers (optionalCsrfProtection).
 */
export async function reUploadOrderReceipt(
  orderId: string,
  receiptToken: string,
  guestEmail?: string,
  csrfToken?: string | null,
  csrfSignature?: string | null,
): Promise<ApiResponse<ReceiptReUploadResponse>> {
  try {
    const session = await auth();
    const isGuest = !session?.user;

    const headers: Record<string, string> = {};
    if (isGuest && csrfToken && csrfSignature) {
      headers["X-XSRF-TOKEN"] = csrfToken;
      headers["X-XSRF-SIGNATURE"] = csrfSignature;
    }

    return await apiClient<ReceiptReUploadResponse>(`/orders/${orderId}/receipt`, {
      method: "POST",
      requireAuth: !isGuest,
      body: JSON.stringify({
        receiptToken,
        ...(isGuest && guestEmail ? { guestEmail } : {}),
        _honeypot: "",
      }),
      headers,
    });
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
 * Get a short-TTL signed URL for the customer's own receipt preview.
 * GET /api/orders/:orderId/receipt/thumbnail — backend verifies ownership
 * (JWT or guest email); the signed URL is never cached client-side.
 */
export async function getReceiptThumbnail(
  orderId: string,
  guestEmail?: string,
): Promise<ApiResponse<ReceiptThumbnailResponse>> {
  try {
    const session = await auth();
    const isGuest = !session?.user;

    const query = new URLSearchParams();
    if (isGuest && guestEmail) query.append("guestEmail", guestEmail);

    const endpoint = `/orders/${orderId}/receipt/thumbnail${query.toString() ? `?${query.toString()}` : ""}`;

    return await apiClient<ReceiptThumbnailResponse>(endpoint, {
      requireAuth: !isGuest,
    });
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

// ─── XPay Embedded Gateway (Spec 041) ──────────────────────────────────
//
// Four actions, all server-side so no gateway call or credential ever happens in
// the browser (project rule: all backend APIs go through server actions):
//
//   getXpayConfig          — publishable config; the single gate for the option
//   createXpayIntent       — the ONLY request that starts a payment
//   getXpayStatus          — outcome by PaymentIntent (in-memory id)
//   getOrderPaymentStatus  — outcome by ORDER; survives a refresh (A5/C1)
//
// The last one is not redundant with the third: the PaymentIntent id only ever
// lived in React memory, so after a reload it is gone and the order is the only
// key the customer still has.

/**
 * SDK method values the backend accepts (its `xpayCreateIntentSchema` enum).
 * Kept as a runtime list so we can reject a bad value before spending a gateway
 * round-trip on a 400.
 */
const XPAY_METHODS: readonly XpayMethod[] = [
  "card",
  "jazzcash",
  "easypaisa",
  "googlepay",
  "bnpl",
  "rtp",
  "dqr",
];

/**
 * Auth for an XPay request: the session token when signed in, otherwise the guest
 * CSRF pair (the backend guards `/payments/xpay/intent` with
 * `optionalCsrfProtection`). The server-side fetch does not share the browser
 * cookie jar, so the pair travels as headers — the same pattern as
 * `uploadPaymentReceipt` / guest order placement.
 */
async function xpayRequestHeaders(
  csrfToken?: string | null,
  csrfSignature?: string | null,
): Promise<{ isGuest: boolean; headers: Record<string, string> }> {
  const session = await auth();
  const isGuest = !session?.user;

  const headers: Record<string, string> = {};
  if (isGuest && csrfToken && csrfSignature) {
    headers["X-XSRF-TOKEN"] = csrfToken;
    headers["X-XSRF-SIGNATURE"] = csrfSignature;
  }

  return { isGuest, headers };
}

/**
 * Collapse a thrown error into the `ApiResponse` failure shape.
 *
 * The panel needs three things a plain message cannot carry: the machine `code`
 * (to choose curated copy and decide definitive vs indeterminate), and
 * `details.retryAfter` (D4 countdown) / `details.reference` (D2 support line).
 */
function xpayFailure(error: unknown): ApiResponse<never> {
  const errorResponse = handleApiError(error);
  const details = errorResponse.error?.details as Record<string, unknown> | undefined;

  return {
    success: false,
    message: errorResponse.message,
    error: {
      code: errorResponse.error?.code,
      details,
      reference: typeof details?.reference === "string" ? details.reference : undefined,
    },
    data: undefined,
  };
}

/**
 * Publishable XPay configuration (spec 041 §5.3).
 *
 * The single gate for showing the online option. Deliberately fail-safe: a failed
 * call returns `success: false` and `PaymentStep` hides the option, because COD and
 * Bank Transfer must keep working even if this endpoint is down.
 *
 * `cache: 'no-store'` on purpose. The backend already caches this for ~60 s via
 * `Cache-Control: private, max-age=60`, and that cache is the one that gets
 * invalidated when `XPAY_ENABLED` is flipped during an incident. Letting Next's
 * data cache hold a second, longer-lived copy could keep showing shoppers a dead
 * payment option after the kill switch was thrown (§8.2, B5).
 */
export async function getXpayConfig(): Promise<ApiResponse<XpayConfigResponse>> {
  try {
    return await apiClient<XpayConfigResponse>("/payments/xpay/config", {
      requireAuth: false,
      cache: "no-store",
    });
  } catch (error) {
    return xpayFailure(error);
  }
}

/**
 * Which online payment methods are switched on, to name them in the homepage "Pay online, safely" section
 * (spec 047; the section itself is shown by NEXT_PUBLIC_ENABLE_SECURE_PAYMENTS).
 *
 * Same endpoint as `getXpayConfig`, but cached (5 minutes unless told otherwise) so statically generated pages stay
 * static. The footer, which is on every page, asks for a day and a tag (spec 055 §19).
 * That is fine for a marketing section: checkout itself always asks `getXpayConfig` (no cache), so a kill switch
 * still takes effect there immediately. Any failure returns `null` and the section falls back to naming cards and JazzCash.
 */
export async function getXpayAvailability(
  revalidate = 300,
  tags: string[] = [],
): Promise<Pick<XpayConfigResponse, "enabled" | "unavailable" | "methods"> | null> {
  try {
    const res = await apiClient<XpayConfigResponse>("/payments/xpay/config", {
      requireAuth: false,
      next: { revalidate, ...(tags.length > 0 ? { tags } : {}) },
    });
    if (!res.success || !res.data) return null;
    const { enabled, unavailable, methods } = res.data;
    return { enabled, unavailable, methods };
  } catch {
    return null;
  }
}

/**
 * Create a PaymentIntent for an order (spec 041 §5.1).
 *
 * This is the only request that starts a payment and it runs on the explicit Pay
 * Now click — *after* the element has mounted. That ordering is deliberate (§3.2):
 * a `js.xstak.com` CDN failure therefore happens before any gateway call, so an
 * outage costs zero orphaned PaymentIntents.
 *
 * `clientSecret` / `encryptionKey` go back to the caller (the panel passes them to
 * `confirmPayment`) but are never logged and never stored — the caller keeps them
 * in React memory for the lifetime of one attempt (§7.5). The backend also holds a
 * per-order intent lock, so a double-click or a second tab gets
 * `INTENT_IN_PROGRESS` instead of two intents.
 */
export async function createXpayIntent(input: {
  orderId: string;
  paymentMethod: XpayMethod;
  /** Guests only — must accompany `guestEmail` (the backend's proof pair) */
  orderNumber?: string;
  /** Guests only */
  guestEmail?: string;
  csrfToken?: string | null;
  csrfSignature?: string | null;
  _honeypot?: string;
}): Promise<ApiResponse<XpayIntentResponse>> {
  try {
    // Reject an unsupported method locally rather than spending a gateway
    // round-trip to be told so (and before any intent can be created).
    if (!XPAY_METHODS.includes(input.paymentMethod)) {
      return {
        success: false,
        message: "That payment method is not supported.",
        error: { code: "UNSUPPORTED_PAYMENT_METHOD" },
        data: undefined,
      };
    }

    const { isGuest, headers } = await xpayRequestHeaders(input.csrfToken, input.csrfSignature);

    // Guests are authorised by the (email, orderNumber) pair. Sending only one is a
    // client bug — the backend rejects it, so catch it here.
    if (isGuest && (!input.guestEmail || !input.orderNumber)) {
      return {
        success: false,
        message: "We could not verify this order. Please refresh the page and try again.",
        error: { code: "UNAUTHORIZED" },
        data: undefined,
      };
    }

    return await apiClient<XpayIntentResponse>("/payments/xpay/intent", {
      method: "POST",
      requireAuth: !isGuest,
      headers,
      cache: "no-store",
      body: JSON.stringify({
        orderId: input.orderId,
        paymentMethod: input.paymentMethod,
        ...(isGuest && { guestEmail: input.guestEmail, orderNumber: input.orderNumber }),
        _honeypot: input._honeypot ?? "",
      }),
    });
  } catch (error) {
    // Log the machine code only. The thrown error can quote the request body, which
    // carries the customer's email, and the backend already logs the full detail
    // server-side with a request id (§7.5 / F2 discipline).
    console.error("[SERVER ACTION] createXpayIntent failed", {
      code: thrownFields(error).code ?? "UNKNOWN",
    });
    return xpayFailure(error);
  }
}

/**
 * Payment outcome by PaymentIntent (spec 041 §5.2).
 *
 * `cache: 'no-store'` is a correctness requirement, not an optimisation: payment
 * state must never come from a fetch cache, or a cached `PENDING` could outlive the
 * `PAID` a webhook already recorded.
 *
 * `refresh: true` asks the backend to query XPay directly. The panel uses it
 * sparingly — once at ~20 s into polling (§4.5) — because it is the only branch
 * that spends a gateway call, and it is breaker-guarded server-side.
 */
export async function getXpayStatus(input: {
  paymentIntentId: string;
  guestEmail?: string;
  refresh?: boolean;
}): Promise<ApiResponse<XpayStatusResponse>> {
  try {
    const { isGuest, headers } = await xpayRequestHeaders();

    const query = new URLSearchParams();
    if (isGuest && input.guestEmail) query.append("guestEmail", input.guestEmail);
    if (input.refresh) query.append("refresh", "1");
    const qs = query.toString();

    return await apiClient<XpayStatusResponse>(
      `/payments/xpay/${encodeURIComponent(input.paymentIntentId)}/status${qs ? `?${qs}` : ""}`,
      { requireAuth: !isGuest, headers, cache: "no-store" },
    );
  } catch (error) {
    // 403/404 land here as codes; the panel maps them to curated copy, so the
    // backend's wording never reaches the customer.
    console.error("[SERVER ACTION] getXpayStatus failed", {
      code: thrownFields(error).code ?? "UNKNOWN",
    });
    return xpayFailure(error);
  }
}

/**
 * Payment outcome by **order** (spec 041 §5.2b / A5/C1) — the recovery path.
 *
 * Not redundant with `getXpayStatus`: the PaymentIntent id only ever lived in React
 * memory (§7.6), so a refresh loses it and the order is the only key the customer
 * still has. Keyed by `orderId`, the panel can always answer "what happened to my
 * payment?" and offer **Resume payment**.
 *
 * The reply carries the two affordances that decide what the panel may offer:
 * `hasLiveAttempt` (an attempt is still settling → "Check again") and `canRetry`
 * (another attempt is allowed and likely to succeed → "Try payment again").
 *
 * Guests prove with the same pair as intent creation — `guestEmail` **and**
 * `orderNumber` (§5.2b/§9.4). This route is the stricter of the two precisely because
 * the order id is the identifier that travels (URLs, support mail); `getXpayStatus`
 * above takes the email alone because the PI id it is addressed by never left the tab.
 */
export async function getOrderPaymentStatus(input: {
  orderId: string;
  /** Guests only — must accompany `guestEmail` (the backend answers 422 otherwise) */
  orderNumber?: string;
  guestEmail?: string;
  refresh?: boolean;
}): Promise<ApiResponse<XpayStatusResponse>> {
  try {
    const { isGuest, headers } = await xpayRequestHeaders();

    // Guests are authorised by the (email, orderNumber) pair here. Sending only one is a
    // client bug the backend rejects with 422 — caught locally so the panel gets a code it
    // can classify instead of spending a request to be told the same thing.
    if (isGuest && (!input.guestEmail || !input.orderNumber)) {
      return {
        success: false,
        message: "We could not verify this order. Please refresh the page and try again.",
        error: { code: "UNAUTHORIZED" },
        data: undefined,
      };
    }

    const query = new URLSearchParams();
    if (isGuest && input.guestEmail) query.append("guestEmail", input.guestEmail);
    if (isGuest && input.orderNumber) query.append("orderNumber", input.orderNumber);
    if (input.refresh) query.append("refresh", "1");
    const qs = query.toString();

    return await apiClient<XpayStatusResponse>(
      `/payments/xpay/order/${encodeURIComponent(input.orderId)}/status${qs ? `?${qs}` : ""}`,
      { requireAuth: !isGuest, headers, cache: "no-store" },
    );
  } catch (error) {
    console.error("[SERVER ACTION] getOrderPaymentStatus failed", {
      code: thrownFields(error).code ?? "UNKNOWN",
    });
    return xpayFailure(error);
  }
}
