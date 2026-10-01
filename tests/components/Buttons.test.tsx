/**
 * Buttons Component Tests
 * Tests AddToCartButton, QuickAddButton, and WishListButton
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders, userEvent, createMockProduct } from '@/tests/utils';
import { AddToCartButton, QuickAddButton, WishListButton } from '@/components/Buttons';
import { useSession } from 'next-auth/react';
import { useCartStore } from '@/store/useCartStore';

// Mock server actions
const mockAddToCart = vi.fn();
const mockCheckStock = vi.fn();

vi.mock('@/app/actions/cart', () => ({
  addToCart: (...args: any[]) => mockAddToCart(...args),
}));

vi.mock('@/app/actions/products', () => ({
  checkStock: (...args: any[]) => mockCheckStock(...args),
}));

// Default to an unauthenticated (guest) session; individual describes
// override this via vi.mocked(useSession).mockReturnValue(...)
const guestSession = {
  data: null,
  status: 'unauthenticated',
} as any;

vi.mocked(useSession).mockReturnValue(guestSession);

// Mock useCartStore
const mockAddItem = vi.fn();
const mockRemoveItem = vi.fn();
const mockAddToWishlist = vi.fn();
const mockRemoveFromWishlist = vi.fn();

const defaultCartStore = () => ({
  addItem: mockAddItem,
  removeItem: mockRemoveItem,
  items: [] as any[],
  wishlist: [] as any[],
  addToWishlist: mockAddToWishlist,
  removeFromWishlist: mockRemoveFromWishlist,
});

vi.mock('@/store/useCartStore', () => ({
  useCartStore: vi.fn(() => defaultCartStore()),
}));

// Keep the store mock in its default (empty wishlist) state between tests
beforeEach(() => {
  vi.mocked(useCartStore).mockReturnValue(defaultCartStore() as any);
  vi.mocked(useSession).mockReturnValue(guestSession);
});

describe('AddToCartButton', () => {
  const mockProduct = createMockProduct({
    id: 'prod-123',
    name: 'Test Product',
    slug: 'test-product',
    price: 250,
    inStock: true,
    images: [{ id: 'img-1', url: '/test.jpg', altText: 'Test', productId: 'prod-123', displayOrder: 0 }],
    categories: [{ category: { id: 'cat-1', name: 'Test Category' } }],
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mockCheckStock.mockResolvedValue({
      success: true,
      data: { available: 100 }
    });
    mockAddToCart.mockResolvedValue({
      success: true,
      data: { items: [] }
    });
  });

  describe('Rendering - Grid Type', () => {
    it('should render add to cart button for grid type', () => {
      renderWithProviders(
        <AddToCartButton product={mockProduct} type="grid" />
      );

      expect(screen.getByRole('button', { name: /add to cart/i })).toBeInTheDocument();
    });

    it('should be disabled when out of stock', () => {
      const outOfStockProduct = { ...mockProduct, inStock: false };
      renderWithProviders(
        <AddToCartButton product={outOfStockProduct} type="grid" />
      );

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
    });
  });

  describe('Rendering - List Type', () => {
    it('should render add to cart button for list type', () => {
      renderWithProviders(
        <AddToCartButton product={mockProduct} type="list" />
      );

      expect(screen.getByRole('button', { name: /add to cart/i })).toBeInTheDocument();
    });
  });

  describe('Rendering - Product Details Type', () => {
    it('should render add to cart button for product details', () => {
      renderWithProviders(
        <AddToCartButton product={mockProduct} type="productDetails" />
      );

      expect(screen.getByRole('button', { name: /add to cart/i })).toBeInTheDocument();
    });

    it('should show out of stock text when product is not in stock', () => {
      const outOfStockProduct = { ...mockProduct, inStock: false };
      renderWithProviders(
        <AddToCartButton product={outOfStockProduct} type="productDetails" />
      );

      expect(screen.getByText(/out of stock/i)).toBeInTheDocument();
    });
  });

  describe('Add to Cart Action - Guest User', () => {
    it('should add item to cart for guest user', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <AddToCartButton product={mockProduct} type="grid" />
      );

      const button = screen.getByRole('button', { name: /add to cart/i });
      await user.click(button);

      await waitFor(() => {
        expect(mockCheckStock).toHaveBeenCalledWith(mockProduct.id);
        expect(mockAddItem).toHaveBeenCalled();
      });
    });

    it('should handle stock check failure', async () => {
      mockCheckStock.mockResolvedValue({ success: false });
      const user = userEvent.setup();
      renderWithProviders(
        <AddToCartButton product={mockProduct} type="grid" />
      );

      const button = screen.getByRole('button', { name: /add to cart/i });
      await user.click(button);

      await waitFor(() => {
        expect(mockCheckStock).toHaveBeenCalled();
        expect(mockAddItem).not.toHaveBeenCalled();
      });
    });
  });

  describe('Add to Cart Action - Authenticated User', () => {
    beforeEach(() => {
      vi.mocked(useSession).mockReturnValue({
        data: { user: { id: 'user-123', email: 'test@example.com' } },
        status: 'authenticated',
      } as any);
    });

    it('should sync to backend for authenticated user', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <AddToCartButton product={mockProduct} type="grid" />
      );

      const button = screen.getByRole('button', { name: /add to cart/i });
      await user.click(button);

      await waitFor(() => {
        expect(mockCheckStock).toHaveBeenCalled();
        expect(mockAddItem).toHaveBeenCalled();
        expect(mockAddToCart).toHaveBeenCalled();
      });
    });

    it('should rollback on backend failure', async () => {
      mockAddToCart.mockResolvedValue({ success: false });
      const user = userEvent.setup();
      renderWithProviders(
        <AddToCartButton product={mockProduct} type="grid" />
      );

      const button = screen.getByRole('button', { name: /add to cart/i });
      await user.click(button);

      await waitFor(() => {
        expect(mockRemoveItem).toHaveBeenCalled();
      });
    });
  });
});

describe('QuickAddButton', () => {
  const mockProduct = createMockProduct({
    id: 'prod-123',
    name: 'Test Product',
    slug: 'test-product',
    price: 250,
    inStock: true,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mockCheckStock.mockResolvedValue({
      success: true,
      data: { available: 100 }
    });
  });

  it('should render quick add button', () => {
    renderWithProviders(
      <QuickAddButton product={mockProduct} />
    );

    expect(screen.getByRole('button', { name: /quick add test product to cart/i })).toBeInTheDocument();
  });

  it('should be disabled when out of stock', () => {
    const outOfStockProduct = { ...mockProduct, inStock: false };
    renderWithProviders(
      <QuickAddButton product={outOfStockProduct} />
    );

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
  });

  it('should add item with quantity 1', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <QuickAddButton product={mockProduct} />
    );

    const button = screen.getByRole('button');
    await user.click(button);

    await waitFor(() => {
      expect(mockCheckStock).toHaveBeenCalled();
      expect(mockAddItem).toHaveBeenCalled();
    });
  });
});

describe('WishListButton', () => {
  const mockProduct = createMockProduct({
    id: 'prod-123',
    name: 'Test Product',
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render wishlist button for grid type', () => {
    renderWithProviders(
      <WishListButton product={mockProduct} type="grid" />
    );

    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('should add to wishlist when clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <WishListButton product={mockProduct} type="list" />
    );

    const button = screen.getByRole('button');
    await user.click(button);

    await waitFor(() => {
      expect(mockAddToWishlist).toHaveBeenCalledWith(mockProduct);
    });
  });

  it('should remove from wishlist when already wishlisted', async () => {
    // Pre-seed the store mock so the product is already in the wishlist
    vi.mocked(useCartStore).mockReturnValue({
      addItem: mockAddItem,
      removeItem: mockRemoveItem,
      items: [],
      wishlist: [mockProduct],
      addToWishlist: mockAddToWishlist,
      removeFromWishlist: mockRemoveFromWishlist,
    } as any);

    const user = userEvent.setup();
    renderWithProviders(
      <WishListButton product={mockProduct} type="list" />
    );

    const button = screen.getByRole('button');
    await user.click(button);

    await waitFor(() => {
      expect(mockRemoveFromWishlist).toHaveBeenCalledWith(mockProduct.id);
    });
    expect(mockAddToWishlist).not.toHaveBeenCalled();
  });
});
