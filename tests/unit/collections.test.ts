import { describe, it, expect } from "vitest";
import {
  categoryPath,
  findCategory,
  hasProducts,
  mainCategoryChain,
  readPlace,
} from "@/lib/collections";
import { legacyCategoryTarget } from "@/lib/legacyCategories";
import { relatedProducts } from "@/lib/relatedProducts";
import type { Product } from "@/types/api";

const tree = [
  {
    id: "office",
    name: "Office Supplies",
    slug: "office-supplies",
    isActive: true,
    _count: { productCategories: 2 },
    children: [
      {
        id: "staplers",
        name: "Staplers & Punches",
        slug: "staplers-punches",
        isActive: true,
        _count: { productCategories: 6 },
      },
      {
        id: "desk",
        name: "Desk Organizers",
        slug: "desk-organizers",
        isActive: true,
        _count: { productCategories: 0 },
      },
    ],
  },
];

describe("category addresses", () => {
  it("are made from the slug, so a rename keeps them", () => {
    expect(categoryPath({ slug: "office-supplies" })).toBe("/category/office-supplies");
  });

  it("tell what a page is about", () => {
    expect(readPlace("/category/pens")).toEqual({ category: "pens" });
    expect(readPlace("/brand/dollar")).toEqual({ brand: "dollar" });
    for (const path of ["/products", "/category", "/category/a/b", null])
      expect(readPlace(path)).toEqual({});
  });
});

describe("the category tree", () => {
  it("finds a category by name or slug, in any case", () => {
    expect(findCategory("office supplies", tree)?.id).toBe("office");
    expect(findCategory("STAPLERS-PUNCHES", tree)?.id).toBe("staplers");
    expect(findCategory("nothing", tree)).toBeNull();
  });

  it("prefers a product's most exact category", () => {
    const names = (slugs: string[]) => mainCategoryChain(slugs, tree).map((entry) => entry.name);
    expect(names(["office-supplies", "staplers-punches"])).toEqual([
      "Office Supplies",
      "Staplers & Punches",
    ]);
    expect(names(["office-supplies"])).toEqual(["Office Supplies"]);
    expect(names(["gone"])).toEqual([]);
  });

  it("offers only categories with products, and never hides one for a missing count", () => {
    expect(hasProducts(tree[0]!)).toBe(true);
    expect(hasProducts(tree[0]!.children[1]!)).toBe(false);
    expect(
      hasProducts({
        _count: { productCategories: 0 },
        children: [{ _count: { productCategories: 1 } }],
      }),
    ).toBe(true);
    expect(hasProducts({})).toBe(true);
  });
});

describe("old category addresses", () => {
  const target = (query: string) => legacyCategoryTarget(new URLSearchParams(query));

  it("lead to the category's page, with the other parameters kept", () => {
    expect(target("category=office%20supplies")).toBe("/category/office-supplies");
    expect(target("category=Glue%20Guns/Sticks%20%26%20Liquid%20Glue")).toBe(
      "/category/glue-sticks-liquid",
    );
    expect(target("category=pens&brand=dollar&page=2")).toBe("/category/pens?brand=dollar&page=2");
    expect(target("category=office-supplies")).toBe("/category/office-supplies");
  });

  it("know the names used before a rename", () => {
    expect(target("category=Books")).toBe("/category/books-reading");
    expect(target("category=stationery")).toBe("/products");
  });

  it("leave lists, unknown names and other pages alone", () => {
    for (const query of [
      "",
      "category=pens&category=pencils",
      "category=zzz",
      "category=constructor",
      "collection=featured&category=pens",
    ])
      expect(target(query)).toBeNull();
  });
});

describe("related products", () => {
  const item = (id: string, inStock = true) => ({ id, inStock }) as Product;
  const pool = ["a", "b", "c", "d", "e", "f"].map((id) => item(id));
  const shown = (id: string, from = pool) =>
    relatedProducts({ id }, from).map((product) => product.id);

  it("are the next ones round, never the product itself", () => {
    expect(shown("a")).toEqual(["b", "c", "d", "e"]);
    expect(shown("e")).toEqual(["f", "a", "b", "c"]);
  });

  it("give every product the same number of links", () => {
    const links = pool.flatMap((product) => shown(product.id));
    for (const product of pool) expect(links.filter((id) => id === product.id)).toHaveLength(4);
  });

  it("put products out of stock last", () => {
    expect(
      shown("a", [item("a"), item("b", false), item("c"), item("d"), item("e"), item("f")]),
    ).toEqual(["c", "d", "e", "f"]);
    expect(shown("a", [item("a"), item("b", false), item("c")])).toEqual(["c", "b"]);
  });
});

import { formatRs } from "@/lib/shipping";

describe("formatRs", () => {
  it("writes whole rupees with thousands separators", () => {
    expect(formatRs(950)).toBe("Rs. 950");
    expect(formatRs(1500)).toBe("Rs. 1,500");
    expect(formatRs(1200000)).toBe("Rs. 1,200,000");
  });
  it("accepts the strings the API returns and drops a .00", () => {
    expect(formatRs("950.00")).toBe("Rs. 950");
    expect(formatRs("1500")).toBe("Rs. 1,500");
  });
  it("keeps real paisa", () => {
    expect(formatRs(99.5)).toBe("Rs. 99.50");
  });
  it("never prints NaN", () => {
    expect(formatRs(undefined)).toBe("Rs. 0");
    expect(formatRs("abc")).toBe("Rs. 0");
  });
});
