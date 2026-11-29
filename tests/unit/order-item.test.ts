/**
 * Order lines (customer orders, admin orders, guest tracking) show the chosen size or colour and link to the
 * product by slug. Regression guard for two reported faults:
 *   1. the lines showed only the product name, though the emails printed the colour;
 *   2. the links used the product id, and `/product/[slug]` answers 404 for an id.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { orderItemProductHref, orderItemVariantLabel } from "@/lib/orderItem";
import type { OrderItem } from "@/types/api";

const line = (
  over: Partial<Omit<OrderItem, "variantAttributes">> & {
    variantAttributes?: Record<string, string> | string | null;
  } = {},
): OrderItem =>
  ({
    id: "itm_1",
    orderId: "ord_1",
    productId: "cmuvnbmwu0005011k9nvu16uo",
    productName: "ORO Inventer Rollerball Pen",
    sku: "ORO-GRN",
    quantity: 1,
    unitPrice: 400,
    totalPrice: 400,
    price: 400,
    ...over,
  }) as OrderItem;

describe("orderItemVariantLabel", () => {
  it("spells out the attributes, e.g. the colour that was picked", () => {
    expect(orderItemVariantLabel(line({ variantAttributes: { colour: "Green" } }))).toBe(
      "colour: Green",
    );
  });

  it("reads attributes that the API still sends as a JSON string", () => {
    expect(
      orderItemVariantLabel(line({ variantAttributes: '{"size":"A4","colour":"Green"}' })),
    ).toBe("size: A4, colour: Green");
  });

  it("falls back to the variant's name", () => {
    expect(orderItemVariantLabel(line({ variantName: "Green" }))).toBe("Green");
  });

  it("is null for a product without options", () => {
    expect(orderItemVariantLabel(line())).toBeNull();
  });

  it("survives malformed attributes without throwing", () => {
    expect(
      orderItemVariantLabel(line({ variantAttributes: "{not json", variantName: "Green" })),
    ).toBe("Green");
  });
});

describe("orderItemProductHref", () => {
  it("links by slug, the only key /product/[slug] resolves", () => {
    expect(
      orderItemProductHref(
        line({
          product: { slug: "oro-inventer-rollerball-pen" } as OrderItem["product"],
        }),
      ),
    ).toBe("/product/oro-inventer-rollerball-pen");
  });

  it("has no link when the product is gone, rather than a link that 404s", () => {
    expect(orderItemProductHref(line())).toBeNull();
  });
});

/** Guard: order screens must not build a product link from an id. */
const ROOT = path.resolve(__dirname, "../..");
const SCAN = ["app", "components"];
const SKIP = new Set(["app/product/[slug]/page.tsx"]);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

const files = SCAN.flatMap((dir) => sourceFiles(path.join(ROOT, dir))).filter(
  (file) => !SKIP.has(path.relative(ROOT, file).split(path.sep).join("/")),
);

describe("product link guard", () => {
  it("scans the storefront and admin sources", () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it("no /product/ link built from a product id", () => {
    const offenders = files.flatMap((file) =>
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .flatMap((line, i) =>
          /`\/product\/\$\{[^}]*productId[^}]*\}`/.test(line)
            ? [`${path.relative(ROOT, file)}:${i + 1}`]
            : [],
        ),
    );
    expect(offenders).toEqual([]);
  });
});
