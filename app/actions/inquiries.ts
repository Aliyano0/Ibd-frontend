"use server";

import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import { getCSRFTokenPair } from "@/app/actions/csrf";

/**
 * Bulk-order / school-list inquiry (spec 043 Phase 5, backend spec 045).
 *
 * The browser never talks to the backend: the CSRF pair is fetched here, on the server, and sent as
 * headers (the same route guest checkout and receipt uploads use).
 */

export type InquiryType = "BULK_ORDER" | "SCHOOL_LIST";

export interface InquiryInput {
  type: InquiryType;
  name: string;
  phone: string;
  email?: string;
  message: string;
  quantity?: string;
  deliveryArea?: string;
  /** Honeypot — real visitors never see or fill this. */
  website?: string;
}

export interface InquiryResult {
  success: boolean;
  message: string;
  /** Per-field problems from the server, keyed by field name, ready to show under each input. */
  fieldErrors?: Record<string, string>;
}

const FALLBACK =
  "We could not send your request just now. Please try again, or message us on WhatsApp.";

export async function submitInquiry(input: InquiryInput): Promise<InquiryResult> {
  const csrf = await getCSRFTokenPair();
  if (!csrf) return { success: false, message: FALLBACK };

  try {
    const response = await apiClient<{ id: string }>("/inquiries", {
      method: "POST",
      headers: { "X-XSRF-TOKEN": csrf.token, "X-XSRF-SIGNATURE": csrf.signature },
      body: JSON.stringify({ ...input, source: "bulk-order-page" }),
    });

    return {
      success: true,
      message:
        response.message ||
        "Thank you! We have your request and will reply on WhatsApp or by email.",
    };
  } catch (error) {
    const { message, error: detail } = handleApiError(error);

    if (detail?.code === "VALIDATION_ERROR" && Array.isArray(detail.details)) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of detail.details as Array<{ field?: string; message?: string }>) {
        if (issue.field && issue.message && !fieldErrors[issue.field])
          fieldErrors[issue.field] = issue.message;
      }
      return { success: false, message: "Please check the highlighted fields.", fieldErrors };
    }

    // Rate limit, CSRF and server errors carry a customer-readable message from the backend.
    return { success: false, message: message || FALLBACK };
  }
}
