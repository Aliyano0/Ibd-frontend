/**
 * Spec 065 D5: the shop shows 24 products a page, and the page number is in the address. The real shop page is
 * rendered; only the server call is faked.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useMemo, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import ProductsPageClient from "@/app/products/ProductsPageClient";
import { generateMetadata } from "@/app/products/page";
import { pageQuery, readPageParam } from "@/lib/productsUrl";
import type { Category } from "@/types/api";

const getCatalogue = vi.hoisted(() => vi.fn());
vi.mock("@/app/actions/catalogue", () => ({ getCatalogue }));
vi.mock("@/app/actions/products", () => ({
  getCategoryTreeView: vi.fn(async () => ({ success: true, data: { categories: [] } })),
  getProducts: vi.fn(),
}));

// ── The address, as Next.js exposes it ────────────────────────────────
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());
const replace = window.history.replaceState.bind(window.history);
const push = window.history.pushState.bind(window.history);
window.history.replaceState = (...args) => (replace(...args), notify());
window.history.pushState = (...args) => (push(...args), notify());
window.addEventListener("popstate", notify);
const useAddress = () => {
  const search = useSyncExternalStore(
    (listener) => (listeners.add(listener), () => listeners.delete(listener)),
    () => window.location.search,
  );
  return useMemo(() => new URLSearchParams(search), [search]);
};

const pens = { id: "c-pens", name: "Pens", slug: "pens", isActive: true } as Category;
const open = (url: string) => {
  replace(null, "", url);
  return render(<ProductsPageClient initialCategories={[pens]} />);
};
const requests = () => getCatalogue.mock.calls.map((call) => call[0]);
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 700)));
const back = () =>
  act(async () => {
    window.history.back();
    await new Promise((resolve) => setTimeout(resolve, 100));
  });
const link = (name: string) => screen.getByRole("link", { name });

beforeEach(() => {
  vi.mocked(useSearchParams).mockImplementation(useAddress as never);
  window.scrollTo = vi.fn() as never;
  getCatalogue.mockReset();
  getCatalogue.mockImplementation(async ({ page, limit }: { page: number; limit: number }) => ({
    products: {
      success: true,
      data: { products: [], pagination: { total: 70, totalPages: 3, page, limit } },
    },
    brands: { success: true, data: { brands: [] } },
  }));
});

describe("pages of the shop", () => {
  it("asks for 24 products", async () => {
    open("/products");
    await settle();
    expect(requests()).toEqual([{ page: 1, limit: 24 }]);
  });

  it("opens the page named in the address, with one request", async () => {
    open("/products?category=pens&page=2");
    await settle();
    expect(requests()).toEqual([{ page: 2, limit: 24, categoryId: "c-pens" }]);
    expect(link("Page 2").getAttribute("aria-current")).toBe("page");
  });

  it("has real links that keep the category", async () => {
    open("/products?category=pens&page=2");
    await settle();
    expect(link("Previous").getAttribute("href")).toBe("/products?category=pens");
    expect(link("Next").getAttribute("href")).toBe("/products?category=pens&page=3");
  });

  it("puts the page in the address, and Back returns", async () => {
    open("/products");
    await settle();
    fireEvent.click(link("Page 3"));
    await settle();
    expect(window.location.search).toBe("?page=3");
    expect(requests().at(-1)).toEqual({ page: 3, limit: 24 });
    await back();
    expect(window.location.search).toBe("");
    expect(requests().at(-1)).toEqual({ page: 1, limit: 24 });
  });

  it("keeps typed search text through paging and Back", async () => {
    open("/products");
    await settle();
    fireEvent.change(screen.getByLabelText("Search products"), { target: { value: "ink" } });
    await settle();
    fireEvent.click(link("Next"));
    await settle();
    expect(requests().at(-1)).toEqual({ page: 2, limit: 24, search: "ink" });
    await back();
    await settle();
    expect(requests().at(-1)).toEqual({ page: 1, limit: 24, search: "ink" });
  });

  it("goes back to page 1 when a filter changes", async () => {
    open("/products?page=2");
    await settle();
    fireEvent.click((await screen.findAllByRole("checkbox", { name: /Pens/ }))[0]!);
    await settle();
    expect(window.location.search).toBe("?category=pens");
    expect(requests().at(-1)).toEqual({ page: 1, limit: 24, categoryId: "c-pens" });
  });

  it("goes back to page 1 when the search text changes", async () => {
    open("/products?page=2");
    await settle();
    fireEvent.change(screen.getByLabelText("Search products"), { target: { value: "ink" } });
    await settle();
    expect(window.location.search).toBe("");
    expect(requests().at(-1)).toEqual({ page: 1, limit: 24, search: "ink" });
  });

  it("opens the last page for a number past the end", async () => {
    open("/products?page=9");
    await settle();
    expect(window.location.search).toBe("?page=3");
    expect(requests().at(-1)).toEqual({ page: 3, limit: 24 });
  });
});

describe("page numbers in addresses", () => {
  it("reads anything odd as page 1", () => {
    expect(["2", "0", "-1", "1.5", "abc", "", null, "01"].map(readPageParam)).toEqual([
      2, 1, 1, 1, 1, 1, 1, 1,
    ]);
  });

  it("gives page 1 no number", () => {
    expect(pageQuery("category=a%20b&page=4", 1, "")).toBe("?category=a%20b");
    expect(pageQuery("page=4", 2, " ink ")).toBe("?search=ink&page=2");
  });

  it("gives each page its own canonical address and title", async () => {
    const meta = (params: Record<string, string>) =>
      generateMetadata({ searchParams: Promise.resolve(params) });
    expect((await meta({ page: "1" })).alternates?.canonical).toBe("/products");
    const second = await meta({ page: "2" });
    expect(second.alternates?.canonical).toBe("/products?page=2");
    expect(second.title).toMatch(/ – Page 2$/);
    expect((await meta({ category: "pens", page: "2" })).alternates?.canonical).toBe(
      "/products?category=pens&page=2",
    );
    expect((await meta({ collection: "featured", page: "2" })).alternates?.canonical).toBe(
      "/products?collection=featured&page=2",
    );
  });
});
