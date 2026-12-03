/**
 * The kit section of a campaign page (frontend spec 054 FE 5c): the kit cards show above the sale products, the whole
 * section goes away once the campaign has ended (browser clock, because the page can be cached), a kit whose own end
 * has passed is dropped, and nothing shows when no kit is left.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import CampaignKits from "@/components/campaign/CampaignKits";
import type { PublicKit } from "@/types/kits";
import type { PublicCampaign } from "@/types/deals";

vi.mock("next/image", () => ({
  default: (props: { alt: string }) => <span role="img" aria-label={props.alt} />,
}));

const campaign = (over: Partial<PublicCampaign> = {}): PublicCampaign => ({
  id: "c1",
  name: "Back to school",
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
  endsAt: "2026-04-30T00:00:00.000Z",
  isActive: true,
  status: "live",
  ...over,
});

const kit = (over: Partial<PublicKit> = {}): PublicKit => ({
  id: "k1",
  name: "Study Starter Kit",
  slug: "study-starter",
  description: null,
  images: [],
  price: 1500,
  endsAt: null,
  campaignSlug: "back-to-school",
  available: true,
  availableQuantity: 5,
  saving: 300,
  singleUnitTotal: 1800,
  parts: [
    {
      id: "p1",
      productId: "x",
      productName: "Notebook",
      productSlug: "notebook",
      image: null,
      quantity: 2,
      shopperChoosesOption: false,
      variantId: null,
      variantName: null,
      options: [],
    },
  ],
  ...over,
});

afterEach(() => vi.useRealTimers());

describe("CampaignKits", () => {
  it("shows each kit as a card that links to its page", () => {
    vi.useFakeTimers({ now: new Date("2026-04-10T08:00:00Z") });
    render(
      <CampaignKits
        campaign={campaign()}
        kits={[kit(), kit({ id: "k2", name: "Art Kit", slug: "art" })]}
      />,
    );
    expect(screen.getByRole("heading", { name: "Ready-made kits" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Study Starter Kit" })).toHaveAttribute(
      "href",
      "/kits/study-starter",
    );
    expect(screen.getByRole("link", { name: "Art Kit" })).toHaveAttribute("href", "/kits/art");
    expect(screen.getByRole("link", { name: "All kits" })).toHaveAttribute("href", "/kits");
  });

  it("uses the singular for one kit", () => {
    vi.useFakeTimers({ now: new Date("2026-04-10T08:00:00Z") });
    render(<CampaignKits campaign={campaign()} kits={[kit()]} />);
    expect(screen.getByRole("heading", { name: "Ready-made kit" })).toBeInTheDocument();
  });

  it("disappears once the browser clock is past the campaign's end", () => {
    vi.useFakeTimers({ now: new Date("2026-05-02T08:00:00Z") });
    const { container } = render(<CampaignKits campaign={campaign()} kits={[kit()]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("disappears for a campaign the API already calls ended", () => {
    vi.useFakeTimers({ now: new Date("2026-04-10T08:00:00Z") });
    const { container } = render(
      <CampaignKits campaign={campaign({ status: "ended" })} kits={[kit()]} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("drops a kit whose own end has passed, and shows nothing when none is left", () => {
    vi.useFakeTimers({ now: new Date("2026-04-10T08:00:00Z") });
    const ended = kit({ endsAt: "2026-04-09T00:00:00.000Z" });
    const { container } = render(<CampaignKits campaign={campaign()} kits={[ended]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
