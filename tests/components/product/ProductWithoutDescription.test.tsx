/** Spec 072 §4.11: a product saved without a description used to answer 500 */
import { expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { createMockProduct, renderWithProviders } from "@/tests/utils";
import ProductDetailClient from "@/app/product/[slug]/ProductDetailClient";

vi.mock("@/app/actions/reviews", () => ({
  getProductReviews: vi.fn(async () => ({ success: false, message: "none" })),
}));

it("shows a product that has no description", () => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  const product = createMockProduct({
    id: "p1",
    name: "Plain Register",
    slug: "plain-register",
    description: null,
    categories: [{ category: { id: "c1", name: "Registers", slug: "registers" } }],
    images: [],
  }) as ComponentProps<typeof ProductDetailClient>["product"];
  renderWithProviders(<ProductDetailClient product={product} related={[]} initialVariants={[]} />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Plain Register");
  expect(screen.getByText("This product has no description yet.")).toBeInTheDocument();
});
