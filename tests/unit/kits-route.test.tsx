/**
 * Frontend spec 054 FE 5b — the `/kits` and `/kits/<slug>` routes and the one kit read behind the navbar link.
 * An unknown address is refused from the cached kit list with no other call; a failing list throws (never a cached
 * 404); a kit that is not in the list (off, not started, ended) is a 404.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
vi.mock("next/navigation", () => ({
  notFound: () => notFound(),
  usePathname: () => "/kits",
  useRouter: () => ({ push: vi.fn() }),
}));

const getKits = vi.fn();
vi.mock("@/app/actions/kits", () => ({ getKits: () => getKits() }));
vi.mock("next-auth/react", () => ({
  useSession: () => ({ data: null, status: "unauthenticated" }),
}));
vi.mock("@/app/actions/cart", () => ({ addKitToCart: vi.fn() }));

const { default: KitPage, generateMetadata } = await import("@/app/kits/[slug]/page");
const { default: KitsPage } = await import("@/app/kits/page");

const kit = (over: Record<string, unknown> = {}) => ({
  id: "k1",
  name: "Study Starter Kit",
  slug: "study-starter",
  description: "Everything for term one.",
  images: ["https://res.cloudinary.com/x/k.jpg"],
  price: 1500,
  endsAt: null,
  available: true,
  availableQuantity: 5,
  saving: 200,
  singleUnitTotal: 1700,
  parts: [],
  ...over,
});
const ok = <T,>(data: T) => ({ success: true, message: "", data });
const params = (slug: string) => ({ params: Promise.resolve({ slug }) });

beforeEach(() => {
  getKits.mockReset();
  notFound.mockClear();
});

describe("kit page route", () => {
  it("refuses an address that cannot be a slug without asking the API anything", async () => {
    for (const bad of ["Study-Starter", "x.png", "..", "a".repeat(81)]) {
      await expect(KitPage(params(bad))).rejects.toThrow("NEXT_NOT_FOUND");
    }
    expect(getKits).not.toHaveBeenCalled();
  });

  it("is a 404 for a slug that is not in the live list", async () => {
    getKits.mockResolvedValue(ok({ kits: [kit()] }));
    await expect(KitPage(params("nothing-here"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(getKits).toHaveBeenCalledTimes(1);
  });

  it("throws, not 404, when the list cannot be loaded, so a failure is never cached as a missing kit", async () => {
    getKits.mockResolvedValue({ success: false, message: "down", error: { code: "TIMEOUT" } });
    await expect(KitPage(params("study-starter"))).rejects.toThrow(/could not be loaded/);
    expect(notFound).not.toHaveBeenCalled();
  });

  it("serves the kit found by its address, with its own title, address and picture", async () => {
    getKits.mockResolvedValue(ok({ kits: [kit()] }));
    const meta = await generateMetadata(params("study-starter"));
    expect(meta.title).toBe("Study Starter Kit");
    expect(meta.alternates?.canonical).toBe("/kits/study-starter");
    expect(JSON.stringify(meta.openGraph)).toContain("res.cloudinary.com/x/k.jpg");
    const page = await KitPage(params("study-starter"));
    expect(page).toBeTruthy();
  });

  it("says Not found in the title for an unknown kit instead of throwing from metadata", async () => {
    getKits.mockResolvedValue(ok({ kits: [] }));
    expect(await generateMetadata(params("nothing-here"))).toEqual({ title: "Kit not found" });
  });
});

describe("kit list route", () => {
  it("throws when the list cannot be loaded (the last good page keeps being served)", async () => {
    getKits.mockResolvedValue({ success: false, message: "down", error: { code: "TIMEOUT" } });
    await expect(KitsPage()).rejects.toThrow(/could not be loaded/);
  });

  it("builds empty, instead of failing the deploy, when the backend is unreachable during the build", async () => {
    getKits.mockResolvedValue({ success: false, message: "down", error: { code: "TIMEOUT" } });
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    try {
      render(await KitsPage());
      expect(screen.getByText(/no kits on offer/i)).toBeInTheDocument();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("lists the kits, with the saving and the set price", async () => {
    getKits.mockResolvedValue(ok({ kits: [kit()] }));
    render(await KitsPage());
    expect(screen.getByRole("heading", { name: "Ready-made kits" })).toBeInTheDocument();
    expect(screen.getByText("Study Starter Kit")).toBeInTheDocument();
    expect(screen.getByText(/Save Rs\. 200/)).toBeInTheDocument();
  });

  it("says so, with a way to the shop, when no kit is on offer", async () => {
    getKits.mockResolvedValue(ok({ kits: [] }));
    render(await KitsPage());
    expect(screen.getByText(/no kits on offer/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /shop all products/i })).toHaveAttribute(
      "href",
      "/products",
    );
  });
});
