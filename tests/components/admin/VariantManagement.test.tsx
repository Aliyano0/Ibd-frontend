/**
 * VariantManagement Component Tests
 * Tests admin variant CRUD operations
 *
 * NOTE: These tests are aligned with the actual VariantManagement implementation:
 * - The loading state is a spinner (no "Loading" text)
 * - Prices are rendered as "Rs. 250.00"
 * - Form fields have no label associations, so inputs are found via
 *   their placeholders
 * - updateVariant receives the full variant payload (not just { attributes })
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { renderWithProviders, userEvent, createMockVariant } from "@/tests/utils";
import { VariantManagement } from "@/components/admin/VariantManagement";

// Mock server actions
const mockGetProductVariants = vi.fn();
const mockCreateVariant = vi.fn();
const mockUpdateVariant = vi.fn();
const mockDeleteVariant = vi.fn();
const mockSetDefaultVariant = vi.fn();

vi.mock("@/app/actions/variants", () => ({
  getProductVariants: (...args: unknown[]) => mockGetProductVariants(...args),
  createVariant: (...args: unknown[]) => mockCreateVariant(...args),
  updateVariant: (...args: unknown[]) => mockUpdateVariant(...args),
  deleteVariant: (...args: unknown[]) => mockDeleteVariant(...args),
  setDefaultVariant: (...args: unknown[]) => mockSetDefaultVariant(...args),
}));

vi.mock("@/app/actions/variant-images", () => ({
  getVariantImages: vi.fn(() => Promise.resolve({ success: true, data: [] })),
}));

describe("VariantManagement", () => {
  const mockProductId = "prod-123";

  const mockVariants = [
    createMockVariant({
      id: "var-1",
      name: "A4 Red 200 Pages",
      sku: "A4-RED-200",
      price: 250,
      stockQuantity: 100,
      attributes: JSON.stringify({ size: "A4", color: "Red", pageCount: 200 }),
      isDefault: true,
    }),
    createMockVariant({
      id: "var-2",
      name: "A5 Blue 150 Pages",
      sku: "A5-BLUE-150",
      price: 200,
      stockQuantity: 80,
      attributes: JSON.stringify({ size: "A5", color: "Blue", pageCount: 150 }),
      isDefault: false,
    }),
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetProductVariants.mockResolvedValue({
      success: true,
      data: { variants: mockVariants },
    });
  });

  describe("Rendering", () => {
    it("should render variant list", async () => {
      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
        expect(screen.getByText("A5 Blue 150 Pages")).toBeInTheDocument();
      });
    });

    it("should show loading spinner initially", () => {
      mockGetProductVariants.mockImplementation(
        () => new Promise(() => {}), // Never resolves
      );

      const { container } = renderWithProviders(<VariantManagement productId={mockProductId} />);

      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    });

    it("should show error message on fetch failure", async () => {
      mockGetProductVariants.mockResolvedValue({
        success: false,
        message: "Failed to load variants",
      });

      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText(/failed to load variants/i)).toBeInTheDocument();
      });
    });

    it("should display variant details correctly", async () => {
      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      // SKU, price and stock are rendered inside label + value pairs
      expect(screen.getByText(/A4-RED-200/)).toBeInTheDocument();
      expect(
        screen.getByText((_, el) => el?.textContent === "Price: Rs. 250.00"),
      ).toBeInTheDocument();
      expect(screen.getByText((_, el) => el?.textContent === "Stock: 100")).toBeInTheDocument();
    });

    it("should show default badge on default variant", async () => {
      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      expect(screen.getByText("Default")).toBeInTheDocument();
      // The default variant should not have a "Set Default" button
      const setDefaultButtons = screen.getAllByRole("button", { name: /set default/i });
      expect(setDefaultButtons).toHaveLength(1);
    });

    it("should show variant attributes as a formatted string", async () => {
      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText(/size: A4, color: Red, pageCount: 200/)).toBeInTheDocument();
      });
    });

    it("should show active badge for active variants", async () => {
      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        const badges = screen.getAllByText("Active");
        expect(badges).toHaveLength(2);
      });
    });

    it("should show empty state when no variants exist", async () => {
      mockGetProductVariants.mockResolvedValue({
        success: true,
        data: { variants: [] },
      });

      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText(/no variants yet/i)).toBeInTheDocument();
      });
    });
  });

  describe("Create Variant", () => {
    it("should open modal when Add Variant button is clicked", async () => {
      const user = userEvent.setup();
      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      await user.click(screen.getByRole("button", { name: /\+ add variant/i }));

      expect(screen.getByRole("heading", { name: /add variant/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /create variant/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
    });

    it("should close modal when Cancel is clicked", async () => {
      const user = userEvent.setup();
      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      await user.click(screen.getByRole("button", { name: /\+ add variant/i }));
      expect(screen.getByRole("heading", { name: /add variant/i })).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: /cancel/i }));

      expect(screen.queryByRole("heading", { name: /add variant/i })).not.toBeInTheDocument();
    });

    it("should create variant with valid data", async () => {
      const user = userEvent.setup();
      mockCreateVariant.mockResolvedValue({ success: true });

      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      await user.click(screen.getByRole("button", { name: /\+ add variant/i }));

      await user.type(screen.getByPlaceholderText("e.g., Large - Blue"), "A4 Red");
      await user.type(screen.getByPlaceholderText("Unique SKU"), "A4-RED");
      await user.type(screen.getByPlaceholderText("0.00"), "250");
      await user.type(screen.getByPlaceholderText("0"), "100");

      await user.click(screen.getByRole("button", { name: /create variant/i }));

      await waitFor(() => {
        expect(mockCreateVariant).toHaveBeenCalledWith(
          expect.objectContaining({
            productId: mockProductId,
            name: "A4 Red",
            sku: "A4-RED",
            price: 250,
            stockQuantity: 100,
          }),
        );
      });
    });

    it("should show success message after creating variant", async () => {
      const user = userEvent.setup();
      mockCreateVariant.mockResolvedValue({ success: true });

      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      await user.click(screen.getByRole("button", { name: /\+ add variant/i }));
      await user.type(screen.getByPlaceholderText("e.g., Large - Blue"), "A4 Red");
      await user.type(screen.getByPlaceholderText("Unique SKU"), "A4-RED");
      await user.type(screen.getByPlaceholderText("0.00"), "250");
      await user.type(screen.getByPlaceholderText("0"), "100");
      await user.click(screen.getByRole("button", { name: /create variant/i }));

      await waitFor(() => {
        expect(screen.getByText("Variant created")).toBeInTheDocument();
      });
    });

    it("should require name, sku, price and stock fields", async () => {
      const user = userEvent.setup();
      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      await user.click(screen.getByRole("button", { name: /\+ add variant/i }));

      // HTML5 required attributes prevent submission of the empty form
      expect(screen.getByPlaceholderText("e.g., Large - Blue")).toBeRequired();
      expect(screen.getByPlaceholderText("Unique SKU")).toBeRequired();
      expect(screen.getByPlaceholderText("0.00")).toBeRequired();
      expect(screen.getByPlaceholderText("0")).toBeRequired();

      await user.click(screen.getByRole("button", { name: /create variant/i }));
      expect(mockCreateVariant).not.toHaveBeenCalled();
    });

    it("should handle create error gracefully", async () => {
      const user = userEvent.setup();
      mockCreateVariant.mockResolvedValue({
        success: false,
        message: "SKU already exists",
      });

      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      await user.click(screen.getByRole("button", { name: /\+ add variant/i }));
      await user.type(screen.getByPlaceholderText("e.g., Large - Blue"), "A4 Red");
      await user.type(screen.getByPlaceholderText("Unique SKU"), "A4-RED");
      await user.type(screen.getByPlaceholderText("0.00"), "250");
      await user.type(screen.getByPlaceholderText("0"), "100");
      await user.click(screen.getByRole("button", { name: /create variant/i }));

      // The error is rendered both on the page and inside the modal
      await waitFor(() => {
        expect(screen.getAllByText(/SKU already exists/i).length).toBeGreaterThan(0);
      });
    });
  });

  describe("Update Variant", () => {
    it("should open edit modal when Edit button is clicked", async () => {
      const user = userEvent.setup();
      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      const editButtons = screen.getAllByRole("button", { name: /edit/i });
      await user.click(editButtons[0]);

      await waitFor(() => {
        expect(screen.getByRole("heading", { name: /edit variant/i })).toBeInTheDocument();
      });

      // The form should be prefilled with the variant's data
      expect(screen.getByPlaceholderText("e.g., Large - Blue")).toHaveValue("A4 Red 200 Pages");
      expect(screen.getByPlaceholderText("Unique SKU")).toHaveValue("A4-RED-200");
      expect(screen.getByPlaceholderText("0.00")).toHaveValue(250);
      expect(screen.getByPlaceholderText("0")).toHaveValue(100);
    });

    it("should update variant with modified data", async () => {
      const user = userEvent.setup();
      mockUpdateVariant.mockResolvedValue({ success: true });

      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      const editButtons = screen.getAllByRole("button", { name: /edit/i });
      await user.click(editButtons[0]);

      const priceInput = screen.getByPlaceholderText("0.00");
      await user.clear(priceInput);
      await user.type(priceInput, "300");

      await user.click(screen.getByRole("button", { name: /update variant/i }));

      await waitFor(() => {
        expect(mockUpdateVariant).toHaveBeenCalledWith(
          "var-1",
          expect.objectContaining({
            price: 300,
            name: "A4 Red 200 Pages",
          }),
        );
      });
    });

    it("should show success message after updating variant", async () => {
      const user = userEvent.setup();
      mockUpdateVariant.mockResolvedValue({ success: true });

      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      const editButtons = screen.getAllByRole("button", { name: /edit/i });
      await user.click(editButtons[0]);
      await user.click(screen.getByRole("button", { name: /update variant/i }));

      await waitFor(() => {
        expect(screen.getByText("Variant updated")).toBeInTheDocument();
      });
    });

    it("should handle update error gracefully", async () => {
      const user = userEvent.setup();
      mockUpdateVariant.mockResolvedValue({
        success: false,
        message: "Update failed",
      });

      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      const editButtons = screen.getAllByRole("button", { name: /edit/i });
      await user.click(editButtons[0]);
      await user.click(screen.getByRole("button", { name: /update variant/i }));

      // The error is rendered both on the page and inside the modal
      await waitFor(() => {
        expect(screen.getAllByText(/update failed/i).length).toBeGreaterThan(0);
      });
    });
  });

  describe("Delete Variant", () => {
    it("should show confirmation before deleting", async () => {
      const user = userEvent.setup();
      const confirmSpy = vi.fn(() => false);
      vi.stubGlobal("confirm", confirmSpy);

      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      const deleteButtons = screen.getAllByRole("button", { name: /delete/i });
      await user.click(deleteButtons[1]); // Delete second variant

      expect(confirmSpy).toHaveBeenCalledWith('Delete variant "A5 Blue 150 Pages"?');
      expect(mockDeleteVariant).not.toHaveBeenCalled();
    });

    it("should delete variant when confirmed", async () => {
      const user = userEvent.setup();
      vi.stubGlobal(
        "confirm",
        vi.fn(() => true),
      );
      mockDeleteVariant.mockResolvedValue({ success: true });

      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      const deleteButtons = screen.getAllByRole("button", { name: /delete/i });
      await user.click(deleteButtons[1]); // Delete second variant

      await waitFor(() => {
        expect(mockDeleteVariant).toHaveBeenCalledWith("var-2");
      });
    });

    it("should show success message after deleting", async () => {
      const user = userEvent.setup();
      vi.stubGlobal(
        "confirm",
        vi.fn(() => true),
      );
      mockDeleteVariant.mockResolvedValue({ success: true });

      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      const deleteButtons = screen.getAllByRole("button", { name: /delete/i });
      await user.click(deleteButtons[1]);

      await waitFor(() => {
        expect(screen.getByText("Variant deleted")).toBeInTheDocument();
      });
    });

    it("should handle delete error gracefully", async () => {
      const user = userEvent.setup();
      vi.stubGlobal(
        "confirm",
        vi.fn(() => true),
      );
      mockDeleteVariant.mockResolvedValue({
        success: false,
        message: "Cannot delete default variant",
      });

      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      const deleteButtons = screen.getAllByRole("button", { name: /delete/i });
      await user.click(deleteButtons[0]);

      await waitFor(() => {
        expect(screen.getByText(/cannot delete default variant/i)).toBeInTheDocument();
      });
    });
  });

  describe("Set Default Variant", () => {
    it("should set variant as default", async () => {
      const user = userEvent.setup();
      mockSetDefaultVariant.mockResolvedValue({ success: true });

      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A5 Blue 150 Pages")).toBeInTheDocument();
      });

      // Only the non-default variant has a "Set Default" button
      const setDefaultButtons = screen.getAllByRole("button", { name: /set default/i });
      expect(setDefaultButtons).toHaveLength(1);
      await user.click(setDefaultButtons[0]);

      await waitFor(() => {
        expect(mockSetDefaultVariant).toHaveBeenCalledWith(mockProductId, "var-2");
      });
    });

    it("should show success message after setting default", async () => {
      const user = userEvent.setup();
      mockSetDefaultVariant.mockResolvedValue({ success: true });

      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A5 Blue 150 Pages")).toBeInTheDocument();
      });

      const setDefaultButtons = screen.getAllByRole("button", { name: /set default/i });
      await user.click(setDefaultButtons[0]);

      await waitFor(() => {
        expect(screen.getByText("Default variant updated")).toBeInTheDocument();
      });
    });
  });

  describe("Variant Attributes", () => {
    it("should display variant attributes correctly", async () => {
      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText(/size: A4, color: Red, pageCount: 200/i)).toBeInTheDocument();
        expect(screen.getByText(/size: A5, color: Blue, pageCount: 150/i)).toBeInTheDocument();
      });
    });

    it("should allow editing attributes", async () => {
      const user = userEvent.setup();
      mockUpdateVariant.mockResolvedValue({ success: true });

      renderWithProviders(<VariantManagement productId={mockProductId} />);

      await waitFor(() => {
        expect(screen.getByText("A4 Red 200 Pages")).toBeInTheDocument();
      });

      const editButtons = screen.getAllByRole("button", { name: /edit/i });
      await user.click(editButtons[0]);

      // Update color attribute (found via placeholder since labels
      // are not associated with inputs)
      const colorInput = screen.getByPlaceholderText("e.g., Blue, Red");
      expect(colorInput).toHaveValue("Red");
      await user.clear(colorInput);
      await user.type(colorInput, "Blue");

      await user.click(screen.getByRole("button", { name: /update variant/i }));

      await waitFor(() => {
        expect(mockUpdateVariant).toHaveBeenCalledWith(
          "var-1",
          expect.objectContaining({
            attributes: expect.objectContaining({ color: "Blue" }),
          }),
        );
      });
    });
  });
});
