/**
 * Spec 058 F3: the product page and the quick view choose the starting option, follow a new choice, remember it and
 * hand the chosen option to the cart in one and the same way.
 *
 * The choosing logic moves into one hook, with no change a shopper can see, so what each screen does is pinned here
 * (written against the old code): which option it starts on, what it remembers, what it does to the quantity, what
 * the cart line carries, and the HTML of both screens in their first state.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { renderWithProviders, userEvent, createMockProduct } from "@/tests/utils";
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
    data: { available: 50, inStock: true, requiresOption: true },
  })),
}));
vi.mock("@/app/actions/cart", () => ({ addToCart: vi.fn() }));
vi.mock("@/hooks/useNow", () => ({ useNow: () => new Date("2026-04-10T08:00:00Z").getTime() }));

type V = Record<string, unknown>;
const variant = (id: string, attributes: unknown, over: V = {}) => ({
  id,
  productId: "p1",
  name: `Name ${id}`,
  sku: id,
  price: 100,
  stockQuantity: 20,
  attributes,
  isActive: true,
  isDefault: false,
  ...over,
});
const product = createMockProduct({
  id: "p1",
  name: "Register",
  slug: "register",
  categories: [{ category: { id: "c1", name: "Registers", slug: "registers" } }],
  images: [],
  variantOptions: { fromPrice: 80, priceVaries: true },
}) as ComponentProps<typeof ProductDetailClient>["product"];

const withVariants = (list: unknown[]) =>
  vi.mocked(getProductVariants).mockResolvedValue({
    success: true,
    message: "ok",
    data: { variants: list },
  } as never);

const screens = {
  "product page": (list: unknown[]) =>
    renderWithProviders(
      <ProductDetailClient product={product} related={[]} initialVariants={list as never} />,
    ),
  "quick view": (list: unknown[]) => {
    withVariants(list);
    return renderWithProviders(<QuickViewModal product={product} isOpen onClose={vi.fn()} />);
  },
} as const;

// The test setup stubs localStorage with functions that do nothing; the saved choice needs a real one
const memory = new Map<string, string>();
const storage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => void memory.set(key, value),
  removeItem: (key: string) => void memory.delete(key),
  clear: () => memory.clear(),
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("localStorage", storage);
  memory.clear();
  useCartStore.setState({ items: [] });
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});

const pressed = (name: string) =>
  screen.getByRole("button", { name }).getAttribute("aria-pressed") === "true";
const colour = (n: string) => `Select ${n} color`;
const size = (n: string) => `Select ${n} size`;
const addToCart = () => screen.getAllByRole("button", { name: /^add to cart/i })[0];
const cartLine = () => useCartStore.getState().items[0] as unknown as Record<string, unknown>;

const four = [
  variant("red-a4", { color: "Red", size: "A4" }),
  variant("red-a5", { color: "Red", size: "A5" }, { stockQuantity: 0 }),
  variant("blue-a4", { color: "Blue", size: "A4" }, { price: 150, stockQuantity: 2 }),
  variant("blue-a5", { color: "Blue", size: "A5" }, { price: 120 }),
];

describe.each(Object.entries(screens))("starting option on the %s", (_name, draw) => {
  const ready = () => screen.findByRole("button", { name: colour("Red") });

  it("goes to the saved choice first", async () => {
    localStorage.setItem("variant-prefs-p1", JSON.stringify({ color: "Blue", size: "A5" }));
    draw([{ ...four[0], isDefault: true }, ...four.slice(1)]);
    await ready();
    await waitFor(() => expect(pressed(colour("Blue"))).toBe(true));
    expect(pressed(size("A5"))).toBe(true);
  });

  it("then to the default", async () => {
    draw([four[0], four[1], four[2], { ...four[3], isDefault: true }]);
    await ready();
    await waitFor(() => expect(pressed(colour("Blue"))).toBe(true));
    expect(pressed(size("A5"))).toBe(true);
  });

  it("then to the first with stock", async () => {
    draw([
      variant("red-a4", { color: "Red", size: "A4" }, { stockQuantity: 0 }),
      variant("blue-a4", { color: "Blue", size: "A4" }),
    ]);
    await ready();
    await waitFor(() => expect(pressed(colour("Blue"))).toBe(true));
  });

  it("then to the first active one", async () => {
    draw([
      variant("red-a4", { color: "Red", size: "A4" }, { stockQuantity: 0 }),
      variant("blue-a4", { color: "Blue", size: "A4" }, { stockQuantity: 0 }),
    ]);
    await ready();
    await waitFor(() => expect(pressed(colour("Red"))).toBe(true));
  });

  it("never starts on an inactive option, even a saved or default one", async () => {
    localStorage.setItem("variant-prefs-p1", JSON.stringify({ color: "Blue" }));
    draw([
      variant("red-a4", { color: "Red", size: "A4" }),
      variant("blue-a4", { color: "Blue", size: "A4" }, { isActive: false, isDefault: true }),
    ]);
    await ready();
    await waitFor(() => expect(pressed(colour("Red"))).toBe(true));
    expect(screen.queryByRole("button", { name: colour("Blue") })).toBeTruthy();
  });

  it("ignores a saved choice that is not valid JSON", async () => {
    localStorage.setItem("variant-prefs-p1", "{not json");
    draw([{ ...four[0], isDefault: true }, ...four.slice(1)]);
    await ready();
    await waitFor(() => expect(pressed(colour("Red"))).toBe(true));
  });

  it("ignores a saved choice that no active option matches", async () => {
    localStorage.setItem("variant-prefs-p1", JSON.stringify({ color: "Green" }));
    draw([{ ...four[0], isDefault: true }, ...four.slice(1)]);
    await ready();
    await waitFor(() => expect(pressed(colour("Red"))).toBe(true));
  });

  it("remembers the choice for next time", async () => {
    draw(four);
    await ready();
    await userEvent.click(screen.getByRole("button", { name: colour("Blue") }));
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem("variant-prefs-p1") ?? "{}")).toEqual({
        color: "Blue",
        size: "A4",
      }),
    );
  });

  it("an option whose attributes arrive as a JSON string works the same", async () => {
    draw([
      variant("red-a4", JSON.stringify({ color: "Red", size: "A4" }), { isDefault: true }),
      variant("blue-a4", JSON.stringify({ color: "Blue", size: "A4" })),
    ]);
    await ready();
    await userEvent.click(screen.getByRole("button", { name: colour("Blue") }));
    await waitFor(() => expect(pressed(colour("Blue"))).toBe(true));
  });

  it("shows other attributes (material) as choices too", async () => {
    draw([
      variant("a", { color: "Red", size: "A4", material: "Paper" }, { isDefault: true }),
      variant("b", { color: "Red", size: "A4", material: "Card" }),
    ]);
    await ready();
    expect(screen.getByRole("button", { name: "Paper" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Card" })).toBeTruthy();
  });
});

describe.each(Object.entries(screens))("what the %s hands to the cart", (_name, draw) => {
  it("the chosen option, its label made of every attribute, its price", async () => {
    draw([
      variant("red-a4", { color: "Red", size: "A4", material: "Paper" }, { isDefault: true }),
      variant("blue-a4", { color: "Blue", size: "A4", material: "Paper" }, { price: 150 }),
      variant("blue-a5", { color: "Blue", size: "A5", material: "Paper" }, { price: 120 }),
    ]);
    await screen.findByRole("button", { name: colour("Red") });
    await userEvent.click(screen.getByRole("button", { name: colour("Blue") }));
    await userEvent.click(screen.getByRole("button", { name: size("A5") }));
    await userEvent.click(addToCart());
    await waitFor(() => expect(useCartStore.getState().items).toHaveLength(1));
    expect(cartLine()).toMatchObject({
      variantId: "blue-a5",
      priceValue: 120,
      variantLabel: "color: Blue, size: A5, material: Paper",
    });
  });

  it("an option with no attributes is labelled by its name", async () => {
    draw([variant("only", {}, { name: "Standard pack", isDefault: true })]);
    await waitFor(() =>
      expect(screen.getAllByRole("button", { name: /add to cart/i }).length).toBeGreaterThan(0),
    );
    await waitFor(() => expect(addToCart()).toBeEnabled());
    await userEvent.click(addToCart());
    await waitFor(() => expect(useCartStore.getState().items).toHaveLength(1));
    expect(cartLine()).toMatchObject({ variantId: "only", variantLabel: "Standard pack" });
  });
});

describe.each(Object.entries(screens))(
  "the quantity when the choice changes on the %s",
  (_name, draw) => {
    // Owner decision 2026-12-07: both screens go back to 1 (the quick view used to keep it)
    const raise = (screenName: string) =>
      screenName === "product page"
        ? screen.getAllByRole("button", { name: "+" })[0]
        : screen.getByRole("button", { name: "Increase quantity" });

    it("goes back to 1", async () => {
      draw(four);
      await screen.findByRole("button", { name: colour("Red") });
      await userEvent.click(raise(_name));
      await userEvent.click(raise(_name));
      await userEvent.click(screen.getByRole("button", { name: colour("Blue") }));
      await userEvent.click(addToCart());
      await waitFor(() => expect(useCartStore.getState().items).toHaveLength(1));
      expect(cartLine()).toMatchObject({ variantId: "blue-a4", quantity: 1 });
    });

    it("is kept while the choice does not change", async () => {
      draw(four);
      await screen.findByRole("button", { name: colour("Red") });
      await userEvent.click(raise(_name));
      await userEvent.click(addToCart());
      await waitFor(() => expect(useCartStore.getState().items).toHaveLength(1));
      expect(cartLine()).toMatchObject({ variantId: "red-a4", quantity: 2 });
    });
  },
);

describe("no options to choose", () => {
  it.each(Object.entries(screens))("%s with no options shows no pickers", async (_name, draw) => {
    draw([]);
    await waitFor(() =>
      expect(screen.getAllByRole("button", { name: /add to cart/i }).length).toBeGreaterThan(0),
    );
    expect(screen.queryByRole("button", { name: /Select .* color/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Select .* size/ })).toBeNull();
  });
});

describe("the first look (markup pinned)", () => {
  it("quick view with options", async () => {
    const { baseElement } = screens["quick view"](four);
    await waitFor(() => expect(pressed(colour("Red"))).toBe(true));
    expect(baseElement).toMatchSnapshot();
  });
  it("product page with options", async () => {
    const { container } = screens["product page"](four);
    await waitFor(() => expect(pressed(colour("Red"))).toBe(true));
    expect(container).toMatchSnapshot();
  });
  it("product page after choosing Blue and A5", async () => {
    const { container } = screens["product page"](four);
    await screen.findByRole("button", { name: colour("Red") });
    await userEvent.click(screen.getByRole("button", { name: colour("Blue") }));
    await userEvent.click(screen.getByRole("button", { name: size("A5") }));
    await waitFor(() => expect(pressed(size("A5"))).toBe(true));
    expect(container).toMatchSnapshot();
  });
});
