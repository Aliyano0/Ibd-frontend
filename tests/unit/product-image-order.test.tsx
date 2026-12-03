/** Dragging a product picture on the admin edit screen saves the new order (spec 055 follow-up). */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { userEvent, createMockProduct } from "@/tests/utils";
import { arrangeImages, imageOrderChanges } from "@/lib/imageOrder";

const picture = (id: string, displayOrder: number) => ({
  id,
  productId: "p1",
  url: `https://example.com/${id}.jpg`,
  altText: id,
  displayOrder,
});

describe("imageOrderChanges", () => {
  it("lists only the pictures whose place changes", () => {
    const stored = [picture("a", 0), picture("b", 1), picture("c", 2)];
    expect(imageOrderChanges(stored, [stored[0], stored[2], stored[1]])).toEqual([
      { id: "c", displayOrder: 1 },
      { id: "b", displayOrder: 2 },
    ]);
    expect(imageOrderChanges(stored, stored)).toEqual([]);
  });

  it("gives every picture its own place when stored places repeat", () => {
    const stored = [picture("a", 0), picture("b", 0), picture("c", 1)];
    expect(imageOrderChanges(stored, [stored[1], stored[0], stored[2]])).toEqual([
      { id: "a", displayOrder: 1 },
      { id: "c", displayOrder: 2 },
    ]);
  });

  it("arranges the pictures as dragged", () => {
    const stored = [picture("a", 0), picture("b", 1)];
    expect(arrangeImages(stored, [{ id: "b" }, { id: "a" }])).toEqual([
      picture("b", 0),
      picture("a", 1),
    ]);
  });
});

const api = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api-client", () => ({ apiClient: api }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));

describe("saveProductImageOrder", () => {
  beforeEach(() => api.mockReset());
  const changes = [
    { id: "c", displayOrder: 1 },
    { id: "b", displayOrder: 2 },
  ];

  it("stores each new place", async () => {
    api.mockResolvedValue({ success: true, message: "ok" });
    const { saveProductImageOrder } = await import("@/app/actions/admin");
    await expect(saveProductImageOrder(changes)).resolves.toMatchObject({ success: true });
    expect(api.mock.calls).toEqual([
      ["/images/c", { method: "PUT", requireAuth: true, body: '{"displayOrder":1}' }],
      ["/images/b", { method: "PUT", requireAuth: true, body: '{"displayOrder":2}' }],
    ]);
  });

  it("stops at the first refusal", async () => {
    api.mockResolvedValue({ success: false, message: "Image not found" });
    const { saveProductImageOrder } = await import("@/app/actions/admin");
    await expect(saveProductImageOrder(changes)).resolves.toMatchObject({
      success: false,
      message: "Image not found",
    });
    expect(api).toHaveBeenCalledTimes(1);
  });

  it("refuses places that are not whole numbers from zero", async () => {
    const { saveProductImageOrder } = await import("@/app/actions/admin");
    const bad = [{ id: "a", displayOrder: -1 }];
    await expect(saveProductImageOrder(bad)).resolves.toMatchObject({ success: false });
    expect(api).not.toHaveBeenCalled();
  });
});

const stored = [picture("front", 0), picture("back", 1)];
const getProductById = vi.hoisted(() => vi.fn());
vi.mock("@/app/actions/products", () => ({
  getProductById,
  getCategoryTreeView: vi.fn(async () => ({ success: true, data: { categories: [] } })),
}));
vi.mock("@/app/actions/brands", () => ({
  getAdminBrands: vi.fn(async () => ({ success: true, data: { brands: [] } })),
}));
vi.mock("@/app/actions/variants", () => ({
  bulkCreateVariants: vi.fn(),
  getProductVariants: vi.fn(async () => ({ success: true, data: { variants: [] } })),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
// Dragging needs real layout: the grid is stood in for by a button that reports the pictures reversed
vi.mock("@/components/admin/VisualImageGrid", () => ({
  default: (props: {
    images: Array<{ id: string }>;
    busy?: boolean;
    onImagesChange: (images: Array<{ id: string }>) => void;
  }) => (
    <div>
      <p data-testid="order">{props.images.map((image) => image.id).join(",")}</p>
      <button
        disabled={props.busy}
        onClick={() => props.onImagesChange([...props.images].reverse())}
      >
        drag
      </button>
    </div>
  ),
}));

describe("product edit screen", () => {
  beforeEach(() => {
    api.mockReset();
    vi.mocked(toast.success).mockClear();
    vi.mocked(toast.error).mockClear();
    vi.mocked(useParams).mockReturnValue({ id: "p1" });
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), refresh: vi.fn() } as never);
    getProductById.mockResolvedValue({
      success: true,
      data: createMockProduct({ id: "p1", categories: [], images: stored }),
    });
  });

  const drag = async () => {
    const { default: Page } = await import("@/app/admin/products/[id]/page");
    render(<Page />);
    await screen.findByText("front,back");
    await userEvent.click(screen.getByRole("button", { name: "drag" }));
  };

  it("shows the new order at once and saves it", async () => {
    let finish: (value: unknown) => void = () => {};
    api.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    await drag();
    expect(screen.getByTestId("order").textContent).toBe("back,front");
    expect(screen.getByRole("button", { name: "drag" })).toHaveProperty("disabled", true);

    getProductById.mockResolvedValue({
      success: true,
      data: createMockProduct({
        id: "p1",
        categories: [],
        images: [picture("back", 0), picture("front", 1)],
      }),
    });
    finish({ success: true, message: "ok" });
    await waitFor(() => expect(api).toHaveBeenCalledTimes(2));
    finish({ success: true, message: "ok" });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Image order saved"));
    expect(screen.getByTestId("order").textContent).toBe("back,front");
  });

  it("goes back to the stored order and says so when saving fails", async () => {
    api.mockResolvedValue({ success: false, message: "Server unavailable" });
    await drag();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Server unavailable"));
    expect(screen.getByTestId("order").textContent).toBe("front,back");
  });
});
