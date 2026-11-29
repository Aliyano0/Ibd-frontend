/** Spec 048: which products need a size or colour chosen, and what price a card shows for them. */
import { describe, expect, it } from "vitest";
import { cardPrice, needsOption, variantLabel } from "@/lib/variantOptions";
import { createMockProduct } from "@/tests/utils";

const variant = (extra: Record<string, unknown> = {}) =>
  ({ id: "v1", name: "Small", price: 2500, stockQuantity: 5, attributes: {}, ...extra }) as never;

describe("needsOption", () => {
  it("goes by the server's summary when there is one", () => {
    const options = { fromPrice: 2500, priceVaries: true };
    expect(needsOption(createMockProduct({ variantOptions: options }))).toBe(true);
    // `null` is authoritative, whatever a stale flag says
    expect(needsOption(createMockProduct({ variantOptions: null, hasVariants: true }))).toBe(false);
  });

  it("without a summary, goes by the active variants it was given", () => {
    expect(needsOption(createMockProduct({ variants: [variant()] }))).toBe(true);
    expect(needsOption(createMockProduct({ variants: [variant({ isActive: false })] }))).toBe(
      false,
    );
  });

  it("without either, falls back to the flag, and otherwise to nothing to choose", () => {
    expect(needsOption(createMockProduct({ hasVariants: true }))).toBe(true);
    expect(needsOption(createMockProduct())).toBe(false);
  });
});

describe("cardPrice", () => {
  const base = { price: "8000.00", originalPrice: "12000.00" };

  it("keeps price and was-price for a product with nothing to choose", () => {
    expect(cardPrice(createMockProduct(base))).toEqual({
      amount: 8000,
      from: false,
      originalAmount: 12000,
    });
  });

  it("shows the lowest price as a starting price when options differ, with no was-price", () => {
    const product = createMockProduct({
      ...base,
      variantOptions: { fromPrice: 2500, priceVaries: true },
    });
    expect(cardPrice(product)).toEqual({ amount: 2500, from: true, originalAmount: null });
  });

  it("shows one price when every option costs the same as the product, keeping its was-price", () => {
    const product = createMockProduct({
      ...base,
      variantOptions: { fromPrice: 8000, priceVaries: false },
    });
    expect(cardPrice(product)).toEqual({ amount: 8000, from: false, originalAmount: 12000 });
  });

  it("drops the was-price when the options' price is not the product's", () => {
    const product = createMockProduct({
      ...base,
      variantOptions: { fromPrice: 7000, priceVaries: false },
    });
    expect(cardPrice(product)).toEqual({ amount: 7000, from: false, originalAmount: null });
  });

  it("ignores a was-price that is not higher", () => {
    expect(
      cardPrice(createMockProduct({ price: 500, originalPrice: 500 })).originalAmount,
    ).toBeNull();
  });
});

describe("variantLabel", () => {
  it("lists the attributes, whether sent as text or as an object", () => {
    expect(variantLabel(variant({ attributes: { size: "2x3", color: "Red" } }))).toBe(
      "size: 2x3, color: Red",
    );
    expect(variantLabel(variant({ attributes: '{"size":"2x3"}' }))).toBe("size: 2x3");
  });

  it("falls back to the variant's name", () => {
    expect(variantLabel(variant({ attributes: "not json" }))).toBe("Small");
    expect(variantLabel(variant({ attributes: {} }))).toBe("Small");
  });
});
