/**
 * Spec 058 F1: the grid, carousel and list product cards.
 *
 * The cards are rebuilt from shared parts without any change a shopper can see, so their markup is pinned here: each
 * card is rendered for a set of products and the HTML must stay exactly what it was before the move (the snapshots
 * were written from the old code). Below that, a few plain statements say what the cards show.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { createMockProduct } from "@/tests/utils";
import type { Product } from "@/types/api";

// Fixed time, so a sale's "Ends …" line does not depend on the day the test runs
vi.mock("@/hooks/useNow", () => ({ useNow: () => new Date("2026-04-10T08:00:00Z").getTime() }));
vi.mock("@/components/Buttons", () => {
  const Add = ({ type }: { type?: string }) => (
    <button data-stub={`add-${type}`}>Add to Cart</button>
  );
  const Quick = () => <button data-stub="quick">Quick add</button>;
  const Wish = ({ type }: { type?: string }) => (
    <button data-stub={`wish-${type}`}>Wishlist</button>
  );
  return { AddToCartButton: Add, QuickAddButton: Quick, WishListButton: Wish };
});
vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={String(props.alt)}
      src={String(props.src)}
      data-loading={String(props.loading)}
      data-priority={String(props.fetchPriority)}
      data-sizes={String(props.sizes)}
      className={String(props.className)}
    />
  ),
}));

import ProductGridCard from "@/components/ProductGridCard";
import ProductCarouselCard from "@/components/ProductCarouselCard";
import ProductListCard from "@/components/ProductListCard";

const category = (name: string) => ({ category: { id: name, name, slug: name.toLowerCase() } });
const image = { id: "i1", url: "https://example.test/a.jpg", altText: "a", displayOrder: 0 };

const products: Record<string, Product> = {
  plain: createMockProduct({
    id: "p1",
    name: "Plain pencil",
    slug: "plain-pencil",
    price: 120,
    categories: [category("Pencils")],
    images: [image],
    averageRating: 4.5,
    totalReviews: 12,
  }),
  markdown: createMockProduct({
    id: "p2",
    name: "Marked down notebook",
    slug: "marked-down",
    price: 400,
    originalPrice: 500,
    categories: [category("Notebooks"), category("School")],
    images: [image],
    averageRating: "3.5",
    totalReviews: 3,
    badges: ["NEW"],
  }),
  sale: createMockProduct({
    id: "p3",
    name: "Sale marker set with a very long name that must be cut after two lines of text",
    slug: "sale-markers",
    price: 800,
    regularPrice: 1000,
    salePrice: 800,
    saleEndsAt: "2026-04-15T19:00:00.000Z",
    categories: [category("Art"), category("Markers"), category("Sets")],
    images: [image],
    averageRating: 5,
    totalReviews: 40,
    badges: ["SALE", "HOT", "LIMITED"],
  }),
  soldOut: createMockProduct({
    id: "p4",
    name: "Sold out stapler",
    slug: "sold-out",
    price: 300,
    inStock: false,
    categories: [],
    images: [],
    averageRating: null,
    totalReviews: 0,
  }),
  options: createMockProduct({
    id: "p5",
    name: "Tape with colours",
    slug: "tape",
    price: 520,
    categories: [category("Tapes")],
    images: [image],
    averageRating: 0,
    totalReviews: 0,
    variantOptions: { priceVaries: true, fromPrice: 480, fromSalePrice: null } as never,
  }),
  optionsOnSale: createMockProduct({
    id: "p6",
    name: "Tape on sale",
    slug: "tape-sale",
    price: 520,
    saleEndsAt: "2026-04-12T19:00:00.000Z",
    categories: [category("Tapes")],
    images: [image],
    badges: ["SALE"],
    variantOptions: { priceVaries: false, fromPrice: 520, fromSalePrice: 450 } as never,
  }),
};

describe("the three product cards (markup pinned, spec 058 F1)", () => {
  for (const [name, product] of Object.entries(products)) {
    for (const index of [0, 5]) {
      it(`grid card: ${name} at position ${index}`, () => {
        const { container } = render(<ProductGridCard product={product} index={index} />);
        expect(container).toMatchSnapshot();
      });
      it(`list card: ${name} at position ${index}`, () => {
        const { container } = render(<ProductListCard product={product} index={index} />);
        expect(container).toMatchSnapshot();
      });
    }
    it(`carousel card: ${name}`, () => {
      const { container } = render(<ProductCarouselCard product={product} index={1} />);
      expect(container).toMatchSnapshot();
    });
    it(`carousel card, filling its cell: ${name}`, () => {
      const { container } = render(<ProductCarouselCard product={product} index={1} fluid />);
      expect(container).toMatchSnapshot();
    });
  }
});

describe("what the cards show", () => {
  const cards = [
    ["grid", (p: Product) => <ProductGridCard product={p} index={0} />],
    ["carousel", (p: Product) => <ProductCarouselCard product={p} index={0} />],
    ["list", (p: Product) => <ProductListCard product={p} index={0} />],
  ] as const;

  for (const [kind, card] of cards) {
    describe(kind, () => {
      it("a sale: both prices, the percentage, the end day and at most two badges", () => {
        render(card(products.sale));
        expect(screen.getByText("Rs. 1,000")).toBeInTheDocument();
        expect(screen.getByText("Rs. 800")).toBeInTheDocument();
        expect(screen.getByText("20% OFF")).toBeInTheDocument();
        expect(screen.getByText("Ends 15 April")).toBeInTheDocument();
        expect(screen.getByText("SALE")).toBeInTheDocument();
        expect(screen.getByText("HOT")).toBeInTheDocument();
        expect(screen.queryByText("LIMITED")).not.toBeInTheDocument();
      });
      it("categories: the first, and how many more", () => {
        render(card(products.sale));
        expect(screen.getByText("Art")).toBeInTheDocument();
        expect(screen.getByText("+2")).toBeInTheDocument();
      });
      it("no categories reads 'Uncategorized'", () => {
        render(card(products.soldOut));
        expect(screen.getByText("Uncategorized")).toBeInTheDocument();
      });
      it("out of stock shows the overlay, in stock does not", () => {
        const { unmount } = render(card(products.soldOut));
        expect(screen.getByText("Out of Stock")).toBeInTheDocument();
        unmount();
        render(card(products.plain));
        expect(screen.queryByText("Out of Stock")).not.toBeInTheDocument();
      });
      it("options with different prices say 'From'", () => {
        render(card(products.options));
        expect(screen.getByText("From")).toBeInTheDocument();
        expect(screen.getByText("Rs. 480")).toBeInTheDocument();
      });
      it("a product without an image shows the placeholder", () => {
        render(card(products.soldOut));
        expect(screen.getByRole("img")).toHaveAttribute("src", "/placeholder-product.svg");
      });
      it("the title links to the product", () => {
        render(card(products.plain));
        const links = screen.getAllByRole("link", { name: "Plain pencil" });
        expect(links.length).toBeGreaterThan(0);
        for (const link of links) expect(link).toHaveAttribute("href", "/product/plain-pencil");
      });
      it("the review count is shown", () => {
        render(card(products.plain));
        expect(screen.getByText(/\(12( reviews)?\)/)).toBeInTheDocument();
      });
    });
  }
});
