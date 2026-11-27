/** Spec 048: nothing goes into the cart without a size or colour when the product has them. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { renderWithProviders, userEvent, createMockProduct } from "@/tests/utils";
import { AddToCartButton } from "@/components/Buttons";
import { useCartStore } from "@/store/useCartStore";

const mockCheckStock = vi.fn();
vi.mock("@/app/actions/products", () => ({
  checkStock: (...args: unknown[]) => mockCheckStock(...args),
}));
vi.mock("@/app/actions/cart", () => ({ addToCart: vi.fn() }));
vi.mock("@/components/product/QuickViewModal", () => ({
  default: ({ isOpen, product }: { isOpen: boolean; product: { name: string } }) =>
    isOpen ? <div role="dialog">Options for {product.name}</div> : null,
}));

const choices = { fromPrice: 2500, priceVaries: true };
const board = createMockProduct({
  id: "board",
  name: "Board",
  slug: "board",
  variantOptions: choices,
});
const plain = createMockProduct({ id: "plain", name: "Plain", variantOptions: null });
const cartLines = () => useCartStore.getState().items;
const button = (name: RegExp) => screen.getByRole("button", { name });

beforeEach(() => {
  vi.clearAllMocks();
  useCartStore.setState({ items: [] });
  mockCheckStock.mockResolvedValue({
    success: true,
    data: { available: 10, inStock: true, requiresOption: false },
  });
});

describe.each(["grid", "list"] as const)("%s card", (type) => {
  it("offers the options instead of adding the product", async () => {
    renderWithProviders(<AddToCartButton product={board} type={type} />);
    expect(screen.queryByRole("button", { name: /add to cart/i })).toBeNull();

    await userEvent.click(button(/choose options/i));

    expect(screen.getByRole("dialog")).toHaveTextContent("Options for Board");
    expect(cartLines()).toEqual([]);
    expect(mockCheckStock).not.toHaveBeenCalled();
  });

  it("still adds a product with nothing to choose", async () => {
    renderWithProviders(<AddToCartButton product={plain} type={type} />);
    await userEvent.click(button(/add to cart/i));
    await waitFor(() => expect(cartLines()).toHaveLength(1));
  });

  it("believes the stock check over an out-of-date listing", async () => {
    mockCheckStock.mockResolvedValue({
      success: true,
      data: { available: 10, inStock: true, requiresOption: true },
    });
    renderWithProviders(<AddToCartButton product={plain} type={type} />);

    await userEvent.click(button(/add to cart/i));

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(button(/choose options/i)).toBeInTheDocument();
    expect(cartLines()).toEqual([]);
  });
});

describe("wishlist", () => {
  it("links to the product page to choose", () => {
    renderWithProviders(<AddToCartButton product={board} type="profileWishlist" />);
    expect(screen.getByRole("link", { name: /choose options/i })).toHaveAttribute(
      "href",
      "/product/board",
    );
    expect(screen.queryByRole("button", { name: /add to cart/i })).toBeNull();
  });
});

describe("product page and quick view", () => {
  type Props = Partial<React.ComponentProps<typeof AddToCartButton>>;
  const render = (props: Props = {}) =>
    renderWithProviders(<AddToCartButton product={board} type="productDetails" {...props} />);

  it("waits while the options load, even if the listing did not mention any", () => {
    render({ product: plain, optionsLoading: true });
    expect(button(/loading options/i)).toBeDisabled();
  });

  it("stays off until an option is selected", () => {
    render();
    expect(button(/select an option/i)).toBeDisabled();
  });

  it("goes by the loaded options when the page knows them", () => {
    render({ product: plain, optionRequired: true });
    expect(button(/select an option/i)).toBeDisabled();
  });

  it("is a normal button when the loaded options turn out to be none", () => {
    render({ optionRequired: false });
    expect(button(/add to cart/i)).toBeEnabled();
  });

  it("adds the selected option at its price", async () => {
    render({ variantId: "small", variantPrice: 2500, variantStock: 4, variantLabel: "size: 2x3" });
    await userEvent.click(button(/add to cart/i));
    expect(cartLines()).toEqual([
      expect.objectContaining({ id: "board", variantId: "small", priceValue: 2500 }),
    ]);
  });
});
