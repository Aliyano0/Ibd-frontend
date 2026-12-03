/**
 * Choosing a size or colour as shoppers do it: the swatches and tiles, and the product page and Quick View that use
 * them. (The older `VariantSelector` components, which no screen used, are gone — spec 055.)
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { renderWithProviders, userEvent, createMockProduct } from "@/tests/utils";
import ColorSwatchSelector from "@/components/product/ColorSwatchSelector";
import SizeTileSelector from "@/components/product/SizeTileSelector";
import ProductDetailClient from "@/app/product/[slug]/ProductDetailClient";
import QuickViewModal from "@/components/product/QuickViewModal";
import { getProductVariants } from "@/app/actions/variants";
import { useCartStore } from "@/store/useCartStore";

vi.mock("@/app/actions/variants", () => ({ getProductVariants: vi.fn() }));
vi.mock("@/app/actions/variant-images", () => ({
  getVariantImages: vi.fn(async () => ({ success: true, message: "ok", data: [] })),
}));
vi.mock("@/app/actions/reviews", () => ({
  getProductReviews: vi.fn(async () => ({ success: false, message: "none" })),
}));
vi.mock("@/app/actions/products", () => ({
  checkStock: vi.fn(async () => ({
    success: true,
    data: { available: 20, inStock: true, requiresOption: true },
  })),
}));
vi.mock("@/app/actions/cart", () => ({ addToCart: vi.fn() }));

const variant = (id: string, color: string, size: string, price: number, stock: number) => ({
  id,
  productId: "p1",
  name: `${color} ${size}`,
  sku: id,
  price,
  stockQuantity: stock,
  attributes: { color, size, material: "Paper" },
  isActive: true,
  isDefault: id === "red-a4",
});
const variants = [
  variant("red-a4", "Red", "A4", 100, 20),
  variant("red-a5", "Red", "A5", 80, 0),
  variant("blue-a4", "Blue", "A4", 150, 2),
  variant("blue-a5", "Blue", "A5", 120, 15),
];
const loaded = { success: true, message: "ok", data: { variants } } as never;
const product = createMockProduct({
  id: "p1",
  name: "Register",
  slug: "register",
  categories: [{ category: { id: "c1", name: "Registers", slug: "registers" } }],
  images: [],
  variantOptions: { fromPrice: 80, priceVaries: true },
}) as ComponentProps<typeof ProductDetailClient>["product"];

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  useCartStore.setState({ items: [] });
  vi.mocked(getProductVariants).mockResolvedValue(loaded);
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});

const colour = (name: string) => screen.getByRole("button", { name: `Select ${name} color` });
const size = (name: string) => screen.getByRole("button", { name: `Select ${name} size` });
const shows = (text: string | RegExp) => screen.queryAllByText(text).length > 0;

interface DrawOptions {
  disabled?: boolean;
  disabledValues?: string[];
}

describe.each([
  [
    "colour swatches",
    "color",
    (pick: (value: string) => void, extra: DrawOptions) => (
      <ColorSwatchSelector
        colors={["Red", "Blue"]}
        selectedColor="Red"
        onColorSelect={pick}
        {...extra}
      />
    ),
  ],
  [
    "size tiles",
    "size",
    (pick: (value: string) => void, extra: DrawOptions) => (
      <SizeTileSelector sizes={["Red", "Blue"]} selectedSize="Red" onSizeSelect={pick} {...extra} />
    ),
  ],
] as const)("%s", (_title, kind, picker) => {
  const draw = (extra: DrawOptions = {}) => {
    const pick = vi.fn();
    renderWithProviders(picker(pick, extra));
    return {
      pick,
      option: (value: string) => screen.getByRole("button", { name: `Select ${value} ${kind}` }),
    };
  };

  it("marks the chosen one and reports a new choice", async () => {
    const { pick, option } = draw();
    expect(option("Red")).toHaveAttribute("aria-pressed", "true");
    expect(option("Blue")).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(option("Blue"));
    expect(pick).toHaveBeenCalledWith("Blue");
  });

  it("does not let an unavailable value, or any value when disabled, be chosen", async () => {
    const one = draw({ disabledValues: ["Blue"] });
    expect(one.option("Blue")).toBeDisabled();
    await userEvent.click(one.option("Blue"));
    expect(one.pick).not.toHaveBeenCalled();
  });

  it("disables everything together", () => {
    const all = draw({ disabled: true });
    expect(all.option("Red")).toBeDisabled();
    expect(all.option("Blue")).toBeDisabled();
  });
});

describe.each([
  [
    "product page",
    () =>
      renderWithProviders(
        <ProductDetailClient product={product} related={[]} initialVariants={variants} />,
      ),
  ],
  [
    "quick view",
    () => renderWithProviders(<QuickViewModal product={product} isOpen onClose={vi.fn()} />),
  ],
] as const)("choosing options on the %s", (_screen, draw) => {
  // The options appear, then the default is chosen
  const ready = async () => {
    await screen.findByRole("button", { name: "Select Red color" });
    await waitFor(() => expect(colour("Red")).toHaveAttribute("aria-pressed", "true"));
  };

  it("starts on the default option", async () => {
    draw();
    await ready();
    expect(colour("Red")).toHaveAttribute("aria-pressed", "true");
    expect(size("A4")).toHaveAttribute("aria-pressed", "true");
    expect(shows("Rs. 100")).toBe(true);
    expect(screen.getByRole("button", { name: "Paper" })).toBeTruthy();
  });

  it("blocks a combination without stock and follows the choice with price and stock", async () => {
    draw();
    await ready();
    expect(size("A5")).toBeDisabled(); // Red A5 has none left

    await userEvent.click(colour("Blue"));
    await waitFor(() => expect(shows("Rs. 150")).toBe(true));
    expect(shows(/only 2 left/i)).toBe(true);
    expect(size("A5")).toBeEnabled();

    await userEvent.click(size("A5"));
    await waitFor(() => expect(shows("Rs. 120")).toBe(true));
    expect(colour("Red")).toBeDisabled();
  });

  it("puts the chosen option in the cart", async () => {
    draw();
    await ready();
    await userEvent.click(colour("Blue"));
    await userEvent.click(size("A5"));
    await userEvent.click(screen.getAllByRole("button", { name: /^add to cart/i })[0]);
    await waitFor(() => expect(useCartStore.getState().items).toHaveLength(1));
    expect(useCartStore.getState().items[0]).toMatchObject({
      variantId: "blue-a5",
      priceValue: 120,
    });
  });
});

describe("loading the options", () => {
  it("uses the ones the server sent to the product page without asking again", async () => {
    renderWithProviders(
      <ProductDetailClient product={product} related={[]} initialVariants={variants} />,
    );
    await screen.findByRole("button", { name: "Select Red color" });
    expect(getProductVariants).not.toHaveBeenCalled();
  });

  it("asks for them when the server could not", async () => {
    renderWithProviders(<ProductDetailClient product={product} related={[]} />);
    await screen.findByRole("button", { name: "Select Red color" });
    expect(getProductVariants).toHaveBeenCalledTimes(1);
  });

  it("offers a retry in Quick View when they cannot be loaded", async () => {
    vi.mocked(getProductVariants).mockResolvedValueOnce({ success: false, message: "x" } as never);
    renderWithProviders(<QuickViewModal product={product} isOpen onClose={vi.fn()} />);
    await userEvent.click(await screen.findByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("button", { name: "Select Red color" })).toBeTruthy();
  });
});
