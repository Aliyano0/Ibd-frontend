import { auth } from '@/auth';
import type { ApiResponse, ApiClientError as ApiClientErrorType } from '@/types/api';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

// Custom error class for API errors
export class ApiClientError extends Error implements ApiClientErrorType {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: any
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

interface RequestOptions extends RequestInit {
  requireAuth?: boolean;
}

/**
 * Main API client for making requests to the backend
 * Uses NextAuth session for authentication
 */
export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const { requireAuth = false, headers = {}, ...restOptions } = options;

  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string>),
  };

  // Add auth token from NextAuth session if required
  if (requireAuth) {
    const session = await auth();

    if (session?.accessToken) {
      requestHeaders['Authorization'] = `Bearer ${session.accessToken}`;
    } else {
      throw new ApiClientError(401, 'UNAUTHORIZED', 'Not authenticated');
    }
  }

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...restOptions,
      headers: requestHeaders,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new ApiClientError(
        response.status,
        data.error?.code || 'UNKNOWN_ERROR',
        data.message || 'An error occurred',
        data.error?.details
      );
    }

    return data;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    throw new ApiClientError(500, 'NETWORK_ERROR', 'Network error occurred');
  }
}
