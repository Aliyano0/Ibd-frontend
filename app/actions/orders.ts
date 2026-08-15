'use server';

import { cookies } from 'next/headers';
import { apiClient } from '@/lib/api-client';
import { handleApiError } from '@/lib/errors';
import type {
  ApiResponse,
  Order,
  CreateOrderData,
  OrderFilters,
  PaginationMeta,
} from '@/types/api';

/**
 * Place a new order from the cart (supports both authenticated and guest checkout)
 */
export async function placeOrder(
  data: CreateOrderData,
  csrfToken?: string | null
): Promise<ApiResponse<Order>> {
  try {
    const headers: Record<string, string> = {};

    // Determine if this is guest checkout based on presence of guest fields
    const isGuestCheckout = !!data.guestEmail;

    // Add CSRF token for guest checkout (if available)
    if (isGuestCheckout && csrfToken) {
      headers['X-XSRF-TOKEN'] = csrfToken;

      // Forward CSRF cookies from the browser to the backend
      const cookieStore = await cookies();
      const xsrfToken = cookieStore.get('XSRF-TOKEN')?.value;
      const xsrfSignature = cookieStore.get('XSRF-SIGNATURE')?.value;

      if (xsrfToken && xsrfSignature) {
        headers['Cookie'] = `XSRF-TOKEN=${xsrfToken}; XSRF-SIGNATURE=${xsrfSignature}`;
        console.log('[Orders] Forwarding CSRF cookies to backend');
      } else {
        console.warn('[Orders] CSRF cookies not found in request');
      }

      console.log('[Orders] Adding CSRF token to headers for guest checkout');
    } else if (isGuestCheckout && !csrfToken) {
      console.error('[Orders] Guest checkout attempted without CSRF token!');
    }

    console.log('[Orders] Placing order', {
      isGuestCheckout,
      hasCSRFToken: !!csrfToken,
      headers: Object.keys(headers)
    });

    const response = await apiClient<Order>('/orders', {
      method: 'POST',
      requireAuth: !isGuestCheckout,  // Require auth for authenticated users, allow guest
      body: JSON.stringify(data),
      headers,
    });

    return response;
  } catch (error: any) {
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
 * Get user's orders with optional filters
 */
export async function getOrders(
  filters: Omit<OrderFilters, 'userId'> = {}
): Promise<ApiResponse<{ orders: Order[]; pagination: PaginationMeta }>> {
  try {
    const queryParams = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, String(value));
      }
    });

    const endpoint = `/orders${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    const response = await apiClient<{ orders: Order[]; pagination: PaginationMeta }>(endpoint, {
      requireAuth: true,
    });

    return response;
  } catch (error: any) {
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
 * Get a single order by ID
 */
export async function getOrderById(orderId: string): Promise<ApiResponse<Order>> {
  try {
    const response = await apiClient<Order>(`/orders/${orderId}`, {
      requireAuth: true,
    });

    return response;
  } catch (error: any) {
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
 * Cancel an order
 */
export async function cancelOrder(
  orderId: string,
  reason?: string
): Promise<ApiResponse<Order>> {
  try {
    const response = await apiClient<Order>(`/orders/${orderId}/cancel`, {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify({ reason }),
    });

    return response;
  } catch (error: any) {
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
 * Download order invoice (returns blob URL)
 */
export async function downloadInvoice(orderId: string): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

    // Note: This would need to be called from client-side with fetch
    // as we need to handle blob download in the browser
    return {
      success: true,
      url: `${API_URL}/orders/${orderId}/invoice`,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to get invoice URL',
    };
  }
}

/**
 * Upload payment proof for an order
 */
export async function uploadPaymentProof(
  orderId: string,
  file: FormData
): Promise<ApiResponse<{ message: string }>> {
  try {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

    // This would need special handling for file upload
    // Typically done from client-side with fetch
    const response = await fetch(`${API_URL}/orders/${orderId}/payment-proof`, {
      method: 'POST',
      body: file,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to upload payment proof');
    }

    return data;
  } catch (error: any) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
    };
  }
}

/**
 * Track guest order by email and order number
 */
export async function trackGuestOrder(
  email: string,
  orderNumber: string
): Promise<ApiResponse<Order>> {
  try {
    const response = await apiClient<Order>('/orders/track', {
      method: 'POST',
      requireAuth: false,
      body: JSON.stringify({ email, orderNumber }),
    });

    return response;
  } catch (error: any) {
    const errorResponse = handleApiError(error);
    return {
      success: false,
      message: errorResponse.message,
      error: errorResponse.error,
      data: undefined,
    };
  }
}
