/** Spec 065 §4.4: the sitemap, served by an ordinary route so that Vercel refreshes it. */
import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, revalidate } from "@/app/api/sitemap/route";
import { categoryEntries } from "@/lib/sitemap";

const api = vi.hoisted(() => ({
  getProducts: vi.fn(),
  getCategoryTreeView: vi.fn(),
  getCampaignSlugs: vi.fn(),
  getKits: vi.fn(),
  getBrandOptions: vi.fn(),
}));
vi.mock("@/app/actions/products", () => ({
  getProducts: api.getProducts,
  getCategoryTreeView: api.getCategoryTreeView,
}));
vi.mock("@/app/actions/campaigns", () => ({ getCampaignSlugs: api.getCampaignSlugs }));
vi.mock("@/app/actions/kits", () => ({ getKits: api.getKits }));
vi.mock("@/app/actions/brands", () => ({ getBrandOptions: api.getBrandOptions }));
vi.mock("@sentry/nextjs/config", () => ({ withSentryConfig: (config: unknown) => config }));

const ok = (data: unknown) => ({ success: true, data });
const failed = { success: false, error: { code: "TIMEOUT" } };
const category = (name: string, count: number, children: unknown[] = [], isActive = true) => ({
  name,
  slug: name.toLowerCase(),
  isActive,
  _count: { productCategories: count },
  children,
});

beforeEach(() => {
  api.getProducts.mockResolvedValue(
    ok({
      products: [
        {
          slug: "tape",
          isActive: true,
          updatedAt: "2026-12-01T10:00:00.000Z",
          images: [{ url: "https://res.cloudinary.com/x/a.jpg?a=1&b=2" }],
          categories: [{ category: { slug: "office" } }],
        },
        { slug: "glue", isActive: true, categories: [{ category: { slug: "office" } }] },
        { slug: "clip", isActive: true, categories: [{ category: { slug: "office" } }] },
        { slug: "hidden", isActive: false, updatedAt: "2026-12-05T10:00:00.000Z" },
      ],
    }),
  );
  api.getCategoryTreeView.mockResolvedValue(
    ok({ categories: [category("Office", 5), category("Empty", 0)] }),
  );
  api.getCampaignSlugs.mockResolvedValue(
    ok({
      campaigns: [
        { slug: "school", status: "live" },
        { slug: "old", status: "ended" },
      ],
    }),
  );
  api.getKits.mockResolvedValue(ok({ kits: [] }));
  api.getBrandOptions.mockResolvedValue(
    ok({
      brands: [
        { slug: "dollar", count: 3 },
        { slug: "tiny", count: 2 },
      ],
    }),
  );
});
afterEach(() => vi.unstubAllEnvs());

const body = async () => (await GET()).text();

describe("sitemap", () => {
  it("lists products, categories with enough products and live campaigns", async () => {
    const xml = await body();
    expect(xml).toContain("<loc>https://iqbalbookdepot.com</loc>");
    expect(xml).toContain("/product/tape</loc>\n<lastmod>2026-12-01T10:00:00.000Z</lastmod>");
    expect(xml).toContain("a.jpg?a=1&amp;b=2");
    expect(xml).toContain("/category/office</loc>\n<lastmod>2026-12-01");
    expect(xml).toContain("/school</loc>");
    expect(xml).toContain("/brand/dollar</loc>");
    for (const absent of [
      "hidden",
      "category/empty",
      "/old<",
      "brand/tiny",
      "/kits",
      "priority",
      "changefreq",
    ])
      expect(xml).not.toContain(absent);
  });

  it("is well-formed XML", async () => {
    const parsed = new DOMParser().parseFromString(await body(), "application/xml");
    expect(parsed.querySelector("parsererror")).toBeNull();
    expect(parsed.querySelectorAll("url").length).toBeGreaterThan(8);
  });

  it("fails rather than publish a list without products, so the last good one stays", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    api.getProducts.mockResolvedValue(failed);
    await expect(GET()).rejects.toThrow(/products could not be loaded/);
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    const xml = await body();
    expect(xml).toContain("/products</loc>");
    expect(xml).not.toContain("/product/");
  });

  it("counts a parent's and its subcategories' products, each once, and skips hidden categories", () => {
    const tree = [
      category("Writing", 0, [category("Pens", 2), category("Pencils", 1)]),
      category("Paper", 2, [category("A4", 2)]),
      category("Office", 1, [category("Closed", 2, [], false)]),
      category("Gone", 3, [category("Below", 3)], false),
    ];
    const product = (day: number, ...slugs: string[]) => ({
      updatedAt: `2026-12-0${day}T00:00:00.000Z`,
      categories: slugs.map((slug) => ({ category: { slug } })),
    });
    const products = [
      product(1, "pens"),
      product(5, "pens"),
      product(2, "pencils"),
      product(1, "paper", "a4"),
      product(1, "paper", "a4"),
      product(1, "office"),
      product(1, "closed"),
      product(1, "closed"),
      ...[1, 2, 3].map((day) => product(day, "gone", "below")),
    ];
    expect(categoryEntries(tree as never, products as never)).toEqual([
      { path: "/category/writing", lastModified: "2026-12-05T00:00:00.000Z" },
    ]);
  });

  it("is not a route Next.js would freeze on Vercel", async () => {
    expect(existsSync("app/sitemap.ts")).toBe(false);
    expect(revalidate).toBe(3600);
    const { default: config } = await import("@/next.config");
    const rewrites = (await config.rewrites!()) as { beforeFiles: unknown[] };
    // First, so no other rule can answer for it
    expect(rewrites.beforeFiles[0]).toEqual({
      source: "/sitemap.xml",
      destination: "/api/sitemap",
    });
  });
});
