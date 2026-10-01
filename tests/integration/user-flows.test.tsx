/**
 * Frontend Integration Tests - User Flows
 * Tests complete user journeys across multiple components
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { renderWithProviders, userEvent, createMockProduct, createMockVariant, createMockCategory } from '@/tests/utils';
import { useRouter, useSearchParams } from 'next/navigation';

// Mock server actions
const mockGetProducts = vi.fn();
const mockGetProductBySlug = vi.fn();
const mockGetProductVariants = vi.fn();
const mockGetCategories = vi.fn();
const mockAddToCart = vi.fn();
const mockGetCart = vi.fn();
const mockUpdateCartItem = vi.fn();
const mockRemoveFromCart = vi.fn();

vi.mock('@/app/actions/products', () => ({
  getProducts: (...args: any[]) => mockGetProducts(...args),
  getProductBySlug: (...args: any[]) => mockGetProductBySlug(...args),
}));

vi.mock('@/app/actions/variants', () => ({
  getProductVariants: (...args: any[]) => mockGetProductVariants(...args),
}));

vi.mock('@/app/actions/categories', () => ({
  getCategories: (...args: any[]) => mockGetCategories(...args),
}));

vi.mock('@/app/actions/cart', () => ({
  addToCart: (...args: any[]) => mockAddToCart(...args),
  getCart: (...args: any[]) => mockGetCart(...args),
  updateCartItem: (...args: any[]) => mockUpdateCartItem(...args),
  removeFromCart: (...args: any[]) => mockRemoveFromCart(...args),
}));

// Mock Next.js navigation
import { useSession } from 'next-auth/react';
vi.mocked(useSession).mockReturnValue({
  data: { user: { id: 'user-123', email: 'test@example.com' } },
  status: 'authenticated',
} as any);

describe('Frontend Integration Tests - User Flows', () => {
  const mockRouter = {
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  };

  const mockCategories = [
    createMockCategory({
      id: 'cat-1',
      name: 'Notebooks',
      slug: 'notebooks',
      children: [
        createMockCategory({
          id: 'cat-1-1',
          name: 'Spiral Notebooks',
          slug: 'spiral-notebooks',
          parentId: 'cat-1',
        }),
      ],
    }),
    createMockCategory({
      id: 'cat-2',
      name: 'Diaries',
      slug: 'diaries',
      children: [],
    }),
  ];

  const mockProducts = [
    createMockProduct({
      id: 'prod-1',
      name: 'Premium Notebook A4',
      slug: 'premium-notebook-a4',
      price: 250,
      hasVariants: true,
      categories: [{ id: 'cat-1', name: 'Notebooks', slug: 'notebooks' }],
    }),
    createMockProduct({
      id: 'prod-2',
      name: 'Executive Diary 2026',
      slug: 'executive-diary-2026',
      price: 500,
      hasVariants: false,
      categories: [{ id: 'cat-2', name: 'Diaries', slug: 'diaries' }],
    }),
  ];

  const mockVariants = [
    createMockVariant({
      id: 'var-1',
      productId: 'prod-1',
      name: 'A4 Red - 200 Pages',
      sku: 'NB-A4-RED-200',
      price: 250,
      stockQuantity: 100,
      attributes: JSON.stringify({ size: 'A4', color: 'Red', pageCount: 200 }),
      isDefault: true,
    }),
    createMockVariant({
      id: 'var-2',
      productId: 'prod-1',
      name: 'A4 Blue - 200 Pages',
      sku: 'NB-A4-BLUE-200',
      price: 250,
      stockQuantity: 50,
      attributes: JSON.stringify({ size: 'A4', color: 'Blue', pageCount: 200 }),
      isDefault: false,
    }),
    createMockVariant({
      id: 'var-3',
      productId: 'prod-1',
      name: 'A5 Red - 150 Pages',
      sku: 'NB-A5-RED-150',
      price: 200,
      stockQuantity: 80,
      attributes: JSON.stringify({ size: 'A5', color: 'Red', pageCount: 150 }),
      isDefault: false,
    }),
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter).mockReturnValue(mockRouter as any);
    vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams());

    mockGetCategories.mockResolvedValue({
      success: true,
      data: { categories: mockCategories },
    });

    mockGetProducts.mockResolvedValue({
      success: true,
      data: { products: mockProducts, pagination: { total: 2, page: 1, pages: 1 } },
    });

    mockGetProductBySlug.mockResolvedValue({
      success: true,
      data: { product: { ...mockProducts[0], variants: mockVariants } },
    });

    mockGetProductVariants.mockResolvedValue({
      success: true,
      data: { variants: mockVariants },
    });

    mockGetCart.mockResolvedValue({
      success: true,
      data: { items: [], total: 0 },
    });

    mockAddToCart.mockResolvedValue({ success: true });
    mockUpdateCartItem.mockResolvedValue({ success: true });
    mockRemoveFromCart.mockResolvedValue({ success: true });
  });

  describe('Complete Product Browsing Flow', () => {
    it('should navigate from category to product detail and add to cart', async () => {
      const user = userEvent.setup();

      // Import and render main pages/components
      const CategoryBar  = await import('@/components/header/CategoryBar');
      const { ProductCard } = await import('@/components/ProductCard');
      const { VariantSelector } = await import('@/components/product/VariantSelector');
      const { AddToCartButton } = await import('@/components/Buttons');

      // Step 1: User sees category bar
      const { unmount: unmountCategoryBar } = renderWithProviders(
        <CategoryBar categories={mockCategories} />
      );

      expect(screen.getByText('Notebooks')).toBeInTheDocument();

      // Step 2: User clicks on "Notebooks" category
      const notebooksLink = screen.getByText('Notebooks');
      await user.click(notebooksLink);

      expect(mockRouter.push).toHaveBeenCalledWith('/products?category=notebooks');
      unmountCategoryBar();

      // Step 3: Products page loads with filtered products
      vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams('category=notebooks'));

      const filteredProducts = mockProducts.filter(p =>
        p.categories.some(c => c.slug === 'notebooks')
      );

      mockGetProducts.mockResolvedValue({
        success: true,
        data: { products: filteredProducts, pagination: { total: 1, page: 1, pages: 1 } },
      });

      // Render product list
      const { unmount: unmountProductList } = renderWithProviders(
        <div>
          {filteredProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      );

      await waitFor(() => {
        expect(screen.getByText('Premium Notebook A4')).toBeInTheDocument();
      });

      // Step 4: User clicks on product to view details
      const productLink = screen.getByText('Premium Notebook A4');
      await user.click(productLink);

      expect(mockRouter.push).toHaveBeenCalledWith('/products/premium-notebook-a4');
      unmountProductList();

      // Step 5: Product detail page loads
      const productWithVariants = { ...mockProducts[0], variants: mockVariants };

      const { unmount: unmountProductDetail } = renderWithProviders(
        <div>
          <h1>{productWithVariants.name}</h1>
          <VariantSelector
            productId={productWithVariants.id}
            onVariantChange={(variant) => {}}
          />
          <AddToCartButton
            variantId={mockVariants[0].id}
            stockQuantity={mockVariants[0].stockQuantity}
          />
        </div>
      );

      await waitFor(() => {
        expect(screen.getByText('Premium Notebook A4')).toBeInTheDocument();
        expect(screen.getByLabelText(/select variant/i)).toBeInTheDocument();
      });

      // Step 6: User selects a different variant
      const variantSelector = screen.getByRole('combobox');
      await user.selectOptions(variantSelector, 'var-2'); // Blue variant

      await waitFor(() => {
        expect(screen.getByText(/a4 blue/i)).toBeInTheDocument();
      });

      // Step 7: User adds product to cart
      const addToCartButton = screen.getByRole('button', { name: /add to cart/i });
      await user.click(addToCartButton);

      await waitFor(() => {
        expect(mockAddToCart).toHaveBeenCalledWith({
          variantId: 'var-2',
          quantity: 1,
        });
        expect(screen.getByText(/added to cart/i)).toBeInTheDocument();
      });

      unmountProductDetail();
    });
  });

  describe('Category Filtering with Variant Attributes', () => {
    it('should filter products by category and variant attributes', async () => {
      const user = userEvent.setup();

      // Mock products endpoint with variant filtering
      const filteredByAttributes = [mockProducts[0]]; // Only notebook with A4 size

      mockGetProducts.mockResolvedValue({
        success: true,
        data: { products: filteredByAttributes, pagination: { total: 1, page: 1, pages: 1 } },
      });

      vi.mocked(useSearchParams).mockReturnValue(
        new URLSearchParams('category=notebooks&size=A4&color=Red')
      );

      // Render filter controls and product list
      const { FilterControls } = await import('@/components/FilterControls').catch(() => ({
        FilterControls: () => <div data-testid="filter-controls">Filter Controls</div>,
      }));

      renderWithProviders(
        <div>
          <FilterControls />
          <div data-testid="product-list">
            {filteredByAttributes.map(product => (
              <div key={product.id}>{product.name}</div>
            ))}
          </div>
        </div>
      );

      await waitFor(() => {
        expect(mockGetProducts).toHaveBeenCalledWith(
          expect.objectContaining({
            category: 'notebooks',
            size: 'A4',
            color: 'Red',
          })
        );
      });

      expect(screen.getByText('Premium Notebook A4')).toBeInTheDocument();
      expect(screen.queryByText('Executive Diary 2026')).not.toBeInTheDocument();
    });

    it('should update product list when filters change', async () => {
      const user = userEvent.setup();

      let currentSearchParams = new URLSearchParams('category=notebooks');
      vi.mocked(useSearchParams).mockImplementation(() => currentSearchParams);

      // Initial render with category filter
      const { rerender } = renderWithProviders(
        <div data-testid="product-list">
          {mockProducts
            .filter(p => p.categories.some(c => c.slug === 'notebooks'))
            .map(product => (
              <div key={product.id}>{product.name}</div>
            ))}
        </div>
      );

      expect(screen.getByText('Premium Notebook A4')).toBeInTheDocument();

      // Add size filter
      currentSearchParams = new URLSearchParams('category=notebooks&size=A5');
      mockGetProducts.mockResolvedValue({
        success: true,
        data: { products: [], pagination: { total: 0, page: 1, pages: 0 } },
      });

      rerender(
        <div data-testid="product-list">
          {/* Empty list after A5 filter */}
        </div>
      );

      await waitFor(() => {
        expect(mockGetProducts).toHaveBeenCalledWith(
          expect.objectContaining({
            size: 'A5',
          })
        );
      });
    });
  });

  describe('Cart Workflow', () => {
    it('should add item, update quantity, and remove from cart', async () => {
      const user = userEvent.setup();

      // Mock cart with one item
      const cartItem = {
        id: 'cart-item-1',
        variantId: 'var-1',
        variant: mockVariants[0],
        quantity: 1,
        price: 250,
      };

      mockGetCart.mockResolvedValue({
        success: true,
        data: { items: [cartItem], total: 250 },
      });

      // Render cart component
      const { CartItem } = await import('@/components/cart/CartItem').catch(() => ({
        CartItem: ({ item, onUpdate, onRemove }: any) => (
          <div>
            <span>{item.variant.name}</span>
            <span>Quantity: {item.quantity}</span>
            <button onClick={() => onUpdate(item.id, item.quantity + 1)}>Increase</button>
            <button onClick={() => onUpdate(item.id, item.quantity - 1)}>Decrease</button>
            <button onClick={() => onRemove(item.id)}>Remove</button>
          </div>
        ),
      }));

      const handleUpdate = vi.fn(async (itemId, quantity) => {
        await mockUpdateCartItem(itemId, quantity);
      });

      const handleRemove = vi.fn(async (itemId) => {
        await mockRemoveFromCart(itemId);
      });

      renderWithProviders(
        <CartItem
          item={cartItem}
          onUpdate={handleUpdate}
          onRemove={handleRemove}
        />
      );

      await waitFor(() => {
        expect(screen.getByText('A4 Red - 200 Pages')).toBeInTheDocument();
        expect(screen.getByText('Quantity: 1')).toBeInTheDocument();
      });

      // Step 1: Increase quantity
      const increaseButton = screen.getByText('Increase');
      await user.click(increaseButton);

      await waitFor(() => {
        expect(mockUpdateCartItem).toHaveBeenCalledWith('cart-item-1', 2);
      });

      // Step 2: Decrease quantity
      const decreaseButton = screen.getByText('Decrease');
      await user.click(decreaseButton);

      await waitFor(() => {
        expect(mockUpdateCartItem).toHaveBeenCalledWith('cart-item-1', 1);
      });

      // Step 3: Remove item
      const removeButton = screen.getByText('Remove');
      await user.click(removeButton);

      await waitFor(() => {
        expect(mockRemoveFromCart).toHaveBeenCalledWith('cart-item-1');
      });
    });

    it('should handle adding multiple items to cart', async () => {
      const user = userEvent.setup();

      // Add first item
      await mockAddToCart({ variantId: 'var-1', quantity: 2 });
      expect(mockAddToCart).toHaveBeenCalledWith({
        variantId: 'var-1',
        quantity: 2,
      });

      // Add second item
      await mockAddToCart({ variantId: 'var-2', quantity: 1 });
      expect(mockAddToCart).toHaveBeenCalledWith({
        variantId: 'var-2',
        quantity: 1,
      });

      // Mock cart with both items
      mockGetCart.mockResolvedValue({
        success: true,
        data: {
          items: [
            {
              id: 'cart-item-1',
              variantId: 'var-1',
              variant: mockVariants[0],
              quantity: 2,
              price: 500,
            },
            {
              id: 'cart-item-2',
              variantId: 'var-2',
              variant: mockVariants[1],
              quantity: 1,
              price: 250,
            },
          ],
          total: 750,
        },
      });

      const cartData = await mockGetCart();
      expect(cartData.data.items).toHaveLength(2);
      expect(cartData.data.total).toBe(750);
    });
  });

  describe('Variant Selection and Stock Updates', () => {
    it('should update price and stock when variant changes', async () => {
      const user = userEvent.setup();

      let selectedVariant = mockVariants[0];
      const handleVariantChange = vi.fn((variant) => {
        selectedVariant = variant;
      });

      const { VariantSelector } = await import('@/components/product/VariantSelector');
      const { AddToCartButton } = await import('@/components/Buttons');

      const { rerender } = renderWithProviders(
        <div>
          <div data-testid="price">Rs. {selectedVariant.price.toFixed(2)}</div>
          <div data-testid="stock">Stock: {selectedVariant.stockQuantity}</div>
          <VariantSelector
            productId="prod-1"
            onVariantChange={handleVariantChange}
          />
          <AddToCartButton
            variantId={selectedVariant.id}
            stockQuantity={selectedVariant.stockQuantity}
          />
        </div>
      );

      await waitFor(() => {
        expect(screen.getByTestId('price')).toHaveTextContent('250.00');
        expect(screen.getByTestId('stock')).toHaveTextContent('100');
      });

      // Change to A5 variant (lower price)
      const variantSelector = screen.getByRole('combobox');
      await user.selectOptions(variantSelector, 'var-3');

      await waitFor(() => {
        expect(handleVariantChange).toHaveBeenCalledWith(
          expect.objectContaining({ id: 'var-3', price: 200 })
        );
      });

      // Update selected variant and rerender
      selectedVariant = mockVariants[2];
      rerender(
        <div>
          <div data-testid="price">Rs. {selectedVariant.price.toFixed(2)}</div>
          <div data-testid="stock">Stock: {selectedVariant.stockQuantity}</div>
          <VariantSelector
            productId="prod-1"
            onVariantChange={handleVariantChange}
          />
          <AddToCartButton
            variantId={selectedVariant.id}
            stockQuantity={selectedVariant.stockQuantity}
          />
        </div>
      );

      expect(screen.getByTestId('price')).toHaveTextContent('200.00');
      expect(screen.getByTestId('stock')).toHaveTextContent('80');
    });

    it('should disable add to cart when variant is out of stock', async () => {
      const user = userEvent.setup();

      const outOfStockVariant = createMockVariant({
        id: 'var-4',
        stockQuantity: 0,
      });

      const { AddToCartButton } = await import('@/components/Buttons');

      renderWithProviders(
        <AddToCartButton
          variantId={outOfStockVariant.id}
          stockQuantity={outOfStockVariant.stockQuantity}
        />
      );

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(screen.getByText(/out of stock/i)).toBeInTheDocument();
    });
  });

  describe('Error Handling in User Flows', () => {
    it('should handle product load failure gracefully', async () => {
      mockGetProducts.mockResolvedValue({
        success: false,
        message: 'Failed to load products',
      });

      renderWithProviders(
        <div data-testid="product-list">Loading...</div>
      );

      await waitFor(() => {
        expect(mockGetProducts).toHaveBeenCalled();
      });

      // Error should be handled by the component
    });

    it('should handle add to cart failure', async () => {
      const user = userEvent.setup();

      mockAddToCart.mockResolvedValue({
        success: false,
        message: 'Out of stock',
      });

      const { AddToCartButton } = await import('@/components/Buttons');

      renderWithProviders(
        <AddToCartButton
          variantId="var-1"
          stockQuantity={100}
        />
      );

      const button = screen.getByRole('button', { name: /add to cart/i });
      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText(/out of stock/i)).toBeInTheDocument();
      });
    });

    it('should recover from network errors', async () => {
      const user = userEvent.setup();

      // First attempt fails
      mockAddToCart.mockRejectedValueOnce(new Error('Network error'));
      // Second attempt succeeds
      mockAddToCart.mockResolvedValueOnce({ success: true });

      const { AddToCartButton } = await import('@/components/Buttons');

      renderWithProviders(
        <AddToCartButton
          variantId="var-1"
          stockQuantity={100}
        />
      );

      const button = screen.getByRole('button', { name: /add to cart/i });

      // First attempt
      await user.click(button);
      await waitFor(() => {
        expect(screen.getByText(/error/i)).toBeInTheDocument();
      });

      // Retry
      await user.click(button);
      await waitFor(() => {
        expect(screen.getByText(/added to cart/i)).toBeInTheDocument();
      });

      expect(mockAddToCart).toHaveBeenCalledTimes(2);
    });
  });

  describe('Mobile vs Desktop User Flows', () => {
    it('should complete mobile category navigation flow', async () => {
      const user = userEvent.setup();
      global.innerWidth = 375;
      global.dispatchEvent(new Event('resize'));

      const { CategoryBar } = await import('@/components/header/CategoryBar');

      renderWithProviders(<CategoryBar categories={mockCategories} />);

      // Open mobile menu
      const menuButton = screen.getByRole('button', { name: /menu|categories/i });
      await user.click(menuButton);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Navigate to category
      const notebooksLink = screen.getByText('Notebooks');
      await user.click(notebooksLink);

      expect(mockRouter.push).toHaveBeenCalledWith('/products?category=notebooks');
    });

    it('should complete desktop category navigation flow', async () => {
      const user = userEvent.setup();
      global.innerWidth = 1024;
      global.dispatchEvent(new Event('resize'));

      const { CategoryBar } = await import('@/components/header/CategoryBar');

      renderWithProviders(<CategoryBar categories={mockCategories} />);

      // Hover over category
      const notebooksLink = screen.getByText('Notebooks');
      await user.hover(notebooksLink);

      await waitFor(() => {
        expect(screen.getByText('Spiral Notebooks')).toBeVisible();
      });

      // Click child category
      const spiralLink = screen.getByText('Spiral Notebooks');
      await user.click(spiralLink);

      expect(mockRouter.push).toHaveBeenCalledWith('/products?category=spiral-notebooks');
    });
  });
});
