/** The single add/edit variant form on the admin product screen. */
import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { renderWithProviders, userEvent, createMockVariant } from "@/tests/utils";
import { VariantManagement } from "@/components/admin/VariantManagement";

const updateVariant = vi.hoisted(() => vi.fn(async () => ({ success: true })));
vi.mock("@/app/actions/variants", () => ({
  getProductVariants: vi.fn(async () => ({
    success: true,
    data: {
      variants: [
        {
          ...createMockVariant({ id: "v1", name: "Red", sku: "SKU-RED", price: 250 }),
          originalPrice: 300,
        },
      ],
    },
  })),
  createVariant: vi.fn(),
  updateVariant,
  deleteVariant: vi.fn(),
  setDefaultVariant: vi.fn(),
}));
vi.mock("@/app/actions/variant-images", () => ({
  getVariantImages: vi.fn(async () => ({ success: true, data: [] })),
  uploadVariantImages: vi.fn(),
  deleteVariantImage: vi.fn(),
}));

describe("variant form", () => {
  // The server never stores a variant's original price, so the form does not offer one
  it("does not ask for or send an original price", async () => {
    renderWithProviders(<VariantManagement productId="p1" />);
    await userEvent.click(await screen.findByRole("button", { name: /^edit$/i }));
    expect(screen.getByLabelText("Price *")).toBeTruthy();
    expect(screen.queryByText(/original price/i)).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /^(update|save)/i }));

    await waitFor(() => expect(updateVariant).toHaveBeenCalled());
    expect((updateVariant.mock.calls[0] as unknown[])[1]).not.toHaveProperty("originalPrice");
  });
});
