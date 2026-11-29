/**
 * Spec 049 phase 1: brand rules, signed and cached requests, the product form's brand field and the admin screen.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { brandChoices, brandNameProblem, brandPatch } from "@/lib/brands";
import { tagsForWrite } from "@/lib/cache";
import { SERVICE_GET_PREFIXES } from "@/lib/internal-signing";
import { canOpenAdminPath } from "@/lib/adminAccess";
import { BrandSelect } from "@/components/admin/BrandSelect";
import AdminBrandsPage from "@/app/admin/brands/page";
import type { Brand } from "@/types/api";

const actions = vi.hoisted(() => ({
  getAdminBrands: vi.fn(),
  createBrand: vi.fn(),
  updateBrand: vi.fn(),
  removeBrand: vi.fn(),
  reorderBrands: vi.fn(),
}));
vi.mock("@/app/actions/brands", () => actions);
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const brand = (id: string, extra: Partial<Brand> = {}): Brand => ({
  id,
  name: id,
  slug: id.toLowerCase(),
  type: "BRAND",
  displayOrder: 0,
  isActive: true,
  productCount: 1,
  ...extra,
});
const dollar = brand("Dollar", { productCount: 2 });
const oxford = brand("Oxford", { type: "PUBLISHER" });
const old = brand("Old", { isActive: false });
const listOf = (...brands: Brand[]) => ({ success: true, data: { brands } });

beforeEach(() => {
  Object.values(actions).forEach((mock) => mock.mockReset());
  actions.getAdminBrands.mockResolvedValue(listOf(dollar, oxford, old));
});

describe("brand rules", () => {
  it("checks a name the way the API does", () => {
    expect(brandNameProblem("  M&G ")).toBeNull();
    expect(brandNameProblem("   ")).toBe("Enter a name");
    expect(brandNameProblem("&&")).toMatch(/letter or number/);
    expect(brandNameProblem("x".repeat(61))).toMatch(/at most 60/);
  });

  it("offers visible brands by type, and a hidden one only when it is the product's own", () => {
    const all = [dollar, oxford, old];
    expect(brandChoices(all, null)).toEqual({
      BRAND: [{ id: "Dollar", label: "Dollar" }],
      PUBLISHER: [{ id: "Oxford", label: "Oxford" }],
    });
    expect(brandChoices(all, { ...old }).BRAND.map((c) => c.label)).toEqual([
      "Dollar",
      "Old (hidden)",
    ]);
  });

  it("sends a brand only when the choice changed, and null to remove it", () => {
    expect(brandPatch("a", "a")).toEqual({});
    expect(brandPatch("", "")).toEqual({});
    expect(brandPatch("", "a")).toEqual({ brandId: "a" });
    expect(brandPatch("a", "")).toEqual({ brandId: null });
  });
});

describe("requests and access", () => {
  it("signs the public options read and keeps the admin routes out of it", () => {
    expect(SERVICE_GET_PREFIXES).toContain("/brands");
    expect(SERVICE_GET_PREFIXES.some((p) => "/admin/brands".startsWith(p))).toBe(false);
  });

  it.each([
    ["/admin/brands", "POST"],
    ["/admin/brands/b1", "PUT"],
    ["/admin/brands/reorder", "PUT"],
    ["/admin/brands/b1", "DELETE"],
  ])("clears the catalogue at once after %s %s", (path, method) => {
    expect(tagsForWrite(path, method)).toEqual({ immediate: ["catalog"], background: [] });
  });

  it("keeps moderators out of brand management", () => {
    expect(canOpenAdminPath("ADMIN", "/admin/brands")).toBe(true);
    expect(canOpenAdminPath("MODERATOR", "/admin/brands")).toBe(false);
  });
});

describe("product form brand field", () => {
  const options = () =>
    within(screen.getByLabelText("Brand / Publisher"))
      .getAllByRole("option")
      .map((o) => o.textContent);

  it("lists No brand first, then brands and publishers in separate groups", async () => {
    render(<BrandSelect value="" onChange={vi.fn()} />);
    await waitFor(() => expect(screen.getByLabelText("Brand / Publisher")).toBeEnabled());
    expect(options()).toEqual(["No brand", "Dollar", "Oxford"]);
    expect(screen.getAllByRole("group").map((g) => g.getAttribute("label"))).toEqual([
      "Brands",
      "Publishers",
    ]);
  });

  it("keeps a product's hidden brand selected", async () => {
    render(<BrandSelect value="Old" onChange={vi.fn()} current={old} />);
    await waitFor(() => expect(screen.getByLabelText("Brand / Publisher")).toBeEnabled());
    expect(screen.getByLabelText<HTMLSelectElement>("Brand / Publisher").value).toBe("Old");
    expect(options()).toContain("Old (hidden)");
  });

  it("is off when the brands cannot be loaded, changes nothing, and can retry", async () => {
    actions.getAdminBrands.mockResolvedValueOnce({ success: false, message: "down" });
    const onChange = vi.fn();
    render(<BrandSelect value="Dollar" onChange={onChange} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("keeps the product");
    expect(screen.getByLabelText("Brand / Publisher")).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(screen.getByLabelText("Brand / Publisher")).toBeEnabled());
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("admin brands screen", () => {
  it("shows each brand's type, product count and visibility", async () => {
    render(<AdminBrandsPage />);
    const rows = await screen.findAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining("DollarBrand·2 productsVisible"),
      expect.stringContaining("OxfordPublisher·1 productVisible"),
      expect.stringContaining("OldBrand·1 productHidden"),
    ]);
    expect(screen.getByRole("button", { name: "Restore Old" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Remove Old" })).toBeNull();
  });

  it("has an empty state", async () => {
    actions.getAdminBrands.mockResolvedValue(listOf());
    render(<AdminBrandsPage />);
    expect(await screen.findByText(/No brands or publishers yet/)).toBeInTheDocument();
  });

  it("has an error state with a retry", async () => {
    actions.getAdminBrands.mockResolvedValueOnce({ success: false, message: "Server is down" });
    render(<AdminBrandsPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Server is down");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Dollar")).toBeInTheDocument();
  });

  it("shows the API's message when the name is taken, and keeps what was typed", async () => {
    actions.createBrand.mockResolvedValue({
      success: false,
      message: "A brand with this name exists",
    });
    render(<AdminBrandsPage />);
    await screen.findByText("Dollar");
    const input = screen.getByLabelText<HTMLInputElement>("Name of the new brand or publisher");
    fireEvent.change(input, { target: { value: "dollar" } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("A brand with this name exists");
    expect(input.value).toBe("dollar");
    expect(actions.createBrand).toHaveBeenCalledWith({ name: "dollar", type: "BRAND" });
  });

  it("asks before removing, and says the products are kept", async () => {
    actions.removeBrand.mockResolvedValue({ success: true });
    render(<AdminBrandsPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Remove Dollar" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("keep their link");
    expect(actions.removeBrand).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(actions.removeBrand).toHaveBeenCalledWith("Dollar"));
  });
});
