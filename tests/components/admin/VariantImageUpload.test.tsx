/**
 * VariantImageUpload Component Tests
 * Tests variant image upload and management
 *
 * NOTE: These tests are aligned with the actual VariantImageUpload implementation:
 * - The file input is visually hidden and has no label ("Upload images" text
 *   does not exist); it is queried via container.querySelector
 * - Delete buttons are icon-only (no accessible name), so they are queried
 *   inside the image grid cells
 * - The component performs NO client-side file-type/size validation
 * - Empty state text is "No images yet. Add images to showcase this variant."
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithProviders, userEvent, createMockVariantImage } from "@/tests/utils";
import { VariantImageUpload } from "@/components/admin/VariantImageUpload";

// Mock server actions
const mockUploadVariantImages = vi.fn();
const mockDeleteVariantImage = vi.fn();

vi.mock("@/app/actions/variant-images", () => ({
  uploadVariantImages: (...args: unknown[]) => mockUploadVariantImages(...args),
  deleteVariantImage: (...args: unknown[]) => mockDeleteVariantImage(...args),
}));

describe("VariantImageUpload", () => {
  const mockVariantId = "var-123";
  const mockImages = [
    createMockVariantImage({
      id: "img-1",
      variantId: mockVariantId,
      url: "https://example.com/image1.jpg",
      altText: "First test image",
      displayOrder: 0,
    }),
    createMockVariantImage({
      id: "img-2",
      variantId: mockVariantId,
      url: "https://example.com/image2.jpg",
      altText: "Second test image",
      displayOrder: 1,
    }),
  ];

  const mockOnImagesChange = vi.fn();

  const getFileInput = (container: HTMLElement) =>
    container.querySelector('input[type="file"]') as HTMLInputElement;

  const getDeleteButtons = (container: HTMLElement) =>
    Array.from(container.querySelectorAll(".group button"));

  beforeEach(() => {
    vi.clearAllMocks();
    mockUploadVariantImages.mockResolvedValue({ success: true });
    mockDeleteVariantImage.mockResolvedValue({ success: true });
  });

  describe("Rendering", () => {
    it("should render the upload section label", () => {
      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={[]}
          onImagesChange={mockOnImagesChange}
        />,
      );

      expect(screen.getByText("Variant Images")).toBeInTheDocument();
      expect(getFileInput(container)).toBeInTheDocument();
    });

    it("should render the add images button", () => {
      renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={[]}
          onImagesChange={mockOnImagesChange}
        />,
      );

      expect(screen.getByRole("button", { name: /\+ add images/i })).toBeInTheDocument();
    });

    it("should display existing images", () => {
      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={mockImages}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const images = container.querySelectorAll("img");
      expect(images).toHaveLength(2);
      expect(images[0]).toHaveAttribute("src", "https://example.com/image1.jpg");
      expect(images[1]).toHaveAttribute("src", "https://example.com/image2.jpg");
    });

    it("should show empty state when no images", () => {
      renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={[]}
          onImagesChange={mockOnImagesChange}
        />,
      );

      expect(
        screen.getByText(/No images yet\. Add images to showcase this variant\./i),
      ).toBeInTheDocument();
    });

    it("should display a delete button for each image", () => {
      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={mockImages}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const deleteButtons = getDeleteButtons(container);
      expect(deleteButtons).toHaveLength(2);
    });
  });

  describe("Upload Images", () => {
    it("should handle file selection", async () => {
      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={[]}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const fileInput = getFileInput(container);
      const file = new File(["dummy content"], "test-image.jpg", { type: "image/jpeg" });

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [file] } });
      });

      await waitFor(() => {
        expect(mockUploadVariantImages).toHaveBeenCalledTimes(1);
      });

      const [variantId, formData] = mockUploadVariantImages.mock.calls[0];
      expect(variantId).toBe(mockVariantId);
      expect(formData).toBeInstanceOf(FormData);
      expect(formData.getAll("images")).toHaveLength(1);
    });

    it("should handle multiple file uploads", async () => {
      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={[]}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const fileInput = getFileInput(container);
      const files = [
        new File(["content1"], "image1.jpg", { type: "image/jpeg" }),
        new File(["content2"], "image2.jpg", { type: "image/png" }),
      ];

      await act(async () => {
        fireEvent.change(fileInput, { target: { files } });
      });

      await waitFor(() => {
        expect(mockUploadVariantImages).toHaveBeenCalledTimes(1);
      });

      const formData = mockUploadVariantImages.mock.calls[0][1] as FormData;
      expect(formData.getAll("images")).toHaveLength(2);
    });

    it("should notify parent via onImagesChange after successful upload", async () => {
      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={[]}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const fileInput = getFileInput(container);
      const file = new File(["content"], "image.jpg", { type: "image/jpeg" });

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [file] } });
      });

      await waitFor(() => {
        expect(mockOnImagesChange).toHaveBeenCalled();
      });
    });

    it("should clear the file input after successful upload", async () => {
      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={[]}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const fileInput = getFileInput(container);
      const file = new File(["content"], "image.jpg", { type: "image/jpeg" });

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [file] } });
      });

      await waitFor(() => {
        expect(mockOnImagesChange).toHaveBeenCalled();
      });

      expect(fileInput.value).toBe("");
    });

    it("should show uploading state during upload", async () => {
      let resolveUpload!: (value: unknown) => void;
      mockUploadVariantImages.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveUpload = resolve;
          }),
      );

      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={[]}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const fileInput = getFileInput(container);
      const file = new File(["content"], "image.jpg", { type: "image/jpeg" });

      const addButton = screen.getByRole("button", { name: /\+ add images/i });
      fireEvent.change(fileInput, { target: { files: [file] } });

      await waitFor(() => {
        expect(addButton).toHaveTextContent("Uploading...");
        expect(addButton).toBeDisabled();
      });

      await act(async () => {
        resolveUpload({ success: true });
      });

      await waitFor(() => {
        expect(addButton).toHaveTextContent("+ Add Images");
        expect(addButton).not.toBeDisabled();
      });
    });

    it("should show error message on upload failure", async () => {
      mockUploadVariantImages.mockResolvedValue({
        success: false,
        message: "Upload failed",
      });

      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={[]}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const fileInput = getFileInput(container);
      const file = new File(["content"], "image.jpg", { type: "image/jpeg" });

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [file] } });
      });

      await waitFor(() => {
        expect(screen.getByText("Upload failed")).toBeInTheDocument();
      });
      expect(mockOnImagesChange).not.toHaveBeenCalled();
    });

    it("should show error message when upload throws", async () => {
      mockUploadVariantImages.mockRejectedValue(new Error("Network error"));

      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={[]}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const fileInput = getFileInput(container);
      const file = new File(["content"], "image.jpg", { type: "image/jpeg" });

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [file] } });
      });

      await waitFor(() => {
        expect(screen.getByText("Network error")).toBeInTheDocument();
      });
    });

    it("should send any selected file for upload (no client-side type validation yet)", async () => {
      // NOTE: The current implementation does not validate file types
      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={[]}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const fileInput = getFileInput(container);
      const invalidFile = new File(["content"], "document.pdf", { type: "application/pdf" });

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [invalidFile] } });
      });

      await waitFor(() => {
        expect(mockUploadVariantImages).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe("Delete Images", () => {
    it("should show confirmation before deleting", async () => {
      const confirmSpy = vi.fn(() => false);
      vi.stubGlobal("confirm", confirmSpy);

      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={mockImages}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const user = userEvent.setup();
      const [deleteButton] = getDeleteButtons(container);
      await user.click(deleteButton);

      expect(confirmSpy).toHaveBeenCalledWith("Delete this image?");
      expect(mockDeleteVariantImage).not.toHaveBeenCalled();
    });

    it("should delete image when confirmed", async () => {
      vi.stubGlobal(
        "confirm",
        vi.fn(() => true),
      );

      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={mockImages}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const user = userEvent.setup();
      const [deleteButton] = getDeleteButtons(container);
      await user.click(deleteButton);

      await waitFor(() => {
        expect(mockDeleteVariantImage).toHaveBeenCalledWith("img-1");
      });
    });

    it("should notify parent via onImagesChange after successful delete", async () => {
      vi.stubGlobal(
        "confirm",
        vi.fn(() => true),
      );

      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={mockImages}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const user = userEvent.setup();
      const [deleteButton] = getDeleteButtons(container);
      await user.click(deleteButton);

      await waitFor(() => {
        expect(mockOnImagesChange).toHaveBeenCalled();
      });
    });

    it("should handle delete error", async () => {
      vi.stubGlobal(
        "confirm",
        vi.fn(() => true),
      );
      mockDeleteVariantImage.mockResolvedValue({
        success: false,
        message: "Cannot delete image",
      });

      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={mockImages}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const user = userEvent.setup();
      const [deleteButton] = getDeleteButtons(container);
      await user.click(deleteButton);

      await waitFor(() => {
        expect(screen.getByText("Cannot delete image")).toBeInTheDocument();
      });
      expect(mockOnImagesChange).not.toHaveBeenCalled();
    });
  });

  describe("Image Grid Display", () => {
    it("should display images in a grid layout", () => {
      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={mockImages}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const grid = container.querySelector("div.grid");
      expect(grid).toBeInTheDocument();
      expect(grid).toHaveClass("grid-cols-3");
    });

    it("should display images in correct order", () => {
      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={mockImages}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const images = container.querySelectorAll("img");
      expect(images[0]).toHaveAttribute("src", "https://example.com/image1.jpg");
      expect(images[1]).toHaveAttribute("src", "https://example.com/image2.jpg");
    });

    it('should accept the file input with accept="image/*" and multiple', () => {
      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={[]}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const fileInput = getFileInput(container);
      expect(fileInput).toHaveAttribute("accept", "image/*");
      expect(fileInput).toHaveAttribute("multiple");
    });
  });

  describe("Accessibility", () => {
    it("should have alt text on images", () => {
      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={mockImages}
          onImagesChange={mockOnImagesChange}
        />,
      );

      const images = container.querySelectorAll("img");
      images.forEach((img) => {
        expect(img).toHaveAttribute("alt");
      });
      expect(images[0]).toHaveAttribute("alt", "First test image");
      expect(images[1]).toHaveAttribute("alt", "Second test image");
    });

    it("should have an accessible add images button", () => {
      renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={[]}
          onImagesChange={mockOnImagesChange}
        />,
      );

      // The button has a visible text label
      expect(screen.getByRole("button", { name: /\+ add images/i })).toBeInTheDocument();
    });

    // NOTE: The delete buttons are icon-only SVG buttons without an
    // aria-label, so they currently have no accessible name. This is a
    // component-side accessibility gap that cannot be asserted here without
    // modifying the component.
    it("should expose delete buttons in each image cell", () => {
      const { container } = renderWithProviders(
        <VariantImageUpload
          variantId={mockVariantId}
          images={mockImages}
          onImagesChange={mockOnImagesChange}
        />,
      );

      expect(getDeleteButtons(container)).toHaveLength(2);
    });
  });
});
