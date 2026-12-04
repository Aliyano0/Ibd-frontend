/** The variant edit form shows that its pictures are loading, and never another variant's (spec 055 follow-up). */
import { describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { VariantManagement } from "@/components/admin/VariantManagement";
import { getVariantImages } from "@/app/actions/variant-images";
import { createMockVariantImage } from "@/tests/utils";

const variant = (id: string, name: string) => ({
  id,
  productId: "p1",
  name,
  sku: id,
  price: 100,
  stockQuantity: 5,
  attributes: { color: name },
  isActive: true,
  isDefault: false,
});

vi.mock("@/app/actions/variants", () => ({
  getProductVariants: vi.fn(async () => ({
    success: true,
    message: "ok",
    data: { variants: [variant("v1", "Red"), variant("v2", "Blue")] },
  })),
  createVariant: vi.fn(),
  updateVariant: vi.fn(),
  deleteVariant: vi.fn(),
  setDefaultVariant: vi.fn(),
}));
vi.mock("@/app/actions/variant-images", () => ({
  getVariantImages: vi.fn(),
  uploadVariantImages: vi.fn(),
  deleteVariantImage: vi.fn(),
}));

const pictures = (alt: string) =>
  ({
    success: true,
    message: "ok",
    data: [createMockVariantImage({ id: alt, altText: alt })],
  }) as never;
const none = { success: true, message: "ok", data: [] } as never;

describe("variant edit form pictures", () => {
  it("says they are loading and ignores a late answer for the variant opened before", async () => {
    const answers: Array<(value: never) => void> = [];
    vi.mocked(getVariantImages).mockResolvedValue(none); // the list's previews
    render(<VariantManagement productId="p1" />);
    const edit = await screen.findAllByRole("button", { name: "Edit" });

    vi.mocked(getVariantImages).mockImplementation(
      () => new Promise((resolve) => answers.push(resolve)),
    );
    fireEvent.click(edit[0]);
    expect(screen.getByRole("status").textContent).toMatch(/loading images/i);
    expect(screen.queryByText(/no images yet/i)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Edit" })[1]);
    await act(async () => answers[1](pictures("blue photo")));
    await act(async () => answers[0](pictures("red photo")));

    expect(screen.getAllByAltText("blue photo").length).toBeGreaterThan(0);
    // The list row of the first variant may show its own picture; the form must not
    expect(screen.getByRole("button", { name: /add images/i })).toBeTruthy();
    const form = screen.getByRole("button", { name: /add images/i }).closest("form")!;
    expect(form.querySelector('img[alt="red photo"]')).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("says there are none once the answer is empty", async () => {
    vi.mocked(getVariantImages).mockResolvedValue(none);
    render(<VariantManagement productId="p1" />);
    fireEvent.click((await screen.findAllByRole("button", { name: "Edit" }))[0]);
    expect(await screen.findByText(/no images yet/i)).toBeTruthy();
  });
});
