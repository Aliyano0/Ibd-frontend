/**
 * Spec 058 F3: the hook and helpers the product page and the quick view share.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useVariantSelection } from "@/hooks/useVariantSelection";
import {
  chosenVariantProps,
  optionRequired,
  parseVariantAttributes,
  variantLabel,
} from "@/lib/variantOptions";
import type { ProductVariant } from "@/types/api";

type Over = Partial<Record<string, unknown>>;
const v = (id: string, attributes: unknown, over: Over = {}) =>
  ({
    id,
    productId: "p1",
    name: `Name ${id}`,
    sku: id,
    price: 100,
    stockQuantity: 5,
    attributes,
    isActive: true,
    isDefault: false,
    ...over,
  }) as unknown as ProductVariant;

const memory = new Map<string, string>();
beforeEach(() => {
  memory.clear();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, val: string) => void memory.set(k, val),
    removeItem: (k: string) => void memory.delete(k),
    clear: () => memory.clear(),
  });
});

describe("parseVariantAttributes", () => {
  it("reads an object, a JSON string, nothing, and rubbish", () => {
    expect(parseVariantAttributes({ color: "Red" })).toEqual({ color: "Red" });
    expect(parseVariantAttributes('{"color":"Red"}')).toEqual({ color: "Red" });
    expect(parseVariantAttributes(null as never)).toEqual({});
    expect(parseVariantAttributes(undefined as never)).toEqual({});
    expect(parseVariantAttributes("{not json")).toEqual({});
    expect(parseVariantAttributes("null")).toEqual({});
  });
});

/** The two ways the screens wrote the cart line's words before they shared them. */
const oldProductPageLabel = (variant: ProductVariant | null): string | undefined => {
  if (!variant) return undefined;
  try {
    const attrs =
      typeof variant.attributes === "string" ? JSON.parse(variant.attributes) : variant.attributes;
    if (attrs && typeof attrs === "object" && Object.keys(attrs).length > 0) {
      return Object.entries(attrs)
        .map(([key, value]) => `${key}: ${value}`)
        .join(", ");
    }
  } catch {
    /* logged there */
  }
  return variant.name || undefined;
};

describe("the cart line's words for the chosen option", () => {
  const cases: [string, ProductVariant][] = [
    ["colour and size", v("a", { color: "Red", size: "A4" })],
    [
      "three attributes in their stored order",
      v("b", { size: "A4", material: "Paper", color: "Red" }),
    ],
    ["attributes as a JSON string", v("c", '{"color":"Blue"}')],
    ["no attributes: the name", v("d", {})],
    ["no attributes and no name", v("e", {}, { name: "" })],
    ["attributes that are not JSON: the name", v("f", "{oops")],
    ["attributes missing: the name", v("g", undefined)],
    ["attributes null: the name", v("h", null)],
    ["a JSON string that reads as nothing: the name", v("i", "null")],
  ];
  it.each(cases)("%s: as the product page wrote it", (_label, variant) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(chosenVariantProps(variant).variantLabel).toBe(oldProductPageLabel(variant));
  });
  it("variantLabel keeps its answer for the cart and reorder", () => {
    expect(variantLabel(v("a", { size: "2x3", color: "Red" }))).toBe("size: 2x3, color: Red");
    expect(variantLabel(v("d", {}, { name: "Pack" }))).toBe("Pack");
  });
});

describe("chosenVariantProps", () => {
  it("is all left out when nothing is chosen", () => {
    expect(chosenVariantProps(null)).toEqual({
      variantId: undefined,
      variantPrice: undefined,
      variantStock: undefined,
      variantLabel: undefined,
    });
  });
  it("gives the option's id, price as a number, stock and label", () => {
    expect(
      chosenVariantProps(v("x", { color: "Red" }, { price: "120.50", stockQuantity: 3 })),
    ).toEqual({
      variantId: "x",
      variantPrice: 120.5,
      variantStock: 3,
      variantLabel: "color: Red",
    });
  });
  it("a stock of zero is zero, not left out", () => {
    expect(chosenVariantProps(v("x", {}, { stockQuantity: 0 })).variantStock).toBe(0);
  });
});

