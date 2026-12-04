/** After the wizard creates options, the product edit screen shows them without a reload. */
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { useParams, useRouter } from "next/navigation";
import { userEvent, createMockProduct } from "@/tests/utils";

vi.mock("@/app/actions/products", () => ({
  getProductById: vi.fn(async () => ({
    success: true,
    data: createMockProduct({ id: "p1", sku: "SKU-1", categories: [], images: [] }),
  })),
  getCategoryTreeView: vi.fn(async () => ({ success: true, data: { categories: [] } })),
}));
vi.mock("@/app/actions/brands", () => ({
  getAdminBrands: vi.fn(async () => ({ success: true, data: { brands: [] } })),
}));
vi.mock("@/app/actions/admin", () => ({}));
vi.mock("@/app/actions/variants", () => ({
  bulkCreateVariants: vi.fn(async () => ({ success: true, data: { variants: [] } })),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const listLoads = vi.hoisted(() => vi.fn());
vi.mock("@/components/admin/VariantManagement", async () => {
  const { useEffect } = await import("react");
  return {
    VariantManagement: () => {
      useEffect(() => {
        listLoads();
      }, []);
      return <p>option list</p>;
    },
  };
});
vi.mock("@/components/admin/BulkVariantWizard", () => ({
  default: (props: { productSku: string; onGenerate: (variants: unknown[]) => Promise<void> }) => (
    <button onClick={() => props.onGenerate([{}])}>make for {props.productSku}</button>
  ),
}));

describe("product edit screen", () => {
  it("reads the option list again after bulk creation", async () => {
    vi.mocked(useParams).mockReturnValue({ id: "p1" });
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), refresh: vi.fn() } as never);
    const { default: Page } = await import("@/app/admin/products/[id]/page");
    render(<Page />);
    await screen.findByText("option list");
    // the effect runs just after the text appears
    await waitFor(() => expect(listLoads).toHaveBeenCalledTimes(1));
    await userEvent.click(screen.getByRole("button", { name: "make for SKU-1" }));
    await waitFor(() => expect(listLoads).toHaveBeenCalledTimes(2));
  });
});
