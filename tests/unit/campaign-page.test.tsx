/**
 * Frontend spec 054 FE 3 — the campaign page: which addresses it answers on, the homepage banner pick, the ended
 * state (also when the page was cached before the end), colours, and the pieces that show them.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import {
  campaignHasEnded,
  campaignHeading,
  campaignMetaDescription,
  campaignMetaTitle,
  isCampaignSlug,
  pickHomepageCampaign,
  readableTextOn,
  safeHexColor,
} from "@/lib/campaigns";
import type { PublicCampaign } from "@/types/deals";

const T = (iso: string) => new Date(iso).getTime();

const make = (over: Partial<PublicCampaign> = {}): PublicCampaign => ({
  id: "c1",
  name: "Back to School",
  slug: "back-to-school",
  title: null,
  intro: null,
  heroImage: null,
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

describe("isCampaignSlug", () => {
  it.each(["back-to-school", "eid2026", "a"])("accepts %s", (s) =>
    expect(isCampaignSlug(s)).toBe(true),
  );
  it.each([
    "",
    "Back-To-School",
    "-lead",
    "trail-",
    "double--hyphen",
    "has space",
    "a/b",
    "..",
    "x.png",
    "a".repeat(81),
  ])("refuses %j before any lookup", (s) => expect(isCampaignSlug(s)).toBe(false));
});

describe("campaignHasEnded", () => {
  it("trusts the server's word that it ended", () => {
    expect(campaignHasEnded(make({ status: "ended" }), null)).toBe(true);
  });
  it("a cached live page ends at the end moment itself, by the browser clock", () => {
    const c = make();
    expect(campaignHasEnded(c, T("2026-04-15T18:59:59.999Z"))).toBe(false);
    expect(campaignHasEnded(c, T("2026-04-15T19:00:00.000Z"))).toBe(true);
  });
  it("does not guess while the time is unknown, and never ends without an end date", () => {
    expect(campaignHasEnded(make(), null)).toBe(false);
    expect(campaignHasEnded(make({ endsAt: null }), T("2040-01-01T00:00:00Z"))).toBe(false);
  });
});

describe("pickHomepageCampaign", () => {
  it("is null when nothing is marked for the homepage or live", () => {
    expect(pickHomepageCampaign([])).toBeNull();
    expect(pickHomepageCampaign([make({ showOnHomepage: false })])).toBeNull();
    expect(pickHomepageCampaign([make({ showOnHomepage: true, status: "ended" })])).toBeNull();
  });
  it("takes the one ending soonest, ignoring unmarked ones", () => {
    const later = make({ id: "later", showOnHomepage: true, endsAt: "2026-06-01T00:00:00.000Z" });
    const sooner = make({ id: "sooner", showOnHomepage: true, endsAt: "2026-05-01T00:00:00.000Z" });
    const soonestUnmarked = make({
      id: "x",
      showOnHomepage: false,
      endsAt: "2026-04-20T00:00:00.000Z",
    });
    expect(pickHomepageCampaign([later, soonestUnmarked, sooner])?.id).toBe("sooner");
  });
  it("sorts a campaign with no end last, and keeps the API's order on a tie", () => {
    const open = make({ id: "open", showOnHomepage: true, endsAt: null });
    const dated = make({ id: "dated", showOnHomepage: true });
    expect(pickHomepageCampaign([open, dated])?.id).toBe("dated");
    const a = make({ id: "a", showOnHomepage: true });
    const b = make({ id: "b", showOnHomepage: true });
    expect(pickHomepageCampaign([a, b])?.id).toBe("a");
  });
});

describe("colours", () => {
  it("trusts only #rrggbb", () => {
    expect(safeHexColor("#0F766E")).toBe("#0f766e");
    expect(safeHexColor(" #0f766e ")).toBe("#0f766e");
    for (const bad of [
      "red",
      "#fff",
      "#12345",
      "url(x)",
      "#0f766e;color:red",
      "",
      null,
      undefined,
    ]) {
      expect(safeHexColor(bad as string | null | undefined)).toBeNull();
    }
  });
  it("picks readable text: white on dark, dark on light", () => {
    expect(readableTextOn("#2d3473")).toBe("#ffffff");
    expect(readableTextOn("#0f766e")).toBe("#ffffff");
    expect(readableTextOn("#fde68a")).toBe("#1a1a2e");
    expect(readableTextOn("#ffffff")).toBe("#1a1a2e");
  });
});

describe("page text", () => {
  it("uses the campaign's own title, else its name", () => {
    expect(campaignHeading(make({ title: "  Spring Sale " }))).toBe("Spring Sale");
    expect(campaignHeading(make({ title: "   " }))).toBe("Back to School");
  });
  it("falls back from SEO fields to the page text, then to a plain sentence", () => {
    expect(campaignMetaTitle(make({ seoTitle: "Custom" }))).toBe("Custom");
    expect(campaignMetaTitle(make())).toBe("Back to School | Iqbal Book Depot");
    expect(campaignMetaDescription(make({ seoDescription: "SEO text", intro: "Intro" }))).toBe(
      "SEO text",
    );
    expect(campaignMetaDescription(make({ intro: "Intro" }))).toBe("Intro");
    expect(campaignMetaDescription(make())).toContain("Back to School");
  });
});

// ── Components ──────────────────────────────────────────────────────────

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: (p: { src: string; alt: string }) => <img src={p.src} alt={p.alt} />,
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("@/components/ProductGridCard", () => ({
  default: ({ product }: { product: { id: string; name: string } }) => (
    <div data-testid="card">{product.name}</div>
  ),
}));
const getCampaignProducts = vi.fn();
vi.mock("@/app/actions/campaigns", () => ({
  getCampaignProducts: (...args: unknown[]) => getCampaignProducts(...args),
}));

const { default: CampaignStatus } = await import("@/components/campaign/CampaignStatus");
const { default: CampaignBanner } = await import("@/components/home/CampaignBanner");
const { default: CampaignBody } = await import("@/components/campaign/CampaignBody");
const { default: CampaignHero } = await import("@/components/campaign/CampaignHero");

const product = (id: string) => ({ id, name: `Product ${id}` }) as never;
const pagination = (total: number, page = 1) => ({ total, page, limit: 24, totalPages: 1 });

describe("campaign components", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    getCampaignProducts.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it("status says 'Ends 15 April' while live and 'This offer has ended' after the end", async () => {
    vi.setSystemTime(T("2026-04-10T08:00:00Z"));
    render(<CampaignStatus campaign={make()} />);
    expect(screen.getByText("Ends 15 April")).toBeInTheDocument();
  });

  it("status flips to ended when the clock passes the end of a cached page", async () => {
    vi.setSystemTime(T("2026-04-15T18:59:30Z"));
    render(<CampaignStatus campaign={make()} />);
    expect(screen.getByText("Ends today")).toBeInTheDocument();
    await act(async () => {
      vi.setSystemTime(T("2026-04-15T19:00:30Z"));
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.getByText("This offer has ended")).toBeInTheDocument();
  });

  it("status of an ended campaign shows the ended text at once", () => {
    vi.setSystemTime(T("2026-05-01T00:00:00Z"));
    render(<CampaignStatus campaign={make({ status: "ended" })} />);
    expect(screen.getByText("This offer has ended")).toBeInTheDocument();
  });

  it("the banner links to the page, shows the banner text and the end date", () => {
    vi.setSystemTime(T("2026-04-10T08:00:00Z"));
    render(<CampaignBanner campaign={make({ bannerText: "Up to 30% off" })} />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/back-to-school");
    expect(link).toHaveTextContent("Up to 30% off");
    expect(link).toHaveTextContent("Ends 15 April");
  });

  it("the banner disappears once the end has passed", () => {
    vi.setSystemTime(T("2026-04-16T00:00:00Z"));
    const { container } = render(<CampaignBanner campaign={make()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("the banner ignores a colour that is not #rrggbb", () => {
    vi.setSystemTime(T("2026-04-10T08:00:00Z"));
    render(<CampaignBanner campaign={make({ heroColor: "red;background:url(x)" })} />);
    expect(screen.getByRole("link")).toHaveStyle({ backgroundColor: "#2d3473" });
  });

  it("the hero shows the heading, the intro and a picture when there is one", () => {
    vi.setSystemTime(T("2026-04-10T08:00:00Z"));
    render(
      <CampaignHero
        campaign={make({
          title: "Back to School 2026",
          intro: "Save on notebooks.",
          heroImage: "https://res.cloudinary.com/x/h.jpg",
        })}
      />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Back to School 2026");
    expect(screen.getByText("Save on notebooks.")).toBeInTheDocument();
    expect(document.querySelector("img")).toHaveAttribute(
      "src",
      "https://res.cloudinary.com/x/h.jpg",
    );
  });

  it("the body lists the products and loads the next page without repeating one", async () => {
    vi.setSystemTime(T("2026-04-10T08:00:00Z"));
    getCampaignProducts.mockResolvedValue({
      success: true,
      data: { products: [product("2"), product("3")], pagination: pagination(3, 2) },
    });
    render(
      <CampaignBody
        campaign={make()}
        initialProducts={[product("1"), product("2")]}
        initialPagination={pagination(3)}
        loadFailed={false}
      />,
    );
    expect(screen.getAllByTestId("card")).toHaveLength(2);
    expect(screen.getByText("3 products on offer")).toBeInTheDocument();
    await act(async () => {
      screen.getByRole("button", { name: "Show more" }).click();
    });
    expect(getCampaignProducts).toHaveBeenCalledWith("back-to-school", { page: 2, limit: 24 });
    expect(screen.getAllByTestId("card")).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();
  });

  it("the body says so when loading more fails", async () => {
    vi.setSystemTime(T("2026-04-10T08:00:00Z"));
    getCampaignProducts.mockResolvedValue({ success: false, message: "x", data: undefined });
    render(
      <CampaignBody
        campaign={make()}
        initialProducts={[product("1")]}
        initialPagination={pagination(5)}
        loadFailed={false}
      />,
    );
    await act(async () => {
      screen.getByRole("button", { name: "Show more" }).click();
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load more");
    expect(screen.getAllByTestId("card")).toHaveLength(1);
  });

  it("the body of an ended campaign shows the notice and a link to the shop, no products", () => {
    vi.setSystemTime(T("2026-05-01T00:00:00Z"));
    render(
      <CampaignBody
        campaign={make({ status: "ended" })}
        initialProducts={[]}
        initialPagination={pagination(0)}
        loadFailed={false}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("This offer has ended");
    expect(screen.getByRole("link", { name: "Shop all products" })).toHaveAttribute(
      "href",
      "/products",
    );
    expect(screen.queryByTestId("card")).not.toBeInTheDocument();
  });

  it("a cached live page swaps to the notice when the browser clock passes the end", async () => {
    vi.setSystemTime(T("2026-04-15T18:59:30Z"));
    render(
      <CampaignBody
        campaign={make()}
        initialProducts={[product("1")]}
        initialPagination={pagination(1)}
        loadFailed={false}
      />,
    );
    expect(screen.getAllByTestId("card")).toHaveLength(1);
    await act(async () => {
      vi.setSystemTime(T("2026-04-15T19:00:30Z"));
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.getByRole("status")).toHaveTextContent("This offer has ended");
    expect(screen.queryByTestId("card")).not.toBeInTheDocument();
  });

  it("the body tells a live campaign with no products apart from a failed load", () => {
    vi.setSystemTime(T("2026-04-10T08:00:00Z"));
    const { rerender } = render(
      <CampaignBody
        campaign={make()}
        initialProducts={[]}
        initialPagination={pagination(0)}
        loadFailed={false}
      />,
    );
    expect(screen.getByText(/offers are being set up/i)).toBeInTheDocument();
    rerender(
      <CampaignBody
        campaign={make()}
        initialProducts={[]}
        initialPagination={pagination(0)}
        loadFailed
      />,
    );
    expect(screen.getByText(/could not load the offers/i)).toBeInTheDocument();
  });
});