describe("optionRequired", () => {
  it("is undecided while loading or after a failure", () => {
    expect(optionRequired([v("a", {})], true, null)).toBeUndefined();
    expect(optionRequired([v("a", {})], false, "Failed")).toBeUndefined();
  });
  it("is true with an active option and false with none", () => {
    expect(optionRequired([v("a", {})], false, null)).toBe(true);
    expect(optionRequired([v("a", {}, { isActive: false })], false, null)).toBe(false);
    expect(optionRequired([], false, null)).toBe(false);
  });
  it("an option without an isActive flag counts as active", () => {
    expect(optionRequired([v("a", {}, { isActive: undefined })], false, null)).toBe(true);
  });
});

describe("useVariantSelection", () => {
  // The screens hold their options in state, so the same list comes back on every render (a new [] each time would loop)
  const NONE: ProductVariant[] = [];
  const list = [
    v("red-a4", { color: "Red", size: "A4" }, { isDefault: true }),
    v("red-a5", { color: "Red", size: "A5" }, { stockQuantity: 0 }),
    v("blue-a4", { color: "Blue", size: "A4" }, { stockQuantity: 2 }),
    v("blue-a5", { color: "Blue", size: "A5", material: "Card" }),
  ];

  it("lists what can be chosen: colours, sizes and any other attribute by name", () => {
    const { result } = renderHook(() => useVariantSelection("p1", list));
    expect(result.current.availableAttributes).toEqual({
      colors: ["Red", "Blue"],
      sizes: ["A4", "A5"],
      material: ["Card"],
    });
  });

  it("starts on the default and reports its attributes", () => {
    const { result } = renderHook(() => useVariantSelection("p1", list));
    expect(result.current.selectedVariant?.id).toBe("red-a4");
    expect(result.current.selectedAttributes).toEqual({ color: "Red", size: "A4" });
  });

  it("picking a value finds the option with exactly those attributes, and saves the choice", () => {
    const { result } = renderHook(() => useVariantSelection("p1", list));
    act(() => result.current.handleAttributeChange("color", "Blue"));
    expect(result.current.selectedVariant?.id).toBe("blue-a4");
    expect(JSON.parse(memory.get("variant-prefs-p1") ?? "{}")).toEqual({
      color: "Blue",
      size: "A4",
    });
  });

  it("a combination that does not exist chooses no option", () => {
    const { result } = renderHook(() => useVariantSelection("p1", list));
    act(() => result.current.handleAttributeChange("size", "A5"));
    act(() => result.current.handleAttributeChange("color", "Blue"));
    // Blue, A5 exists but with material Card; the start has no material, so Blue A5 matches by color+size only
    expect(result.current.selectedVariant?.id).toBe("blue-a5");
    act(() => result.current.handleAttributeChange("size", "A9"));
    expect(result.current.selectedVariant).toBeNull();
  });

  it("marks the values nobody has in stock together with the choice", () => {
    const { result } = renderHook(() => useVariantSelection("p1", list));
    // Red chosen: there is no red A5 in stock, so A5 is out; A4 and both colours are not
    expect(result.current.disabledCombos.size?.has("A5")).toBe(true);
    expect(result.current.disabledCombos.size?.has("A4") ?? false).toBe(false);
    expect(result.current.disabledCombos.color).toBeUndefined();
  });

  it("with a size that has no red in stock, Red is disabled", () => {
    const { result } = renderHook(() => useVariantSelection("p1", list));
    act(() => result.current.handleAttributeChange("size", "A5"));
    expect(result.current.disabledCombos.color?.has("Red")).toBe(true);
    expect(result.current.disabledCombos.color?.has("Blue") ?? false).toBe(false);
  });

  it("a new choice sets the quantity back to 1; the start does not touch a quantity already raised", () => {
    const { result } = renderHook(() => useVariantSelection("p1", list));
    expect(result.current.quantity).toBe(1);
    act(() => result.current.setQuantity(4));
    expect(result.current.quantity).toBe(4);
    act(() => result.current.handleAttributeChange("color", "Blue"));
    expect(result.current.quantity).toBe(1);
  });

  it("no options: nothing chosen, nothing to list", () => {
    const { result } = renderHook(() => useVariantSelection("p1", NONE));
    expect(result.current.selectedVariant).toBeNull();
    expect(result.current.selectedAttributes).toEqual({});
    expect(result.current.availableAttributes).toEqual({ colors: [], sizes: [] });
  });

  it("goes again to the start when the options change", () => {
    const { result, rerender } = renderHook(({ vs }) => useVariantSelection("p1", vs), {
      initialProps: { vs: NONE },
    });
    expect(result.current.selectedVariant).toBeNull();
    rerender({ vs: list });
    expect(result.current.selectedVariant?.id).toBe("red-a4");
  });
});
