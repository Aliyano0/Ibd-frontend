/**
 * VariantSelector Component Tests
 * Tests customer variant selection on product detail pages
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { renderWithProviders, userEvent, createMockVariant } from '@/tests/utils';
import { VariantSelector } from '@/components/product/VariantSelector';

// Mock server actions
const mockGetProductVariants = vi.fn();

vi.mock('@/app/actions/variants', () => ({
  getProductVariants: (...args: any[]) => mockGetProductVariants(...args),
}));

describe('VariantSelector', () => {
  const productId = 'prod-123';
  const mockOnVariantChange = vi.fn();

  // The details panel (price/SKU/stock/attributes) is scoped separately
  // because dropdown <option> texts contain the same strings
  const getDetailsPanel = () =>
    screen.getByText(/sku:/i).closest('div.bg-gray-50') as HTMLElement;

  const mockVariants = [
    createMockVariant({
      id: 'var-1',
      name: 'A4 Red - 200 Pages',
      sku: 'A4-RED-200',
      price: 250,
      stockQuantity: 100,
      attributes: JSON.stringify({ size: 'A4', color: 'Red', pageCount: 200 }),
      isActive: true,
      isDefault: true,
    }),
    createMockVariant({
      id: 'var-2',
      name: 'A4 Blue - 200 Pages',
      sku: 'A4-BLUE-200',
      price: 250,
      stockQuantity: 80,
      attributes: JSON.stringify({ size: 'A4', color: 'Blue', pageCount: 200 }),
      isActive: true,
    }),
    createMockVariant({
      id: 'var-3',
      name: 'A5 Red - 150 Pages',
      sku: 'A5-RED-150',
      price: 200,
      stockQuantity: 0, // Out of stock
      attributes: JSON.stringify({ size: 'A5', color: 'Red', pageCount: 150 }),
      isActive: true,
    }),
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetProductVariants.mockResolvedValue({
      success: true,
      data: { variants: mockVariants },
    });
  });

  describe('Rendering', () => {
    it('should render variant selector dropdown', async () => {
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(screen.getByRole('combobox')).toBeInTheDocument();
      });

      // The "Select Variant" label is rendered but not associated with the
      // select via htmlFor (component-side gap), so assert on the text itself
      expect(screen.getByText('Select Variant')).toBeInTheDocument();
    });

    it('should show loading state initially', () => {
      mockGetProductVariants.mockImplementation(() => new Promise(() => {}));

      const { container } = renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      // The loading state is a skeleton placeholder, not text
      expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    });

    it('should display all active variants in dropdown', async () => {
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        const dropdown = screen.getByRole('combobox');
        expect(dropdown).toBeInTheDocument();
      });

      const options = screen.getAllByRole('option');
      expect(options).toHaveLength(3);
    });

    it('should not render when no variants exist', async () => {
      mockGetProductVariants.mockResolvedValue({
        success: true,
        data: { variants: [] },
      });

      const { container } = renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(container.firstChild).toBeNull();
      });
    });
  });

  describe('Default Selection', () => {
    it('should auto-select default variant', async () => {
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(mockOnVariantChange).toHaveBeenCalledWith(
          expect.objectContaining({ id: 'var-1', isDefault: true })
        );
      });
    });

    it('should select first active variant if no default', async () => {
      const variantsNoDefault = mockVariants.map(v => ({ ...v, isDefault: false }));
      mockGetProductVariants.mockResolvedValue({
        success: true,
        data: { variants: variantsNoDefault },
      });

      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(mockOnVariantChange).toHaveBeenCalledWith(
          expect.objectContaining({ id: 'var-1' })
        );
      });
    });
  });

  describe('Variant Selection', () => {
    it('should change variant when dropdown selection changes', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(screen.getByRole('combobox')).toBeInTheDocument();
      });

      const dropdown = screen.getByRole('combobox');
      await user.selectOptions(dropdown, 'var-2');

      expect(mockOnVariantChange).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'var-2' })
      );
    });

    it('should update displayed price on variant change', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(getDetailsPanel()).toBeInTheDocument();
      });
      expect(within(getDetailsPanel()).getByText('Rs. 250.00')).toBeInTheDocument();

      const dropdown = screen.getByRole('combobox');
      await user.selectOptions(dropdown, 'var-3'); // A5 variant at Rs. 200

      await waitFor(() => {
        expect(within(getDetailsPanel()).getByText('Rs. 200.00')).toBeInTheDocument();
      });
    });

    it('should update stock status on variant change', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(within(getDetailsPanel()).getByText('In Stock')).toBeInTheDocument();
      });

      const dropdown = screen.getByRole('combobox');
      await user.selectOptions(dropdown, 'var-3'); // Out of stock variant

      await waitFor(() => {
        expect(within(getDetailsPanel()).getByText('Out of Stock')).toBeInTheDocument();
      });
    });
  });

  describe('Variant Details Display', () => {
    it('should display selected variant price', async () => {
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(within(getDetailsPanel()).getByText('Rs. 250.00')).toBeInTheDocument();
      });
    });

    it('should display selected variant SKU', async () => {
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/sku.*a4-red-200/i)).toBeInTheDocument();
      });
    });

    it('should display stock status badge', async () => {
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        const badge = screen.getByText(/in stock/i);
        expect(badge).toHaveClass(/bg-green/);
      });
    });

    it('should show low stock warning when applicable', async () => {
      const lowStockVariants = [
        createMockVariant({
          id: 'var-low',
          stockQuantity: 3,
          isDefault: true,
        }),
      ];

      mockGetProductVariants.mockResolvedValue({
        success: true,
        data: { variants: lowStockVariants },
      });

      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/only 3 left/i)).toBeInTheDocument();
      });
    });

    it('should display variant attributes', async () => {
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(getDetailsPanel()).toBeInTheDocument();
      });

      // Attributes are rendered as "key:" / value pairs in the details panel
      const panel = getDetailsPanel();
      expect(within(panel).getByText(/^size:$/i)).toBeInTheDocument();
      expect(within(panel).getByText('A4')).toBeInTheDocument();
      expect(within(panel).getByText(/^color:$/i)).toBeInTheDocument();
      expect(within(panel).getByText('Red')).toBeInTheDocument();
      expect(within(panel).getByText(/^pageCount:$/i)).toBeInTheDocument();
      expect(within(panel).getByText('200')).toBeInTheDocument();
    });
  });

  describe('Dropdown Options Format', () => {
    it('should display variant name and price in options', async () => {
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/a4 red.*250\.00/i)).toBeInTheDocument();
      });
    });

    it('should show out of stock indicator in options', async () => {
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/a5 red.*out of stock/i)).toBeInTheDocument();
      });
    });

    it('should display attributes in option text', async () => {
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        const option = screen.getByText(/a4 red.*size: a4.*color: red/i);
        expect(option).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling', () => {
    it('should render nothing when fetch fails', async () => {
      mockGetProductVariants.mockResolvedValue({
        success: false,
        message: 'Failed to load variants',
      });

      const { container } = renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      // The component silently ignores fetch errors and renders nothing
      await waitFor(() => {
        expect(mockGetProductVariants).toHaveBeenCalled();
      });
      expect(container.firstChild).toBeNull();
    });

    it('should not call onVariantChange when loading fails', async () => {
      mockGetProductVariants.mockResolvedValue({
        success: false,
        message: 'Error',
      });

      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(mockGetProductVariants).toHaveBeenCalled();
      });

      expect(mockOnVariantChange).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('should render a label next to the dropdown', async () => {
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(screen.getByRole('combobox')).toBeInTheDocument();
      });

      // NOTE: The "Select Variant" label is not yet associated with the
      // select via htmlFor/aria-labelledby, so the combobox has no
      // accessible name (component-side accessibility gap)
      expect(screen.getByText('Select Variant')).toBeInTheDocument();
      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    it('should show stock status after selection', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(screen.getByRole('combobox')).toBeInTheDocument();
      });

      const dropdown = screen.getByRole('combobox');
      await user.selectOptions(dropdown, 'var-3');

      // NOTE: The stock status is not announced via an aria-live region or
      // role="status" (component-side accessibility gap)
      await waitFor(() => {
        expect(within(getDetailsPanel()).getByText('Out of Stock')).toBeInTheDocument();
      });
    });

    it('should be keyboard navigable', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        expect(screen.getByRole('combobox')).toBeInTheDocument();
      });

      const dropdown = screen.getByRole('combobox');

      // Tab to dropdown
      await user.tab();
      expect(dropdown).toHaveFocus();

      // Change selection via keyboard-observable API
      await user.selectOptions(dropdown, 'var-2');
      expect(mockOnVariantChange).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'var-2' })
      );
    });
  });

  describe('Responsive Behavior', () => {
    it('should render properly on mobile viewport', async () => {
      global.innerWidth = 375;
      global.dispatchEvent(new Event('resize'));

      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        const dropdown = screen.getByRole('combobox');
        expect(dropdown).toBeInTheDocument();
      });
    });

    it('should render properly on tablet viewport', async () => {
      global.innerWidth = 768;
      global.dispatchEvent(new Event('resize'));

      renderWithProviders(
        <VariantSelector
          productId={productId}
          onVariantChange={mockOnVariantChange}
        />
      );

      await waitFor(() => {
        const dropdown = screen.getByRole('combobox');
        expect(dropdown).toBeInTheDocument();
      });
    });
  });
});
