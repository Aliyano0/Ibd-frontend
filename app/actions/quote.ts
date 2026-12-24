"use server";

import { authWithToken } from "@/auth";
import { apiClient } from "@/lib/api-client";
import { handleApiError } from "@/lib/errors";
import type { ApiResponse } from "@/types/api";
import type { BasketQuote, QuoteRequest } from "@/types/quote";

/**
 * Price the basket on the server: `POST /orders/quote` (frontend spec 054 FE 4b).
 *
 * No order, no stock taken, and a promo code is never counted as used. A signed-in customer's token is sent so the
 * backend can apply that customer's own promo-code limit (the order checks it too); a guest, or a session that has
 * ended, is quoted as a guest rather than failing the price check. Quotes are rate limited (300 per 15 minutes per
 * address, and 10 wrong promo codes), so the caller debounces.
 */
export async function quoteBasket(
  request: QuoteRequest,
): Promise<ApiResponse<{ quote: BasketQuote }>> {
  try {
    const session = await authWithToken();
    const signedIn = !!session?.accessToken && !session.error;

    return await apiClient<{ quote: BasketQuote }>("/orders/quote", {
      method: "POST",
      requireAuth: signedIn,
      body: JSON.stringify({
        items: request.items,
        kits: request.kits ?? [],
        ...(request.promoCode ? { promoCode: request.promoCode } : {}),
        ...(request.shippingMethodId ? { shippingMethodId: request.shippingMethodId } : {}),
        ...(request.destination ? { destination: request.destination } : {}),
      }),
    });
  } catch (error: unknown) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: undefined,
    };
  }
}
