"use server";

import { authWithToken } from "@/auth";
import { apiClient } from "@/lib/api-client";
import { invalidateAfterWrite } from "@/lib/cache";
import { handleApiError } from "@/lib/errors";
import type {
  ApiResponse,
  DashboardOrders,
  DashboardOverview,
  StockStatus,
  SalesReport,
  InventoryReport,
  CustomerReport,
  AdminUser,
  UserListFilters,
  PaginationMeta,
  Order,
  OrderFilters,
  ShipmentInput,
  Review,
  ReviewStatus,
  LowStockProduct,
  Product,
  ProductImage,
  Category,
  ProductWriteInput,
  CategoryWriteInput,
} from "@/types/api";
import { backendFetch } from "@/lib/backend-fetch";
import { orderFilterQuery, type OrderFilterValues } from "@/lib/orderFilters";
import type { ReportDates } from "@/lib/reportPeriods";

// ─── Dashboard Stats ───────────────────────────────────────────────────

/**
 * Dashboard overview: needs-attention counts, today vs yesterday, trend, recent orders, best sellers, low stock
 * (GET /admin/dashboard/overview — admin and moderator)
 */
export async function getDashboardOverview(
  days: 7 | 30 = 7,
): Promise<ApiResponse<DashboardOverview>> {
  try {
    return await apiClient<DashboardOverview>(`/admin/dashboard/overview?days=${days}`, {
      requireAuth: true,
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

/** The dashboard's orders for a payment, status or method filter (spec 062; admin and moderator) */
export async function getDashboardOrders(
  filter: OrderFilterValues,
): Promise<ApiResponse<DashboardOrders>> {
  try {
    return await apiClient<DashboardOrders>(`/admin/dashboard/orders?${orderFilterQuery(filter)}`, {
      requireAuth: true,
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

// ─── Reports (spec 062, admins only) ───────────────────────────────────

/** Sales of the days given, both included; the filters are the order list's */
export async function generateSalesReport(
  dates: ReportDates,
  filter: OrderFilterValues = {},
): Promise<ApiResponse<SalesReport>> {
  try {
    const params = new URLSearchParams({ type: "sales", period: "custom", ...dates, ...filter });
    return await apiClient<SalesReport>(`/admin/reports?${params}`, { requireAuth: true });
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

/** Stock and its value as it is now */
export async function generateInventoryReport(): Promise<ApiResponse<InventoryReport>> {
  try {
    return await apiClient<InventoryReport>("/admin/reports?type=inventory", { requireAuth: true });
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

/** Accounts and what they spent in the days given, the biggest spender first */
export async function generateCustomerReport(
  dates: ReportDates,
): Promise<ApiResponse<CustomerReport>> {
  try {
    const params = new URLSearchParams({ type: "customers", period: "custom", ...dates });
    return await apiClient<CustomerReport>(`/admin/reports?${params}`, { requireAuth: true });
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

export type ReportCsvRequest =
  | ({ type: "sales" } & ReportDates & OrderFilterValues)
  | ({ type: "customers"; onlyWithOrders: boolean } & ReportDates)
  | { type: "inventory"; stockStatus?: StockStatus };

/** A report as a CSV file, made by the backend: every row the filters leave, not the page on screen */
export async function downloadReportCsv(
  request: ReportCsvRequest,
): Promise<ApiResponse<{ filename: string; csv: string }>> {
  const failed = { success: false, message: "Could not make the file. Please try again." } as const;
  try {
    const session = await authWithToken();
    if (!session?.accessToken || session.error) {
      return { success: false, message: "Your session has ended. Please sign in again." };
    }
    const params = new URLSearchParams({ format: "csv", period: "custom" });
    for (const [key, value] of Object.entries(request)) {
      if (value !== undefined) params.set(key, String(value));
    }
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
    const response = await backendFetch(`${apiUrl}/admin/reports?${params}`, {
      headers: { Authorization: `Bearer ${session.accessToken}` },
      cache: "no-store",
    });
    // An error, or a backend without CSV, answers JSON: never save that as a report
    if (!response.ok || !response.headers.get("content-type")?.startsWith("text/csv")) {
      return failed;
    }
    const filename =
      /filename="([\w.-]+)"/.exec(response.headers.get("content-disposition") ?? "")?.[1] ??
      `${request.type}.csv`;
    return { success: true, message: "", data: { filename, csv: await response.text() } };
  } catch (error) {
    console.error("[Reports] CSV download failed:", error);
    return failed;
  }
}

// ─── User Management ───────────────────────────────────────────────────

/**
 * Get all users (admin only)
 */
export async function getUsers(
  filters: UserListFilters = {},
): Promise<ApiResponse<{ users: AdminUser[]; pagination: PaginationMeta }>> {
  try {
    const queryParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, String(value));
      }
    });

    const endpoint = `/admin/users${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;
    const response = await apiClient<{ users: AdminUser[]; pagination: PaginationMeta }>(endpoint, {
      requireAuth: true,
    });

    return response;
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
 * Update user role
 */
export async function updateUserRole(
  userId: string,
  role: "USER" | "ADMIN" | "MODERATOR",
): Promise<ApiResponse<AdminUser>> {
  try {
    const response = await apiClient<AdminUser>(`/admin/users/${userId}/role`, {
      method: "PUT",
      requireAuth: true,
      body: JSON.stringify({ role }),
    });

    return response;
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
 * Update user status (activate/deactivate)
 */
export async function updateUserStatus(
  userId: string,
  isActive: boolean,
): Promise<ApiResponse<AdminUser>> {
  try {
    const response = await apiClient<AdminUser>(`/admin/users/${userId}/status`, {
      method: "PUT",
      requireAuth: true,
      body: JSON.stringify({ isActive }),
    });

    return response;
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

// ─── Order Management ──────────────────────────────────────────────────

/**
 * Get all orders (admin only)
 */
export async function getAllOrders(
  filters: OrderFilters = {},
): Promise<ApiResponse<{ orders: Order[]; pagination: PaginationMeta }>> {
  try {
    const queryParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, String(value));
      }
    });

    const endpoint = `/admin/orders${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;
    const response = await apiClient<{ orders: Order[]; pagination: PaginationMeta }>(endpoint, {
      requireAuth: true,
    });

    return response;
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
 * Update order status (admin only)
 */
export async function updateOrderStatus(
  orderId: string,
  status: string,
  notes?: string,
  /** Spec 055 §5 — optional on the SHIPPED step; omitted means ship without tracking. */
  shipment?: ShipmentInput,
): Promise<ApiResponse<Order>> {
  try {
    const response = await apiClient<Order>(`/admin/orders/${orderId}/status`, {
      method: "PUT",
      requireAuth: true,
      body: JSON.stringify({
        status,
        notes,
        ...(shipment ? { shipment } : {}),
      }),
    });

    return response;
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
 * Spec 055 §5 — save/edit a courier shipment, or add a re-send with `newShipment=true`.
 * Returns the admin-shaped order so the panel can refresh from one answer.
 */
export async function saveOrderShipment(
  orderId: string,
  shipment: ShipmentInput,
  newShipment = false,
): Promise<ApiResponse<Order>> {
  try {
    const response = await apiClient<Order>(
      `/admin/orders/${orderId}/shipment${newShipment ? "?newShipment=true" : ""}`,
      {
        method: "PUT",
        requireAuth: true,
        body: JSON.stringify(shipment),
      },
    );
    return response;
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
 * Spec 055 §3 — distinct courier names used before, for the admin datalist.
 * Deliberately uncached: a newly recorded courier name must appear immediately.
 */
export async function getCourierNames(): Promise<ApiResponse<{ names: string[] }>> {
  try {
    return await apiClient<{ names: string[] }>("/admin/orders/courier-names", {
      method: "GET",
      requireAuth: true,
      cache: "no-store",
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
 * Update order payment status manually (admin only).
 * Used to mark COD payment as collected on delivery — bank-transfer payments
 * are verified through the payment verification flow instead (spec 023).
 * PUT /admin/orders/:orderId/payment-status
 */
export async function updateOrderPaymentStatus(
  orderId: string,
  paymentStatus: "PAID" | "REFUNDED",
): Promise<ApiResponse<Order>> {
  try {
    const response = await apiClient<Order>(`/admin/orders/${orderId}/payment-status`, {
      method: "PUT",
      requireAuth: true,
      body: JSON.stringify({ paymentStatus }),
    });

    return response;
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

// ─── Product Management ────────────────────────────────────────────────

/**
 * Create a new product (admin only)
 */
export async function createProduct(data: ProductWriteInput): Promise<ApiResponse<Product>> {
  try {
    const response = await apiClient<Product>("/admin/products", {
      method: "POST",
      requireAuth: true,
      body: JSON.stringify(data),
    });

    return response;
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
 * Update a product (admin only)
 */
export async function updateProduct(
  productId: string,
  data: Partial<ProductWriteInput>,
): Promise<ApiResponse<Product>> {
  try {
    const response = await apiClient<Product>(`/admin/products/${productId}`, {
      method: "PUT",
      requireAuth: true,
      body: JSON.stringify(data),
    });

    return response;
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
 * Delete a product (admin only)
 */
export async function deleteProduct(productId: string): Promise<ApiResponse<unknown>> {
  try {
    const response = await apiClient(`/admin/products/${productId}`, {
      method: "DELETE",
      requireAuth: true,
    });

    return response;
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
 * Upload product images (admin only)
 */
export async function uploadProductImages(
  productId: string,
  formData: FormData,
): Promise<ApiResponse<ProductImage[]>> {
  try {
    const session = await authWithToken();

    if (!session?.accessToken) {
      console.error("[uploadProductImages] No access token found in session");
      throw new Error("Authentication required");
    }

    const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
    const endpoint = `${API_URL}/admin/products/${productId}/images`;

    const response = await backendFetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
      },
      body: formData,
      // Note: Don't set Content-Type header for FormData, browser will set it with boundary
    });

    let data;
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();
      console.error("[uploadProductImages] Non-JSON response:", text);
      throw new Error(`Server returned non-JSON response: ${text.substring(0, 200)}`);
    }

    if (!response.ok) {
      console.error("[uploadProductImages] Upload failed:", data);
      throw new Error(data.message || `Failed to upload images (${response.status})`);
    }

    // Raw fetch (multipart), so the apiClient hook does not see it: clear the product cache here.
    invalidateAfterWrite(`/admin/products/${productId}/images`, "POST");

    return data;
  } catch (error) {
    console.error("[uploadProductImages] Error caught:", error);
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
  imageId: string,
): Promise<ApiResponse<unknown>> {
  try {
    const response = await apiClient(`/admin/products/${productId}/images/${imageId}`, {
      method: "DELETE",
      requireAuth: true,
    });

    return response;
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
 * Save the places of a product's pictures after the admin dragged them (admin only). Stops at the first refusal; the
 * screen then reads back what is stored.
 */
export async function saveProductImageOrder(
  changes: Array<{ id: string; displayOrder: number }>,
): Promise<ApiResponse<unknown>> {
  // An action can be called with anything, so check before sending
  const valid = changes.every(
    (change) =>
      typeof change.id === "string" &&
      change.id !== "" &&
      Number.isInteger(change.displayOrder) &&
      change.displayOrder >= 0,
  );
  if (!valid || changes.length > 50) {
    return { success: false, message: "That picture order is not valid", data: undefined };
  }

  try {
    for (const { id, displayOrder } of changes) {
      const response = await apiClient(`/images/${encodeURIComponent(id)}`, {
        method: "PUT",
        requireAuth: true,
        body: JSON.stringify({ displayOrder }),
      });
      if (!response.success) return response;
    }
    return { success: true, message: "Image order saved", data: undefined };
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
 * Update product stock (admin only)
 */
export async function updateProductStock(
  productId: string,
  stockQuantity: number,
  lowStockThreshold?: number,
): Promise<ApiResponse<unknown>> {
  try {
    const response = await apiClient(`/admin/products/${productId}/stock`, {
      method: "PUT",
      requireAuth: true,
      body: JSON.stringify({ stockQuantity, lowStockThreshold }),
    });

    return response;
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
 * Get low stock products
 */
export async function getLowStockProducts(
  page = 1,
  limit = 20,
  threshold?: number,
): Promise<ApiResponse<{ products: LowStockProduct[]; pagination: PaginationMeta }>> {
  try {
    const queryParams = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (threshold) queryParams.append("threshold", String(threshold));

    const response = await apiClient<{ products: LowStockProduct[]; pagination: PaginationMeta }>(
      `/admin/products/low-stock?${queryParams.toString()}`,
      { requireAuth: true },
    );

    return response;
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

// ─── Review Management ─────────────────────────────────────────────────

/**
 * Approve or reject a review (admin only)
 */
export async function updateReviewApproval(
  reviewId: string,
  isApproved: boolean,
): Promise<ApiResponse<unknown>> {
  try {
    const response = await apiClient(`/admin/reviews/${reviewId}/approve`, {
      method: "PUT",
      requireAuth: true,
      body: JSON.stringify({ isApproved }),
    });

    return response;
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
 * Spec 056 §7 / frontend 053 §4 — admin moderation queue.
 */
export async function getAdminReviews(
  filters: {
    status?: ReviewStatus;
    productId?: string;
    page?: number;
    limit?: number;
  } = {},
): Promise<ApiResponse<{ reviews: Review[]; pagination: PaginationMeta }>> {
  try {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) query.append(key, String(value));
    });
    const endpoint = `/admin/reviews${query.toString() ? `?${query.toString()}` : ""}`;
    return await apiClient<{ reviews: Review[]; pagination: PaginationMeta }>(endpoint, {
      requireAuth: true,
      cache: "no-store",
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

/** Spec 056 §7 — approve or reject; the legacy `updateReviewApproval` stays available. */
export async function setReviewStatus(
  reviewId: string,
  status: "APPROVED" | "REJECTED",
): Promise<ApiResponse<Review>> {
  try {
    return await apiClient<Review>(`/admin/reviews/${reviewId}/status`, {
      method: "PUT",
      requireAuth: true,
      body: JSON.stringify({ status }),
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

// ─── Category Management ───────────────────────────────────────────────

/**
 * Create a new category (admin only)
 */
export async function createCategory(data: CategoryWriteInput): Promise<ApiResponse<Category>> {
  try {
    const response = await apiClient<Category>("/admin/categories", {
      method: "POST",
      requireAuth: true,
      body: JSON.stringify(data),
    });

    return response;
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
 * Update a category (admin only)
 */
export async function updateCategory(
  categoryId: string,
  data: Partial<CategoryWriteInput>,
): Promise<ApiResponse<Category>> {
  try {
    const response = await apiClient<Category>(`/admin/categories/${categoryId}`, {
      method: "PUT",
      requireAuth: true,
      body: JSON.stringify(data),
    });

    return response;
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
 * Delete a category (admin only)
 */
export async function deleteCategory(categoryId: string): Promise<ApiResponse<unknown>> {
  try {
    const response = await apiClient(`/admin/categories/${categoryId}`, {
      method: "DELETE",
      requireAuth: true,
    });

    return response;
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
 * Mark a gift-wrapped order line as wrapped (or undo it). Once wrapped it can no longer be returned and
 * cancelling the order no longer refunds its wrap fee (spec 047).
 * PATCH /admin/orders/:orderId/items/:itemId/wrapped
 */
export async function setOrderItemWrapped(
  orderId: string,
  itemId: string,
  wrapped: boolean,
): Promise<ApiResponse<{ id: string; wrappedAt: string | null }>> {
  try {
    return await apiClient<{ id: string; wrappedAt: string | null }>(
      `/admin/orders/${orderId}/items/${itemId}/wrapped`,
      { method: "PATCH", requireAuth: true, body: JSON.stringify({ wrapped }) },
    );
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
