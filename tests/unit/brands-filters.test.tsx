/**
 * Spec 049 phase 2: the Brand and Publisher filters and the shareable address. The real shop page is rendered; only
 * the server call is faked. `useSearchParams` follows `history.replaceState`, as Next.js does.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useMemo, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import ProductsPageClient from "@/app/products/ProductsPageClient";
import { BRANDS_SHOWN, BrandFilterList } from "@/components/product/BrandFilterList";
import { generateMetadata } from "@/app/products/page";
import { lowerCaseCategoryQuery, productsQuery, readBrandParam } from "@/lib/productsUrl";
import { brandOptionFilters } from "@/lib/brands";
import type { BrandOption, Category } from "@/types/api";

const getCatalogue = vi.hoisted(() => vi.fn());
vi.mock("@/app/actions/catalogue", () => ({ getCatalogue }));
vi.mock("@/app/actions/products", () => ({
  getCategoryTreeView: vi.fn(async () => ({ success: true, data: { categories: [] } })),
  getProducts: vi.fn(),
}));

// ── The address, as Next.js exposes it ────────────────────────────────
const listeners = new Set<() => void>();
const realReplaceState = window.history.replaceState.bind(window.history);
window.history.replaceState = (...args) => {
  realReplaceState(...args);
  listeners.forEach((notify) => notify());
};
const useAddress = () => {
  const search = useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => window.location.search,
  );
  return useMemo(() => new URLSearchParams(search), [search]);
};
/** A header link, or back and forward: the address changes without the page writing it */
const visit = (url: string) =>
  act(() => {
    window.history.replaceState(null, "", url);
  });

const category = (id: string, name: string) =>
  ({ id, name, slug: name.toLowerCase(), isActive: true, displayOrder: 0 }) as Category;
const categories = [category("c-pens", "Pens"), category("c-books", "Books")];

const option = (slug: string, count: number, type: BrandOption["type"] = "BRAND") => ({
  id: slug,
  name: slug[0]!.toUpperCase() + slug.slice(1),
  slug,
  type,
  count,
});
const shopOptions = [option("dollar", 2), option("piano", 1), option("oxford", 3, "PUBLISHER")];

/** Answers like the API: a ticked brand it does not know is left out of the choices */
const answer = (options: BrandOption[] | null = shopOptions) => ({
  products: {
    success: true,
    data: { products: [], pagination: { total: 0, totalPages: 1, page: 1, limit: 24 } },
  },
  brands: options ? { success: true, data: { brands: options } } : { success: false },
});

const open = (url: string) => {
  realReplaceState(null, "", url);
  return render(<ProductsPageClient initialCategories={categories} />);
};
const requests = () => getCatalogue.mock.calls.map((call) => call[0]);
const lastRequest = () => requests().at(-1);
/** Longer than the page's search and price debounces */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 700)));
const box = (name: RegExp) => screen.findByRole("checkbox", { name });

beforeEach(() => {
  vi.mocked(useSearchParams).mockImplementation(useAddress as never);
  getCatalogue.mockReset();
  getCatalogue.mockResolvedValue(answer());
});

describe("shared links", () => {
  it("send one request, already filtered by category and brand", async () => {
    open("/products?category=pens&brand=dollar,piano");
    await settle();
    expect(requests()).toEqual([
      { page: 1, limit: 24, categoryId: "c-pens", brand: "dollar,piano" },
    ]);
    expect(getCatalogue.mock.calls[0]![1]).toEqual({
      categoryId: "c-pens",
      brand: "dollar,piano",
    });
    expect(await box(/^Dollar \(2\)$/)).toBeChecked();
    expect(await box(/^Piano \(1\)$/)).toBeChecked();
    expect(screen.getByRole("button", { name: "Remove filter: Dollar" })).toBeInTheDocument();
  });

  it("keep a collection and a search together with a brand", async () => {
    open("/products?collection=featured&search=gel&brand=dollar");
    await settle();
    expect(requests()).toHaveLength(1);
    expect(lastRequest()).toMatchObject({ search: "gel", brand: "dollar", isFeatured: true });
  });

  it("accept several categories", async () => {
    open("/products?category=pens&category=books");
    await settle();
    expect(lastRequest()).toMatchObject({ categoryIds: "c-pens,c-books" });
  });
});

