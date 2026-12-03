/** The bulk variant wizard, which the product edit screen uses to create sizes and colours. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { renderWithProviders, userEvent } from "@/tests/utils";
import BulkVariantWizard from "@/components/admin/BulkVariantWizard";
import type { BulkVariantInput } from "@/types/api";

const getProductVariants = vi.hoisted(() => vi.fn());
vi.mock("@/app/actions/variants", () => ({ getProductVariants }));

const onGenerate = vi.fn(async (_variants: BulkVariantInput[]) => {});
const onClose = vi.fn();
const wizard = (isOpen = true) => (
  <BulkVariantWizard
    isOpen={isOpen}
    onClose={onClose}
    productId="p1"
    productSku="IBD-osaka- 008"
    onGenerate={onGenerate}
  />
);
const open = () => renderWithProviders(wizard());

const next = () => userEvent.click(screen.getByRole("button", { name: /next/i }));
const add = async (placeholder: string, value: string) => {
  await userEvent.type(screen.getByPlaceholderText(placeholder), `${value}{Enter}`);
};
const setPrice = async (value: string) => {
  const price = screen.getByLabelText("Base Price (Rs.)");
  await userEvent.clear(price);
  await userEvent.type(price, value);
};
/** Walks to the review step with the given values. */
const toReview = async (values: { Size?: string[]; Color?: string[]; "Page Count"?: string[] }) => {
  for (const label of Object.keys(values)) {
    await userEvent.click(screen.getByRole("checkbox", { name: label }));
  }
  await next();
  for (const [label, list] of Object.entries(values)) {
    for (const value of list) await add(`Add ${label.toLowerCase()} value`, value);
  }
  await next();
  await setPrice("250");
  await next();
};
const generate = async (count: number) => {
  const button = screen.getByRole("button", { name: new RegExp(`^Generate ${count} Variant`) });
  await waitFor(() => expect(button).toBeEnabled());
  await userEvent.click(button);
  await waitFor(() => expect(onGenerate).toHaveBeenCalled());
  return onGenerate.mock.calls[0][0];
};
const skus = (made: BulkVariantInput[]) => made.map((variant) => variant.sku);
const has = (...variants: Array<{ sku: string; attributes: Record<string, string> }>) =>
  getProductVariants.mockResolvedValue({
    success: true,
    data: {
      variants: variants.map((v) => ({ sku: v.sku, attributes: JSON.stringify(v.attributes) })),
    },
  });

beforeEach(() => {
  onGenerate.mockReset();
  onGenerate.mockImplementation(async () => {});
  onClose.mockReset();
  has();
});

describe("BulkVariantWizard", () => {
  it("needs something that varies before going on", async () => {
    open();
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
    await userEvent.click(screen.getByRole("checkbox", { name: "Size" }));
    expect(screen.getByRole("button", { name: /next/i })).toBeEnabled();
  });

  it("creates one variant for every combination and closes", async () => {
    open();
    await toReview({ Size: ["A4", "A5"], Color: ["Red", "Blue"] });
    const made = await generate(4);
    expect(made[0]).toMatchObject({
      name: "A4 Red",
      sku: "IBD-OSAKA-008-A4-RED",
      price: 250,
      stockQuantity: 50,
      attributes: { size: "A4", color: "Red" },
    });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("gives colours that start alike their own SKUs", async () => {
    open();
    await toReview({ Color: ["Green", "Grey", "Light Blue", "Light Green"] });
    expect(skus(await generate(4))).toEqual([
      "IBD-OSAKA-008-GREEN",
      "IBD-OSAKA-008-GREY",
      "IBD-OSAKA-008-LIGHT-BLUE",
      "IBD-OSAKA-008-LIGHT-GREEN",
    ]);
  });

  it("starts empty again after creating", async () => {
    const view = open();
    await toReview({ Color: ["Red"] });
    await generate(1);
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    view.rerender(wizard(false));
    view.rerender(wizard(true));
    expect(await screen.findByText("Step 1 of 4")).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Color" })).not.toBeChecked();
  });

  it("does not create options the product already has", async () => {
    // saved earlier with the old short SKU
    has({ sku: "RED", attributes: { color: "red" } });
    open();
    await toReview({ Color: ["Red", "Green"] });
    expect(await screen.findByText(/already on this product.*Red/i)).toBeTruthy();
    expect(skus(await generate(1))).toEqual(["IBD-OSAKA-008-GREEN"]);
  });

  it("has nothing to create when every option exists", async () => {
    has({ sku: "RED", attributes: { color: "Red" } });
    open();
    await toReview({ Color: ["Red"] });
    expect(await screen.findByText(/already on this product/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Generate 0 Variants/ })).toBeDisabled();
  });

  it("numbers a SKU another option of the product already uses", async () => {
    has({ sku: "ibd-osaka-008-red", attributes: { color: "Maroon" } });
    open();
    await toReview({ Color: ["Red"] });
    expect(skus(await generate(1))).toEqual(["IBD-OSAKA-008-RED-2"]);
  });

  it("does not create anything when the existing options cannot be read", async () => {
    getProductVariants.mockResolvedValue({ success: false, message: "Server unavailable" });
    open();
    await toReview({ Color: ["Red"] });
    expect(await screen.findByText(/could not check/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Generate/ })).toBeDisabled();
  });

  it("takes each value once", async () => {
    open();
    await userEvent.click(screen.getByRole("checkbox", { name: "Color" }));
    await next();
    await add("Add color value", "Red");
    await add("Add color value", "red");
    expect(screen.getByText(/already added/i)).toBeTruthy();
    expect(screen.queryByText("red")).toBeNull();
  });

  it("takes only whole page counts and sends them as numbers", async () => {
    open();
    await userEvent.click(screen.getByRole("checkbox", { name: "Page Count" }));
    await next();
    await add("Add page count value", "many");
    expect(screen.getByText(/whole number/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
    await userEvent.clear(screen.getByPlaceholderText("Add page count value"));
    await add("Add page count value", "100");
    await next();
    await setPrice("250");
    await next();
    expect((await generate(1))[0].attributes).toEqual({ pageCount: 100 });
  });

  // The server never stores a variant's original price, so the wizard does not offer one
  it("does not ask for or send an original price", async () => {
    open();
    await userEvent.click(screen.getByRole("checkbox", { name: "Color" }));
    await next();
    await add("Add color value", "Red");
    await next();
    expect(screen.queryByText(/original price/i)).toBeNull();
    await setPrice("250");
    await next();
    expect((await generate(1))[0]).not.toHaveProperty("originalPrice");
  });

  it("needs a price above zero", async () => {
    open();
    await userEvent.click(screen.getByRole("checkbox", { name: "Color" }));
    await next();
    await add("Add color value", "Red");
    await next();
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
    expect(screen.getByText(/price above 0/i)).toBeTruthy();
    await setPrice("1");
    expect(screen.getByRole("button", { name: /next/i })).toBeEnabled();
  });

  it("stops above the 50 the server accepts", async () => {
    open();
    const sizes = Array.from({ length: 26 }, (_, i) => `S${i}`);
    await toReview({ Size: sizes, Color: ["Red", "Blue"] });
    expect(screen.getByText(/at most 50/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Generate 52/ })).toBeDisabled();
  }, 30000);

  it("stays open and says why when creating fails", async () => {
    onGenerate.mockImplementation(async () => {
      throw new Error("SKUs already exist: X");
    });
    open();
    await toReview({ Color: ["Red"] });
    await generate(1);
    expect(await screen.findByText("SKUs already exist: X")).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });
});
