/**
 * Frontend spec 054 FE 3 — the `/<slug>` route. An unknown address is refused from the cached slug list, with no
 * campaign or product call; a failing list throws (never a cached 404); an ended campaign is served, not indexed.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
vi.mock("next/navigation", () => ({ notFound: () => notFound() }));

const getCampaignSlugs = vi.fn();
const getCampaign = vi.fn();
const getCampaignProducts = vi.fn();
vi.mock("@/app/actions/campaigns", () => ({
  getCampaignSlugs: () => getCampaignSlugs(),
  getCampaign: (...a: unknown[]) => getCampaign(...a),
  getCampaignProducts: (...a: unknown[]) => getCampaignProducts(...a),
}));

const { default: CampaignPage, generateMetadata } = await import("@/app/[campaignSlug]/page");

const campaign = (over: Record<string, unknown> = {}) => ({
  id: "c1",
  name: "Back to School",
  slug: "back-to-school",
  title: null,
  intro: "Save.",
  heroImage: "https://res.cloudinary.com/x/h.jpg",
  heroColor: null,
  bannerText: null,
  showOnHomepage: false,
  seoTitle: null,
  seoDescription: null,
  startsAt: "2026-04-01T00:00:00.000Z",
  endsAt: "2026-04-15T19:00:00.000Z",
  isActive: true,
  status: "live",
  ...over,
});
const ok = <T,>(data: T) => ({ success: true, message: "", data });
const slugs = (...entries: Array<[string, string]>) =>
  ok({ campaigns: entries.map(([slug, status]) => ({ slug, status, endsAt: null })) });
const params = (campaignSlug: string) => ({ params: Promise.resolve({ campaignSlug }) });

beforeEach(() => {
  for (const fn of [notFound, getCampaignSlugs, getCampaign, getCampaignProducts]) fn.mockClear();
  notFound.mockImplementation(() => {
    throw new Error("NEXT_NOT_FOUND");
  });
});

describe("campaign route", () => {
  it("refuses an address that cannot be a slug without asking the API anything", async () => {
    for (const bad of ["Back-To-School", "x.png", "..", "a".repeat(81)]) {
      await expect(CampaignPage(params(bad))).rejects.toThrow("NEXT_NOT_FOUND");
    }
    expect(getCampaignSlugs).not.toHaveBeenCalled();
    expect(getCampaign).not.toHaveBeenCalled();
  });

  it("refuses an unknown slug from the list: no campaign call, no product call", async () => {
    getCampaignSlugs.mockResolvedValue(slugs(["back-to-school", "live"]));
    await expect(CampaignPage(params("nothing-here"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(getCampaign).not.toHaveBeenCalled();
    expect(getCampaignProducts).not.toHaveBeenCalled();
  });

  it("throws, not 404, when the list cannot be loaded, so a failure is never cached as a missing page", async () => {
    getCampaignSlugs.mockResolvedValue({
      success: false,
      message: "down",
      error: { code: "TIMEOUT" },
    });
    await expect(CampaignPage(params("back-to-school"))).rejects.toThrow("could not be loaded");
    expect(notFound).not.toHaveBeenCalled();
  });

  it("is a 404 when the backend says the campaign is gone between the list and the page", async () => {
    getCampaignSlugs.mockResolvedValue(slugs(["back-to-school", "live"]));
    getCampaign.mockResolvedValue({ success: false, message: "x", error: { code: "NOT_FOUND" } });
    await expect(CampaignPage(params("back-to-school"))).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("serves a live campaign with its first page of products", async () => {
    getCampaignSlugs.mockResolvedValue(slugs(["back-to-school", "live"]));
    getCampaign.mockResolvedValue(ok({ campaign: campaign() }));
    getCampaignProducts.mockResolvedValue(
      ok({ products: [], pagination: { total: 0, page: 1, limit: 24, totalPages: 0 } }),
    );
    await CampaignPage(params("back-to-school"));
    expect(getCampaignProducts).toHaveBeenCalledWith("back-to-school", { limit: 24 });
  });

  it("serves an ended campaign without asking for products", async () => {
    getCampaignSlugs.mockResolvedValue(slugs(["back-to-school", "ended"]));
    getCampaign.mockResolvedValue(ok({ campaign: campaign({ status: "ended" }) }));
    await CampaignPage(params("back-to-school"));
    expect(getCampaignProducts).not.toHaveBeenCalled();
  });

  it("sets title, canonical and social picture; an ended page is not indexed", async () => {
    getCampaignSlugs.mockResolvedValue(slugs(["back-to-school", "live"]));
    getCampaign.mockResolvedValue(ok({ campaign: campaign({ seoTitle: "Back to School | IBD" }) }));
    const live = await generateMetadata(params("back-to-school"));
    expect(live.title).toBe("Back to School | IBD");
    expect(live.alternates?.canonical).toBe("/back-to-school");
    expect(live.robots).toBeUndefined();
    expect(live.openGraph?.images).toEqual([
      { url: "https://res.cloudinary.com/x/h.jpg", alt: "Back to School" },
    ]);

    getCampaign.mockResolvedValue(ok({ campaign: campaign({ status: "ended" }) }));
    const ended = await generateMetadata(params("back-to-school"));
    expect(ended.robots).toEqual({ index: false, follow: true });
  });

  it("gives a harmless title for an unknown slug instead of failing the page", async () => {
    getCampaignSlugs.mockResolvedValue(slugs());
    expect((await generateMetadata(params("nothing-here"))).title).toBe("Offer not found");
  });
});