describe("the filter panel", () => {
  it("shows Brand then Publisher, with counts, after Category", async () => {
    open("/products");
    await box(/^Dollar \(2\)$/);
    const titles = screen
      .getAllByRole("button")
      .map((b) => b.textContent)
      .filter((text) => ["Category", "Brand", "Publisher", "Price Range"].includes(text ?? ""));
    expect(titles).toEqual(["Category", "Brand", "Publisher", "Price Range"]);
    expect(await box(/^Oxford \(3\)$/)).not.toBeChecked();
  });

  it("writes ticks to the address, and ticking a brand keeps the ticked category", async () => {
    open("/products");
    fireEvent.click(await screen.findByRole("checkbox", { name: "Pens" }));
    expect(window.location.search).toBe("?category=pens");
    fireEvent.click(await box(/^Piano/));
    fireEvent.click(await box(/^Dollar/));
    expect(window.location.search).toBe("?category=pens&brand=dollar,piano");
    expect(screen.getByRole("checkbox", { name: "Pens" })).toBeChecked();
    await settle();
    expect(lastRequest()).toMatchObject({ categoryId: "c-pens", brand: "dollar,piano" });
  });

  it("keeps what was typed in the search box when a filter is ticked", async () => {
    open("/products");
    const search = screen.getByLabelText<HTMLInputElement>("Search products");
    fireEvent.change(search, { target: { value: "gel pen" } });
    fireEvent.click(await box(/^Dollar/));
    await settle();
    expect(search.value).toBe("gel pen");
    expect(lastRequest()).toMatchObject({ search: "gel pen", brand: "dollar" });
  });

  it("takes the search text of a new visit, and drops what was typed before it", async () => {
    open("/products?search=gel");
    await settle();
    visit("/products?category=books");
    await settle();
    expect(screen.getByLabelText<HTMLInputElement>("Search products").value).toBe("");
    expect(lastRequest()).toEqual({ page: 1, limit: 24, categoryId: "c-books" });
  });

  it("removes a brand with its chip", async () => {
    open("/products?brand=dollar");
    fireEvent.click(await screen.findByRole("button", { name: "Remove filter: Dollar" }));
    expect(window.location.search).toBe("");
  });

  it("Reset all clears categories, brands and search from the address, and keeps the collection", async () => {
    open("/products?category=pens&brand=dollar&search=gel&collection=featured");
    await box(/^Dollar/);
    fireEvent.click(screen.getByRole("button", { name: "Reset all" }));
    expect(window.location.search).toBe("?collection=featured");
    await settle();
    expect(lastRequest()).toEqual({ page: 1, limit: 24, isFeatured: true });
  });

  it("removes an unknown or hidden brand from the link and says so", async () => {
    getCatalogue.mockImplementation(async () => answer([option("dollar", 2)]));
    open("/products?category=pens&brand=dollar,nobody");
    expect(await screen.findByText(/couldn't find the brand or publisher/)).toHaveTextContent(
      "nobody",
    );
    await settle();
    expect(window.location.search).toBe("?category=pens&brand=dollar");
    expect(lastRequest()).toMatchObject({ brand: "dollar" });
  });

  it("drops text that cannot be a brand", async () => {
    open("/products?brand=%21%21");
    expect(await screen.findByText(/couldn't find the brand or publisher/)).toBeInTheDocument();
    expect(window.location.search).toBe("");
  });

  it("keeps a ticked brand with no results listed, so it can be unticked", async () => {
    getCatalogue.mockResolvedValue(answer([option("dollar", 0)]));
    open("/products?brand=dollar");
    expect(await box(/^Dollar \(0\)$/)).toBeChecked();
    await settle();
    expect(window.location.search).toBe("?brand=dollar");
  });

  it("is hidden when the choices cannot be loaded, and the page still works", async () => {
    getCatalogue.mockResolvedValue(answer(null));
    open("/products?brand=dollar");
    await settle();
    expect(screen.queryByRole("button", { name: "Brand" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Publisher" })).toBeNull();
    expect(screen.getByText("No products found")).toBeInTheDocument();
    expect(window.location.search).toBe("?brand=dollar");
  });

  it("has the same sections in the phone drawer", async () => {
    open("/products");
    await box(/^Dollar/);
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    await waitFor(() =>
      expect(screen.getAllByRole("checkbox", { name: /^Dollar/ })).toHaveLength(2),
    );
  });
});

describe("long brand lists", () => {
  const many = Array.from({ length: BRANDS_SHOWN + 4 }, (_, i) => option(`brand${i}`, 1));

  it("are collapsed behind Show all, keeping ticked ones in view", () => {
    render(<BrandFilterList options={many} selected={["brand11"]} onToggle={vi.fn()} />);
    expect(screen.getAllByRole("checkbox")).toHaveLength(BRANDS_SHOWN + 1);
    fireEvent.click(screen.getByRole("button", { name: `Show all (${many.length})` }));
    expect(screen.getAllByRole("checkbox")).toHaveLength(many.length);
    expect(screen.getByRole("button", { name: "Show fewer" })).toBeInTheDocument();
  });

  it("have no button when they are short", () => {
    const { container } = render(
      <BrandFilterList options={many.slice(0, 3)} selected={[]} onToggle={vi.fn()} />,
    );
    expect(within(container).queryByRole("button")).toBeNull();
  });
});

describe("address rules", () => {
  it("reads the brand parameter the way the API does", () => {
    expect(readBrandParam(" Piano ,dollar,piano,,m-and-g,@@")).toEqual({
      slugs: ["dollar", "m-and-g", "piano"],
      unreadable: ["@@"],
    });
    expect(readBrandParam(null)).toEqual({ slugs: [], unreadable: [] });
  });

  it("writes spaces as %20, keeps commas readable and keeps other parameters", () => {
    expect(
      productsQuery("?utm_source=x&category=old&brand=a", {
        categories: ["PVC Tapes", "Pens"],
        brands: ["a", "b"],
      }),
    ).toBe("?category=pvc%20tapes&category=pens&brand=a,b&utm_source=x");
    expect(productsQuery("?brand=a&search=x", { categories: [], brands: [] }, ["search"])).toBe("");
  });

  it("lower-cases every category in the redirect without losing anything", () => {
    const query = new URLSearchParams("category=PVC%20Tapes&brand=dollar,piano&search=Red");
    expect(lowerCaseCategoryQuery(query)).toBe(
      "?category=pvc%20tapes&brand=dollar,piano&search=Red",
    );
    expect(lowerCaseCategoryQuery(new URLSearchParams("category=pens&brand=a"))).toBeNull();
    expect(lowerCaseCategoryQuery(new URLSearchParams("brand=A"))).toBeNull();
  });

  it("counts brands by every filter except paging and sorting", () => {
    expect(
      brandOptionFilters({ page: 2, limit: 24, sortBy: "newest", isNewArrival: true, brand: "a" }),
    ).toEqual({ isNewArrival: true, brand: "a" });
  });

  const canonical = async (params: Record<string, string | string[]>) =>
    (await generateMetadata({ searchParams: Promise.resolve(params) })).alternates?.canonical;

  it("keeps filtered lists out of search, with no address of their own (spec 065 D7)", async () => {
    for (const params of [
      { brand: "dollar" },
      { category: "pens", brand: "dollar" },
      { collection: "featured", brand: "dollar" },
      { category: ["pens", "books"] },
      { search: "ink" },
      { category: "no such thing" },
    ]) {
      const meta = await generateMetadata({ searchParams: Promise.resolve(params) });
      expect(meta.robots).toEqual({ index: false, follow: true });
      expect(meta.alternates).toBeUndefined();
    }
    expect(await canonical({ collection: "featured" })).toBe("/products?collection=featured");
  });
});
