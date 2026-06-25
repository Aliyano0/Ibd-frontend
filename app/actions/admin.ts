'use server';

import { apiClient } from '@/lib/api-client';
import { handleApiError } from '@/lib/errors';
import type {
  ApiResponse,
  DashboardStats,
  ReportPeriod,
  SalesReport,
  InventoryReport,
  CustomerReport,
  AdminUser,
  UserListFilters,
  PaginationMeta,
  Order,
  OrderFilters,
  LowStockProduct,
} from '@/types/api';

// ─── Dashboard Stats ───────────────────────────────────────────────────

/**
 * Get dashboard statistics
 */
export async function getDashboardStats(
  period: ReportPeriod = 'monthly',
  startDate?: string,
  endDate?: string
): Promise<ApiResponse<DashboardStats>> {
  try {
    const queryParams = new URLSearchParams({ period });
    if (startDate) queryParams.append('startDate', startDate);
    if (endDate) queryParams.append('endDate', endDate);

    const response = await apiClient<DashboardStats>(
      `/admin/dashboard/stats?${queryParams.toString()}`,
      { requireAuth: true }
    );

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

// ─── Reports ───────────────────────────────────────────────────────────

/**
 * Generate sales report
 */
export async function generateSalesReport(
  period: ReportPeriod = 'monthly',
  startDate?: string,
  endDate?: string
): Promise<ApiResponse<SalesReport>> {
  try {
    const queryParams = new URLSearchParams({ type: 'sales', period });
    if (startDate) queryParams.append('startDate', startDate);
    if (endDate) queryParams.append('endDate', endDate);

    const response = await apiClient<SalesReport>(
      `/admin/reports?${queryParams.toString()}`,
      { requireAuth: true }
    );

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
 * Generate inventory report
 */
export async function generateInventoryReport(): Promise<ApiResponse<InventoryReport>> {
  try {
    const response = await apiClient<InventoryReport>(
      '/admin/reports?type=inventory',
      { requireAuth: true }
    );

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
 * Generate customer report
 */
export async function generateCustomerReport(
  period: ReportPeriod = 'monthly',
  startDate?: string,
  endDate?: string
): Promise<ApiResponse<CustomerReport>> {
  try {
    const queryParams = new URLSearchParams({ type: 'customers', period });
    if (startDate) queryParams.append('startDate', startDate);
    if (endDate) queryParams.append('endDate', endDate);

    const response = await apiClient<CustomerReport>(
      `/admin/reports?${queryParams.toString()}`,
      { requireAuth: true }
    );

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

// ─── User Management ───────────────────────────────────────────────────

/**
 * Get all users (admin only)
 */
export async function getUsers(
  filters: UserListFilters = {}
): Promise<ApiResponse<{ users: AdminUser[]; pagination: PaginationMeta }>> {
  try {
    const queryParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, String(value));
      }
    });

    const endpoint = `/admin/users${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    const response = await apiClient<{ users: AdminUser[]; pagination: PaginationMeta }>(
      endpoint,
      { requireAuth: true }
    );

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
 * Update user role
 */
export async function updateUserRole(
  userId: string,
  role: 'USER' | 'ADMIN'
): Promise<ApiResponse<AdminUser>> {
  try {
    const response = await apiClient<AdminUser>(`/admin/users/${userId}/role`, {
      method: 'PUT',
      requireAuth: true,
      body: JSON.stringify({ role }),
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
 * Update user status (activate/deactivate)
 */
export async function updateUserStatus(
  userId: string,
  isActive: boolean
): Promise<ApiResponse<AdminUser>> {
  try {
    const response = await apiClient<AdminUser>(`/admin/users/${userId}/status`, {
      method: 'PUT',
      requireAuth: true,
      body: JSON.stringify({ isActive }),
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

// ─── Order Management ──────────────────────────────────────────────────

/**
 * Get all orders (admin only)
 */
export async function getAllOrders(
  filters: OrderFilters = {}
): Promise<ApiResponse<{ orders: Order[]; pagination: PaginationMeta }>> {
  try {
    const queryParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, String(value));
      }
    });

    const endpoint = `/admin/orders${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    const response = await apiClient<{ orders: Order[]; pagination: PaginationMeta }>(
      endpoint,
      { requireAuth: true }
    );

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
 * Update order status (admin only)
 */
export async function updateOrderStatus(
  orderId: string,
  status: string,
  notes?: string
): Promise<ApiResponse<Order>> {
  try {
    const response = await apiClient<Order>(`/admin/orders/${orderId}/status`, {
      method: 'PUT',
      requireAuth: true,
      body: JSON.stringify({ status, notes }),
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

// ─── Product Management ────────────────────────────────────────────────

/**
 * Create a new product (admin only)
 */
export async function createProduct(data: any): Promise<ApiResponse<any>> {
  try {
    const response = await apiClient('/admin/products', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(data),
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
 * Update a product (admin only)
 */
export async function updateProduct(productId: string, data: any): Promise<ApiResponse<any>> {
  try {
    const response = await apiClient(`/admin/products/${productId}`, {
      method: 'PUT',
      requireAuth: true,
      body: JSON.stringify(data),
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
 * Delete a product (admin only)
 */
export async function deleteProduct(productId: string): Promise<ApiResponse<any>> {
  try {
    const response = await apiClient(`/admin/products/${productId}`, {
      method: 'DELETE',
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
 * Upload product images (admin only)
 */
export async function uploadProductImages(
  productId: string,
  formData: FormData
): Promise<ApiResponse<any>> {
  try {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const accessToken = cookieStore.get('accessToken')?.value;

    if (!accessToken) {
      throw new Error('Authentication required');
    }

    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

    const response = await fetch(`${API_URL}/admin/products/${productId}/images`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
      body: formData,
      // Note: Don't set Content-Type header for FormData, browser will set it with boundary
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to upload images');
    }

    return data;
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
 * Delete product image (admin only)
 */
export async function deleteProductImage(
  productId: string,
  imageId: string
): Promise<ApiResponse<any>> {
  try {
    const response = await apiClient(
      `/admin/products/${productId}/images/${imageId}`,
      {
        method: 'DELETE',
        requireAuth: true,
      }
    );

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
 * Update product stock (admin only)
 */
export async function updateProductStock(
  productId: string,
  stockQuantity: number,
  lowStockThreshold?: number
): Promise<ApiResponse<any>> {
  try {
    const response = await apiClient(`/admin/products/${productId}/stock`, {
      method: 'PUT',
      requireAuth: true,
      body: JSON.stringify({ stockQuantity, lowStockThreshold }),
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
 * Get low stock products
 */
export async function getLowStockProducts(
  page = 1,
  limit = 20,
  threshold?: number
): Promise<ApiResponse<{ products: LowStockProduct[]; pagination: PaginationMeta }>> {
  try {
    const queryParams = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (threshold) queryParams.append('threshold', String(threshold));

    const response = await apiClient<{ products: LowStockProduct[]; pagination: PaginationMeta }>(
      `/admin/products/low-stock?${queryParams.toString()}`,
      { requireAuth: true }
    );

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

// ─── Review Management ─────────────────────────────────────────────────

/**
 * Approve or reject a review (admin only)
 */
export async function updateReviewApproval(
  reviewId: string,
  isApproved: boolean
): Promise<ApiResponse<any>> {
  try {
    const response = await apiClient(`/admin/reviews/${reviewId}/approve`, {
      method: 'PUT',
      requireAuth: true,
      body: JSON.stringify({ isApproved }),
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

// ─── Category Management ───────────────────────────────────────────────

/**
 * Create a new category (admin only)
 */
export async function createCategory(data: any): Promise<ApiResponse<any>> {
  try {
    const response = await apiClient('/admin/categories', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(data),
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
 * Update a category (admin only)
 */
export async function updateCategory(categoryId: string, data: any): Promise<ApiResponse<any>> {
  try {
    const response = await apiClient(`/admin/categories/${categoryId}`, {
      method: 'PUT',
      requireAuth: true,
      body: JSON.stringify(data),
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
 * Delete a category (admin only)
 */
export async function deleteCategory(categoryId: string): Promise<ApiResponse<any>> {
  try {
    const response = await apiClient(`/admin/categories/${categoryId}`, {
      method: 'DELETE',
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
