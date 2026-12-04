import { render, RenderOptions } from "@testing-library/react";
import { ReactElement } from "react";
import { vi } from "vitest";
import type { Product, ProductVariant, Category } from "@/types/api";

/**
 * Custom render function that wraps components with common providers
 */
export function renderWithProviders(ui: ReactElement, options?: Omit<RenderOptions, "wrapper">) {
  // For now, no providers needed
  // In the future, add Zustand store providers, React Query providers, etc.
  return render(ui, options);
}

/**
 * Mock server actions for testing
 */
export const mockServerActions = {
  getCategories: vi.fn(),
  getCategoryTreeView: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
  getProductVariants: vi.fn(),
  createVariant: vi.fn(),
  updateVariant: vi.fn(),
  deleteVariant: vi.fn(),
  getVariantImages: vi.fn(),
  uploadVariantImages: vi.fn(),
  deleteVariantImage: vi.fn(),
  checkStock: vi.fn(),
  addToCart: vi.fn(),
};

/**
 * Wait for async updates
 */
export const waitForAsync = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * Mock fetch responses
 */
export function mockFetch(data: unknown, success = true) {
  global.fetch = vi.fn(() =>
    Promise.resolve({
      ok: success,
      status: success ? 200 : 400,
      json: async () => ({
        success,
        data,
        message: success ? "Success" : "Error",
      }),
    } as Response),
  );
}

/**
 * Create mock product data
 */
export function createMockProduct(overrides: Record<string, unknown> = {}) {
  const now = new Date().toISOString();
  return {
    id: "prod-123",
    name: "Test Product",
    slug: "test-product",
    description: "Test product description",
    badges: [],
    inStock: true,
    sku: "TEST-SKU",
    price: 250,
    originalPrice: null,
    stockQuantity: 100,
    lowStockThreshold: 10,
    isFeatured: false,
    isNewArrival: false,
    locallyManufactured: false,
    isActive: true,
    categories: [],
    images: [],
    variants: [],
    specifications: [],
    averageRating: null,
    totalReviews: 0,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  } as Product;
}

/**
 * Create mock variant data
 */
export function createMockVariant(overrides: Record<string, unknown> = {}) {
  const now = new Date().toISOString();
  return {
    id: "var-123",
    productId: "prod-123",
    name: "Test Variant",
    sku: "TEST-SKU",
    price: 250,
    stockQuantity: 100,
    attributes: JSON.stringify({ size: "A4", color: "Red" }),
    isActive: true,
    isDefault: false,
    sortOrder: 0,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  } as ProductVariant;
}

/**
 * Create mock category data
 */
export function createMockCategory(overrides: Record<string, unknown> = {}) {
  const now = new Date().toISOString();
  return {
    id: "cat-123",
    name: "Test Category",
    slug: "test-category",
    description: "Test category description",
    parentId: undefined,
    isActive: true,
    order: 0,
    displayOrder: 0,
    children: [],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  } as Category;
}

/**
 * Create mock variant image data
 */
export function createMockVariantImage(overrides = {}) {
  return {
    id: "img-123",
    variantId: "var-123",
    url: "https://example.com/image.jpg",
    altText: "Test image",
    displayOrder: 0,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

export * from "@testing-library/react";
export { default as userEvent } from "@testing-library/user-event";
