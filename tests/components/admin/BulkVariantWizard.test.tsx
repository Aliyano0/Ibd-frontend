/** The bulk variant wizard, which the product edit screen uses to create sizes and colours. */
import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { renderWithProviders, userEvent } from "@/tests/utils";
import BulkVariantWizard from "@/components/admin/BulkVariantWizard";

const next = () => userEvent.click(screen.getByRole("button", { name: /next/i }));
const add = async (placeholder: string, value: string) => {
  await userEvent.type(screen.getByPlaceholderText(placeholder), `${value}{Enter}`);
};

const toReview = async () => {
  await userEvent.click(screen.getByRole("checkbox", { name: "Size" }));
  await userEvent.click(screen.getByRole("checkbox", { name: "Color" }));
  await next();
  await add("Add size value", "A4");
  await add("Add size value", "A5");
  await add("Add color value", "Red");
  await add("Add color value", "Blue");
  await next();
  const price = screen.getByLabelText("Base Price (Rs.)");
  await userEvent.clear(price);
  await userEvent.type(price, "250");
  await next();
};

describe("BulkVariantWizard", () => {
  it("needs something that varies before going on", async () => {
    renderWithProviders(
      <BulkVariantWizard isOpen onClose={vi.fn()} productId="p1" onGenerate={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
    await userEvent.click(screen.getByRole("checkbox", { name: "Size" }));
    expect(screen.getByRole("button", { name: /next/i })).toBeEnabled();
  });

  it("creates one variant for every combination and closes", async () => {
    const onGenerate = vi.fn(async () => {});
    const onClose = vi.fn();
    renderWithProviders(
      <BulkVariantWizard isOpen onClose={onClose} productId="p1" onGenerate={onGenerate} />,
    );
    await toReview();
    await userEvent.click(screen.getByRole("button", { name: "Generate 4 Variants" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const made = onGenerate.mock.calls[0] as unknown[];
    expect(made[0]).toHaveLength(4);
    expect((made[0] as unknown[])[0]).toMatchObject({
      name: "A4 Red",
      sku: "A4-RED",
      price: 250,
      stockQuantity: 50,
      attributes: { size: "A4", color: "Red" },
    });
  });

  it("stays open and says why when creating fails", async () => {
    const onClose = vi.fn();
    const onGenerate = vi.fn(async () => {
      throw new Error("SKU already exists");
    });
    renderWithProviders(
      <BulkVariantWizard isOpen onClose={onClose} productId="p1" onGenerate={onGenerate} />,
    );
    await toReview();
    await userEvent.click(screen.getByRole("button", { name: "Generate 4 Variants" }));
    expect(await screen.findByText("SKU already exists")).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });
});
