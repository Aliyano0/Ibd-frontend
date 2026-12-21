/** Spec 065 phase 1: search result texts, addresses that moved, and one real address for every public page. */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  DESCRIPTION_MAX,
  TITLE_MAX,
  jsonLd,
  openingSentence,
  plainText,
  productSeoDescription,
  productSeoTitle,
} from "@/lib/seo";
import type { Product } from "@/types/api";

vi.mock("@sentry/nextjs/config", () => ({ withSentryConfig: (config: unknown) => config }));

const product = (extra: Record<string, unknown> = {}) =>
  ({
    name: "Osaka Tape",
    description: "Strong PVC tape for parcels, offices and shops. Many colours.",
    price: "1520",
    inStock: true,
    brand: null,
    ...extra,
  }) as unknown as Product;
const title = (name: string) => productSeoTitle({ name, brand: null });

describe("product titles", () => {
  it("say the price words and the shop when there is room", () => {
    expect(title("Osaka Tape")).toBe("Osaka Tape Price in Pakistan | Iqbal Book Depot");
  });

  it("lose the shop, then the brackets, then the price words, never the name", () => {
    expect(title("Dux Jumbo 12 Color Pencils")).toBe(
      "Dux Jumbo 12 Color Pencils Price in Pakistan",
    );
    expect(title("Holographic  Decorated Sheet  (pack of 96sheet)")).toBe(
      "Holographic Decorated Sheet Price in Pakistan",
    );
    const long = "A very long product name that fills the whole of the title on its own line";
    expect(title(long)).toBe(long);
    expect(title("Spiral Notebook 70g Indonesia paper A5").length).toBeLessThanOrEqual(TITLE_MAX);
  });

  it("drop emoji and name the brand", () => {
    expect(title("Dux Pencil ✏️")).toMatch(/^Dux Pencil Price/);
    expect(plainText("Money Tester Pen🖊️ (Fake)")).toBe("Money Tester Pen (Fake)");
    const brand = { id: "b", name: "Polo", slug: "polo", type: "BRAND" as const };
    expect(productSeoTitle({ name: "Sticky Notes", brand })).toMatch(/^Polo Sticky Notes Price/);
  });
});

describe("product descriptions", () => {
  it("put the price and stock first and delivery last", () => {
    expect(productSeoDescription(product())).toBe(
      "Rs. 1,520, in stock. Strong PVC tape for parcels, offices and shops. Delivery all over Pakistan.",
    );
    expect(productSeoDescription(product({ inStock: false }))).toContain("out of stock");
  });

  it("stay short, and cut at a word", () => {
    const text = productSeoDescription(product({ description: "word ".repeat(80) }));
    expect(text.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
    expect(text).toMatch(/word… Delivery all over Pakistan\.$/);
  });

  it("show the live sale price, and not one that has ended", () => {
    const sale = { salePrice: 999, regularPrice: 1520 };
    const now = Date.parse("2026-12-14T00:00:00Z");
    const text = (saleEndsAt: string) =>
      productSeoDescription(product({ ...sale, saleEndsAt }), now);
    expect(text("2026-12-20T00:00:00Z")).toMatch(/^Rs\. 999,/);
    expect(text("2026-12-01T00:00:00Z")).toMatch(/^Rs\. 1,520,/);
  });

  it("say From when options differ in price", () => {
    const variantOptions = { fromPrice: 300, priceVaries: true };
    expect(productSeoDescription(product({ variantOptions }))).toMatch(/^From Rs\. 300,/);
  });

  it("work without a description", () => {
    expect(productSeoDescription(product({ description: null }))).toBe(
      "Rs. 1,520, in stock. Osaka Tape. Delivery all over Pakistan.",
    );
  });

  it("skip a heading line and labels", () => {
    expect(
      openingSentence(
        "Dux Smiley Eraser – 48 Pcs\n\nMake erasing fun and colourful with Dux erasers. More.",
      ),
    ).toBe("Make erasing fun and colourful with Dux erasers.");
    expect(
      openingSentence(
        "Product Description: A strong brush set made for students and artists. More.",
      ),
    ).toBe("A strong brush set made for students and artists.");
    expect(openingSentence("Osaka tape")).toBe("Osaka tape");
  });
});

it("structured data cannot close its script tag", () => {
  expect(jsonLd({ name: "</script><b>" })).not.toContain("<");
});

describe("moved addresses", () => {
  it("lead to the present pages for good", async () => {
    const { default: config } = await import("@/next.config");
    const redirects = await config.redirects!();
    const target = (source: string) => redirects.find((entry) => entry.source === source);
    expect(target("/product/white-board-size-6by4")).toMatchObject({
      destination: "/product/whiteboard",
      permanent: true,
    });
    expect(target("/product/mouse-book")?.destination).toBe("/product/mouse-rat-trap-book");
    expect(target("/englishislamicbooks.html")?.destination).toBe(
      "/product/oxford-salam-islamiyat",
    );
  });
});

describe("the real address of every page", () => {
  /** Pages that are kept out of search, so they need none */
  const PRIVATE = /^app\/(admin|\(protected\)|auth|review|track-order)\//;
  const pages = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? pages(join(dir, entry.name))
        : entry.name === "page.tsx"
          ? [join(dir, entry.name)]
          : [],
    );

  it("is set by the page itself, never by the layout", () => {
    expect(readFileSync("app/layout.tsx", "utf8")).not.toMatch(/canonical:/);
    const missing = pages("app")
      .filter((file) => !PRIVATE.test(file))
      // Searches and filters: kept out of search engines, with no address of their own (spec 065 D7, 072 §4.2)
      .filter((file) => file !== "app/lists/filtered/page.tsx")
      .filter((file) => !/canonical/.test(readFileSync(file, "utf8")));
    expect(missing).toEqual([]);
  });

  it("no page points at the social picture that does not exist", () => {
    const files = ["app/page.tsx", "app/kits/[slug]/page.tsx", "app/[campaignSlug]/page.tsx"];
    for (const file of files)
      expect(readFileSync(file, "utf8")).not.toContain("opengraph-image.png");
  });
});
