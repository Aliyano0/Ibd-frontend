/**
 * Spec 065 phases 2 and 4: lists rendered on the server, and a page of its own for each category and brand. The real
 * pages and the real shop component are used; only the API is faked.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { useMemo, useSyncExternalStore, type ReactElement } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import CategoryPage, { generateMetadata as categoryMetadata } from "@/app/category/[slug]/page";
import CategoryLayout from "@/app/category/[slug]/layout";
import BrandPage, { generateMetadata as brandMetadata } from "@/app/brand/[slug]/page";
import ProductsPage, { generateMetadata as shopMetadata } from "@/app/products/page";

const api = vi.hoisted(() => ({
  getCatalogue: vi.fn(),
  getCategoryTreeView: vi.fn(),
  getBrandOptions: vi.fn(),
}));
vi.mock("@/app/actions/catalogue", () => ({ getCatalogue: api.getCatalogue }));
vi.mock("@/app/actions/products", () => ({
  getCategoryTreeView: api.getCategoryTreeView,
  getProducts: vi.fn(),
}));
vi.mock("@/app/actions/brands", () => ({ getBrandOptions: api.getBrandOptions }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()),
  useRouter: vi.fn(() => ({ push: vi.fn(), prefetch: vi.fn() })),
  usePathname: vi.fn(),
  useSearchParams: vi.fn(),
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

// ── The address, as Next.js exposes it ────────────────────────────────
const listeners = new Set<() => void>();
const replace = window.history.replaceState.bind(window.history);
window.history.replaceState = (...args) => {
  replace(...args);
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => (
  listeners.add(listener),
  () => listeners.delete(listener)
);
const usePath = () =>
  useSyncExternalStore(
    subscribe,
    () => window.location.pathname,
    () => window.location.pathname,
  );
const useQuery = () => {
  const query = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => window.location.search,
  );
  return useMemo(() => new URLSearchParams(query), [query]);
};

const category = (slug: string, name: string, count: number, children: object[] = []) => ({
  id: `c-${slug}`,
  slug,
  name,
  isActive: true,
  description: `All our ${name.toLowerCase()}`,
  _count: { productCategories: count },
  children,
});
const tree = [
  category("writing", "Writing Instruments", 0, [
    category("pens", "Pens", 30),
    category("quills", "Quills", 0),
  ]),
  category("paper", "Paper", 2),
];
const ok = (data: object) => ({ success: true, data });
let total = 30;

beforeEach(() => {
  total = 30;
  vi.mocked(usePathname).mockImplementation(usePath);
  vi.mocked(useSearchParams).mockImplementation(useQuery as never);
  api.getCategoryTreeView.mockResolvedValue(ok({ categories: tree }));
  api.getBrandOptions.mockResolvedValue(
    ok({
      brands: [
        { slug: "dollar", name: "Dollar", type: "BRAND", count: 5 },
        { slug: "tiny", name: "Tiny", type: "PUBLISHER", count: 1 },
      ],
    }),
  );
  api.getCatalogue.mockReset();
  api.getCatalogue.mockImplementation(async ({ page, limit }: { page: number; limit: number }) => ({
    products: ok({
      products: Array.from(
        { length: Math.max(0, Math.min(limit, total - (page - 1) * limit)) },
        (_, i) => ({
          id: `p${page}-${i}`,
          name: `Item ${page}-${i}`,
          slug: `item-${page}-${i}`,
          price: "50",
          inStock: true,
          images: [],
          categories: [],
          badges: [],
          totalReviews: 0,
          isActive: true,
        }),
      ),
      pagination: { total, totalPages: Math.ceil(total / limit), page, limit },
    }),
    brands: ok({ brands: [{ slug: "dollar", name: "Dollar", type: "BRAND", count: 5 }] }),
  }));
});

type Query = Record<string, string>;
const props = (slug: string, query: Query = {}) => ({
  params: Promise.resolve({ slug }),
  searchParams: Promise.resolve(query),
});
const visit = (path: string) => replace(null, "", path);
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 700)));
const links = (html: string) =>
  [...html.matchAll(/href="(\/product\/[^"]+)"/g)].map((match) => match[1]);
const openPage = async (path: string, page: Promise<ReactElement>) => {
  visit(path);
  const element = await page;
  api.getCatalogue.mockClear();
  return render(element);
};

describe("lists in the server's HTML", () => {
  it.each<[string, () => Promise<ReactElement>]>([
    ["/products", () => ProductsPage({ searchParams: Promise.resolve({}) })],
    ["/category/pens", () => CategoryPage(props("pens"))],
    ["/brand/dollar", () => BrandPage(props("dollar"))],
  ])("%s has 24 products, visible, and a link to page 2", async (path, page) => {
    visit(path);
    const html = renderToString(await page());
    expect(new Set(links(html)).size).toBe(24);
    expect(html).toContain(`href="${path}?page=2"`);
    expect(html).toContain("30 items found");
    expect(html).not.toContain("opacity:0");
    expect(html).toContain('"@type":"ItemList"');
  });

  it("page 2 has the rest", async () => {
    visit("/category/pens?page=2");
    expect(
      new Set(links(renderToString(await CategoryPage(props("pens", { page: "2" }))))),
    ).toHaveProperty("size", 6);
  });

  it("is not asked for again by the browser", async () => {
    await openPage(
      "/products?category=pens&brand=dollar",
      ProductsPage({ searchParams: Promise.resolve({ category: "pens", brand: "dollar" }) }),
    );
    await settle();
    expect(api.getCatalogue).not.toHaveBeenCalled();
    expect(screen.getAllByText("Item 1-0").length).toBeGreaterThan(0);
  });

  it("is loaded by the browser when the server could not", async () => {
    visit("/products");
    api.getCatalogue.mockRejectedValueOnce(new Error("down"));
    render(await ProductsPage({ searchParams: Promise.resolve({}) }));
    await settle();
    expect(screen.getByText("30 items found")).toBeTruthy();
  });
});

describe("a category's page", () => {
  it("says what it is, with its parent and the subcategories that have products", async () => {
    await openPage("/category/pens", CategoryPage(props("pens")));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Pens");
    expect(screen.getByText("All our pens")).toBeTruthy();
    const crumbs = within(screen.getByRole("navigation", { name: "Breadcrumb" }));
    expect(crumbs.getByRole("link", { name: "Writing Instruments" }).getAttribute("href")).toBe(
      "/category/writing",
    );
  });

  it("offers no empty subcategory", async () => {
    await openPage("/category/writing", CategoryPage(props("writing")));
    const subs = within(screen.getByRole("list", { name: "Subcategories" }));
    expect(subs.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/category/pens",
    ]);
  });

  it("is a 404 when unknown, and an error when the API fails", async () => {
    const layout = (slug: string) =>
      CategoryLayout({ children: null, params: Promise.resolve({ slug }) });
    await expect(layout("zzz")).rejects.toThrow("NOT_FOUND");
    await expect(layout("pens")).resolves.toBeTruthy();
    api.getCategoryTreeView.mockResolvedValue({ success: false, error: { code: "TIMEOUT" } });
    await expect(layout("pens")).rejects.toThrow(/could not be loaded/);
  });

  it("shows an error, not an empty category, when its products cannot be loaded", async () => {
    api.getCatalogue.mockResolvedValue({
      products: { success: false },
      brands: { success: false },
    });
    await expect(CategoryPage(props("pens"))).rejects.toThrow(/could not be loaded/);
    // In the layout: below it the loading screen has been sent already, and the answer would be a 200
    const layout = CategoryLayout({ children: null, params: Promise.resolve({ slug: "pens" }) });
    await expect(layout).rejects.toThrow(/could not be loaded/);
  });

  it("keeps its address while its own filters change, and leaves it for another choice", async () => {
    await openPage("/category/pens?page=2", CategoryPage(props("pens", { page: "2" })));
    await settle();
    const address = () => window.location.pathname + window.location.search;
    const tick = async (name: RegExp) => {
      fireEvent.click(screen.getAllByRole("checkbox", { name })[0]!);
      await settle();
    };
    await tick(/Dollar/);
    expect(address()).toBe("/category/pens?brand=dollar");
    expect(api.getCatalogue.mock.calls.at(-1)![0]).toEqual({
      page: 1,
      limit: 24,
      categoryId: "c-pens",
      brand: "dollar",
    });
    await tick(/^Paper/);
    expect(address()).toBe("/products?category=pens&category=paper&brand=dollar");
    await tick(/Dollar/);
    await tick(/^Paper/);
    expect(address()).toBe("/products?category=pens");
    expect(api.getCatalogue.mock.calls.at(-1)![0]).toEqual({
      page: 1,
      limit: 24,
      categoryId: "c-pens",
    });
  }, 15_000);
});

describe("what search engines are told", () => {
  const hidden = { index: false, follow: true };

  it("a category: its own title and address, page by page", async () => {
    const first = await categoryMetadata(props("pens"));
    expect(first.title).toEqual({ absolute: "Pens Price in Pakistan | Iqbal Book Depot" });
    expect(first.alternates?.canonical).toBe("/category/pens");
    expect(first.robots).toBeUndefined();
    const second = await categoryMetadata(props("pens", { page: "2" }));
    expect(second.alternates?.canonical).toBe("/category/pens?page=2");
    expect(second.title).toEqual({
      absolute: "Pens Price in Pakistan | Iqbal Book Depot – Page 2",
    });
  });

  it("not to list thin, filtered or missing pages", async () => {
    expect((await categoryMetadata(props("pens", { brand: "dollar" }))).robots).toEqual(hidden);
    expect((await categoryMetadata(props("pens", { page: "9" }))).robots).toEqual(hidden);
    expect((await categoryMetadata(props("zzz"))).robots).toEqual(hidden);
    expect((await shopMetadata({ searchParams: Promise.resolve({ page: "9" }) })).robots).toEqual(
      hidden,
    );
    expect((await brandMetadata(props("tiny"))).robots).toEqual(hidden);
    total = 2;
    expect((await categoryMetadata(props("paper"))).robots).toEqual(hidden);
    total = 3;
    expect((await categoryMetadata(props("paper"))).robots).toBeUndefined();
  });

  it("a brand has its own page, and the old one-category address points to the category", async () => {
    const brand = await brandMetadata(props("dollar"));
    expect(brand.title).toEqual({
      absolute: "Dollar Products Price in Pakistan | Iqbal Book Depot",
    });
    expect(brand.alternates?.canonical).toBe("/brand/dollar");
    const old = await shopMetadata({ searchParams: Promise.resolve({ category: "pens" }) });
    expect(old.alternates?.canonical).toBe("/category/pens");
  });
});
