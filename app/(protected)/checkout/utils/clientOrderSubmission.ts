/**
 * Client-side order submission for guest checkout
 * This runs in the browser so cookies (including CSRF token) are automatically sent
 */

import type { ApiResponse, Order, CreateOrderData } from '@/types/api';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

/**
 * Submit order from client side (for guest checkout)
 * Browser automatically includes cookies, including XSRF-TOKEN
 */
export async function submitGuestOrder(
  data: CreateOrderData,
  csrfToken: string
): Promise<ApiResponse<Order>> {
  try {
    const response = await fetch(`${API_URL}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-XSRF-TOKEN': csrfToken,
      },
      credentials: 'include', // Include cookies
      body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        message: result.message || 'Failed to place order',
        error: {
          code: result.error?.code || 'UNKNOWN_ERROR',
          details: result.error?.details,
        },
        data: undefined,
      };
    }

    return {
      success: true,
      message: result.message,
      data: result.data,
    };
  } catch (error: unknown) {
    const err = error as Error;
    return {
      success: false,
      message: 'Network error occurred',
      error: {
        code: 'NETWORK_ERROR',
        details: err.message,
      },
      data: undefined,
    };
  }
}
