'use server';

import { apiClient } from '@/lib/api-client';
import type {
  ApiResponse,
  User,
  Address,
  CreateAddressData,
} from '@/types/api';

/**
 * Get user profile
 */
export async function getUserProfile(): Promise<ApiResponse<User>> {
  try {
    const response = await apiClient<User>('/users/profile', {
      requireAuth: true,
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to fetch user profile',
      data: undefined,
    };
  }
}

/**
 * Update user profile
 */
export async function updateUserProfile(
  data: Partial<Pick<User, 'fullName' | 'phoneNumber'>>
): Promise<ApiResponse<User>> {
  try {
    const response = await apiClient<User>('/users/profile', {
      method: 'PUT',
      requireAuth: true,
      body: JSON.stringify(data),
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to update profile',
      data: undefined,
    };
  }
}

/**
 * Change user password
 */
export async function updatePassword(
  currentPassword: string,
  newPassword: string
): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await apiClient<{ message: string }>('/users/password', {
      method: 'PUT',
      requireAuth: true,
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to change password',
    };
  }
}

/**
 * Get user addresses
 */
export async function getUserAddresses(): Promise<ApiResponse<Address[]>> {
  try {
    const response = await apiClient<Address[]>('/users/addresses', {
      requireAuth: true,
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to fetch addresses',
      data: undefined,
    };
  }
}

/**
 * Add a new address
 */
export async function addAddress(data: CreateAddressData): Promise<ApiResponse<Address>> {
  try {
    const response = await apiClient<Address>('/users/addresses', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(data),
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to add address',
      data: undefined,
    };
  }
}

/**
 * Update an address
 */
export async function updateAddress(
  addressId: string,
  data: Partial<CreateAddressData>
): Promise<ApiResponse<Address>> {
  try {
    const response = await apiClient<Address>(`/users/addresses/${addressId}`, {
      method: 'PUT',
      requireAuth: true,
      body: JSON.stringify(data),
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to update address',
      data: undefined,
    };
  }
}

/**
 * Delete an address
 */
export async function deleteAddress(addressId: string): Promise<ApiResponse<null>> {
  try {
    const response = await apiClient<null>(`/users/addresses/${addressId}`, {
      method: 'DELETE',
      requireAuth: true,
    });

    return response;
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to delete address',
      data: null,
    };
  }
}
