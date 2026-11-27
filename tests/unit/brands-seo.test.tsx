/**
 * Spec 049 phase 3: what search engines are told about a product's brand or publisher, and the category sentence.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { useSearchParams } from "next/navigation";
import ProductSchema from "@/components/structured-data/ProductSchema";
import { generateMetadata as productMetadata } from "@/app/product/[slug]/page";
import ProductsPage, { generateMetadata as shopMetadata } from "@/app/products/page";
import ProductsPageClient from "@/app/products/ProductsPageClient";
import {
  categoryBrandSentence,
  mentionsBrand,
  productDescriptionOpening,
  productTitleName,
} from "@/lib/brands";
import type { Product, ProductBrand } from "@/types/api";

const api = vi.hoisted(() => ({
  getProductBySlug: vi.fn(),
  getBrandOptions: vi.fn(),
  getCategoryTreeView: vi.fn(),
  getCatalogue: vi.fn(),
}));
vi.mock("@/app/actions/products", () => ({
  getProductBySlug: api.getProductBySlug,
  getCategoryTreeView: api.getCategoryTreeView,
  getProducts: vi.fn(),
}));
vi.mock("@/app/actions/brands", () => ({ getBrandOptions: api.getBrandOptions }));
vi.mock("@/app/actions/catalogue", () => ({ getCatalogue: api.getCatalogue }));
vi.mock("@/app/actions/shippingMethods", () => ({ getShippingMethods: vi.fn() }));
vi.mock("@/app/actions/variants", () => ({ getProductVariants: vi.fn() }));
vi.mock("@/app/actions/variant-images", () => ({ getVariantImages: vi.fn() }));

const brandOf = (name: string, type: ProductBrand["type"] = "BRAND"): ProductBrand => ({
  id: name,
  name,
  slug: name.toLowerCase(),
  type,
});
const product = (extra: Partial<Product> = {}) =>
  ({
    id: "p1",
    name: "Gel Pen",
    slug: "gel-pen",
    description: "Smooth writing for school",
    price: "50",
    inStock: true,
    images: [],
    categories: [],
    updatedAt: "2026-11-01T00:00:00Z",
    ...extra,
  }) as unknown as Product;

const schemaFor = (brand?: ProductBrand | null) => {
  const { container } = render(<ProductSchema product={product({ brand })} />);
  return JSON.parse(container.querySelector("script")!.innerHTML);
};

describe("product structured data", () => {
  it("names the product's own brand", () => {
    const schema = schemaFor(brandOf("Dollar"));
    expect(schema["@type"]).toBe("Product");
    expect(schema.brand).toEqual({ "@type": "Brand", name: "Dollar" });
  });

  it.each([[null], [undefined]])("claims no brand when there is none (%s)", (brand) => {
    const schema = schemaFor(brand);
    expect(schema).not.toHaveProperty("brand");
    expect(JSON.stringify(schema.brand ?? "")).not.toContain("Iqbal");
    expect(schema.offers.seller.name).toBe("Iqbal Book Depot");
  });

  it("describes a publisher's product as a book that is still a product", () => {
    const schema = schemaFor(brandOf("Oxford", "PUBLISHER"));
    expect(schema["@type"]).toEqual(["Product", "Book"]);
    expect(schema.publisher).toEqual({ "@type": "Organization", name: "Oxford" });
    expect(schema).not.toHaveProperty("brand");
    expect(schema.offers.price).toBe("50");
  });
});

describe("product titles and descriptions", () => {
  it("finds a brand as whole words only", () => {
    expect(mentionsBrand("M&G Writing Pencils", "M&G")).toBe(true);
    expect(mentionsBrand("The PIANO pointer", "Piano")).toBe(true);
    expect(mentionsBrand("Pianola roll", "Piano")).toBe(false);
  });

  it("puts a missing brand in front of the title, and never a publisher", () => {
    expect(productTitleName("Gel Pen", brandOf("Dollar"))).toBe("Dollar Gel Pen");
    expect(productTitleName("Dollar Gel Pen", brandOf("Dollar"))).toBe("Dollar Gel Pen");
    expect(productTitleName("Primary Maths", brandOf("Oxford", "PUBLISHER"))).toBe("Primary Maths");
    expect(productTitleName("Gel Pen", null)).toBe("Gel Pen");
  });

  it("names the brand or publisher early only when the opening text does not", () => {
    expect(productDescriptionOpening("Smooth", brandOf("Dollar"))).toBe("Brand: Dollar. Smooth");
    expect(productDescriptionOpening("Maths", brandOf("Oxford", "PUBLISHER"))).toBe(
      "Publisher: Oxford. Maths",
    );
    expect(productDescriptionOpening("A Dollar pen", brandOf("Dollar"))).toBe("A Dollar pen");
  });

  it("uses them in the product page's metadata", async () => {
    api.getProductBySlug.mockResolvedValue({
      success: true,
      data: product({ brand: brandOf("Dollar") }),
    });
    const meta = await productMetadata({ params: Promise.resolve({ slug: "gel-pen" }) });
    expect(meta.title).toBe("Dollar Gel Pen — Buy Online at Best Price");
    expect(meta.description).toMatch(/^Brand: Dollar\. Smooth writing for school\./);
    expect(meta.openGraph?.title).toBe("Dollar Gel Pen — Iqbal Book Depot");
    expect(meta.alternates?.canonical).toBe("/product/gel-pen");
  });
});

describe("category pages", () => {
  const names = (count: number, type: ProductBrand["type"] = "BRAND") =>
    Array.from({ length: count }, (_, i) => ({ name: `B${i + 1}`, type }));

  it("writes one sentence with at most five names", () => {
    expect(categoryBrandSentence("Pens", names(1))).toBe(
      "Our Pens range includes these brands: B1.",
    );
    expect(categoryBrandSentence("Pens", names(3))).toBe(
      "Our Pens range includes these brands: B1, B2 and B3.",
    );
    expect(categoryBrandSentence("Pens", names(7))).toBe(
      "Our Pens range includes these brands: B1, B2, B3, B4, B5 and more.",
    );
    expect(categoryBrandSentence("Books", names(2, "PUBLISHER"))).toContain("these publishers");
    expect(categoryBrandSentence("Mixed", [...names(1), ...names(1, "PUBLISHER")])).toContain(
      "brands and publishers",
    );
    expect(categoryBrandSentence("Pens", [])).toBeNull();
  });

  const pens = { id: "c-pens", name: "Pens", slug: "pens", isActive: true };
  const sentence = "Our Pens range includes these brands: Dollar and Piano.";

  beforeEach(() => {
    api.getCategoryTreeView.mockResolvedValue({ success: true, data: { categories: [pens] } });
    api.getBrandOptions.mockReset();
    api.getBrandOptions.mockResolvedValue({
      success: true,
      data: {
        brands: [
          { name: "Dollar", type: "BRAND" },
          { name: "Piano", type: "BRAND" },
        ],
      },
    });
    api.getCatalogue.mockResolvedValue({
      products: { success: false },
      brands: { success: false },
    });
  });

  it("names the brands in the search description", async () => {
    const meta = await shopMetadata({ searchParams: Promise.resolve({ category: "pens" }) });
    expect(meta.description).toContain(sentence);
    expect(api.getBrandOptions).toHaveBeenCalledWith({ categoryId: "c-pens" });
  });

  it("says nothing about brands elsewhere, or when they cannot be loaded", async () => {
    const all = await shopMetadata({ searchParams: Promise.resolve({}) });
    expect(all.description).not.toContain("includes these");
    expect(api.getBrandOptions).not.toHaveBeenCalled();
    api.getBrandOptions.mockResolvedValue({ success: false });
    const failed = await shopMetadata({ searchParams: Promise.resolve({ category: "pens" }) });
    expect(failed.description).toBe(
      "Browse our Pens collection. Quality stationery and office supplies in Pakistan.",
    );
  });

  it("hands the page the sentence written on the server", async () => {
    const page = await ProductsPage({ searchParams: Promise.resolve({ category: "pens" }) });
    const client = page.props.children.props.children;
    expect(client.props.categoryIntro).toEqual({ categoryId: "c-pens", text: sentence });
  });

  it("shows it as plain text, only while that category alone is ticked", () => {
    const show = (url: string) => {
      vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams(url) as never);
      return render(
        <ProductsPageClient
          initialCategories={[pens as never]}
          categoryIntro={{ categoryId: "c-pens", text: sentence }}
        />,
      );
    };
    const view = show("category=pens");
    const line = screen.getByText(sentence);
    expect(line.querySelector("a, button")).toBeNull();
    view.unmount();
    show("");
    expect(screen.queryByText(sentence)).toBeNull();
  });
});
