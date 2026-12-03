/**
 * Frontend spec 054 FE 2 — how a timed sale shows: the struck-through price is the regular price, a sale wins over an
 * old markdown, an ended sale is hidden even from cached data, "Ends …" names the last valid day in Pakistan time.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import {
  cardPriceView,
  detailPriceView,
  percentOff,
  saleEndsLabel,
  saleHasEnded,
} from "@/lib/saleDisplay";
import { currentOfferPrice } from "@/components/structured-data/ProductSchema";
import { createMockProduct } from "@/tests/utils";

const T = (iso: string) => new Date(iso).getTime();
// 12:00 am on 16 April in Pakistan is 19:00 UTC on 15 April
const ENDS_MIDNIGHT_16 = "2026-04-15T19:00:00.000Z";

describe("saleHasEnded", () => {
  it("is past the end moment itself, not before it", () => {
    expect(saleHasEnded(ENDS_MIDNIGHT_16, T("2026-04-15T18:59:59.999Z"))).toBe(false);
    expect(saleHasEnded(ENDS_MIDNIGHT_16, T(ENDS_MIDNIGHT_16))).toBe(true);
  });
  it("trusts the page while the time is unknown (server, hydration) and when there is no end", () => {
    expect(saleHasEnded(ENDS_MIDNIGHT_16, null)).toBe(false);
    expect(saleHasEnded(null, T("2030-01-01T00:00:00Z"))).toBe(false);
  });
});

describe("saleEndsLabel", () => {
  it("names the last day the sale is valid: ending 12:00 am on 16 April reads 15 April", () => {
    expect(saleEndsLabel(ENDS_MIDNIGHT_16, T("2026-04-10T08:00:00Z"))).toBe("Ends 15 April");
    expect(saleEndsLabel(ENDS_MIDNIGHT_16, null)).toBe("Ends 15 April");
  });
  it("reads 'Ends today' on that last day, Pakistan time", () => {
    // 9:00 am on 15 April in Pakistan
    expect(saleEndsLabel(ENDS_MIDNIGHT_16, T("2026-04-15T04:00:00Z"))).toBe("Ends today");
    // one minute before it ends
    expect(saleEndsLabel(ENDS_MIDNIGHT_16, T("2026-04-15T18:59:00Z"))).toBe("Ends today");
    // 11:00 pm on 14 April in Pakistan is still the day before
    expect(saleEndsLabel(ENDS_MIDNIGHT_16, T("2026-04-14T18:00:00Z"))).toBe("Ends 15 April");
  });
  it("a sale ending at 11:59 pm on the 15th also reads 15 April", () => {
    expect(saleEndsLabel("2026-04-15T18:59:00.000Z", T("2026-04-01T00:00:00Z"))).toBe(
      "Ends 15 April",
    );
  });
  it("says nothing without an end", () => {
    expect(saleEndsLabel(null, null)).toBeNull();
  });
});

describe("percentOff", () => {
  it("rounds and never goes negative", () => {
    expect(percentOff(1000, 800)).toBe(20);
    expect(percentOff(199, 169)).toBe(15);
    expect(percentOff(500, 500)).toBe(0);
    expect(percentOff(500, 600)).toBe(0);
    expect(percentOff(0, 0)).toBe(0);
  });
});

describe("cardPriceView", () => {
  const onSale = {
    price: 1000,
    regularPrice: 1000,
    salePrice: 800,
    saleEndsAt: ENDS_MIDNIGHT_16,
    originalPrice: null,
  };
  const now = T("2026-04-10T08:00:00Z");

  it("shows the sale price with the regular price struck through, % OFF and the end day", () => {
    expect(cardPriceView(onSale, now)).toEqual({
      amount: 800,
      was: 1000,
      percentOff: 20,
      endsLabel: "Ends 15 April",
      onSale: true,
      from: false,
    });
  });

  it("the sale wins over an old markdown: the was-price is the regular price", () => {
    const view = cardPriceView({ ...onSale, originalPrice: 1500 }, now);
    expect(view.was).toBe(1000);
    expect(view.percentOff).toBe(20);
  });

  it("hides a sale that has ended, even though the cached page still carries it", () => {
    const view = cardPriceView(onSale, T("2026-04-16T00:00:00+05:00"));
    expect(view).toMatchObject({ amount: 1000, was: null, endsLabel: null, onSale: false });
  });

  it("the old markdown comes back once the sale is gone", () => {
    const view = cardPriceView({ ...onSale, originalPrice: 1500 }, T("2026-05-01T00:00:00Z"));
    expect(view).toMatchObject({ amount: 1000, was: 1500, onSale: false });
  });

  it("with the time unknown it shows the page as it was built", () => {
    expect(cardPriceView(onSale, null)).toMatchObject({ amount: 800, onSale: true });
  });

  it("with options: 'From' the lowest sale price, struck the regular 'from' price", () => {
    const view = cardPriceView(
      {
        price: 800,
        originalPrice: null,
        variantOptions: { fromPrice: 600, priceVaries: true, fromSalePrice: 480 },
        saleEndsAt: ENDS_MIDNIGHT_16,
      },
      now,
    );
    expect(view).toMatchObject({ amount: 480, was: 600, percentOff: 20, from: true, onSale: true });
  });

  it("with options and no sale it is the plain 'From' price", () => {
    const view = cardPriceView(
      { price: 800, originalPrice: null, variantOptions: { fromPrice: 600, priceVaries: true } },
      now,
    );
    expect(view).toMatchObject({ amount: 600, was: null, onSale: false, from: true });
  });

  it("nothing on sale and no markdown is just the price", () => {
    expect(cardPriceView({ price: 250, originalPrice: null }, now)).toMatchObject({
      amount: 250,
      was: null,
      percentOff: null,
      endsLabel: null,
    });
  });
});

describe("detailPriceView", () => {
  const product = {
    price: 800,
    regularPrice: 800,
    salePrice: 640,
    saleEndsAt: ENDS_MIDNIGHT_16,
    originalPrice: null,
  };
  const now = T("2026-04-10T08:00:00Z");

  it("uses the chosen option's own sale price", () => {
    const option = { price: 600, regularPrice: 600, salePrice: 480 };
    expect(detailPriceView(product, option, now)).toMatchObject({
      amount: 480,
      was: 600,
      percentOff: 20,
      onSale: true,
    });
  });

  it("an option a sale does not lower shows its plain price", () => {
    expect(detailPriceView(product, { price: 900 }, now)).toMatchObject({
      amount: 900,
      onSale: false,
    });
  });

  it("the product itself: sale price, then plain price once ended", () => {
    expect(detailPriceView(product, null, now)).toMatchObject({ amount: 640, was: 800 });
    expect(detailPriceView(product, null, T("2026-04-16T10:00:00+05:00"))).toMatchObject({
      amount: 800,
      was: null,
      endsLabel: null,
    });
  });
});

describe("structured data price", () => {
  it("is the sale price while the sale is live, the plain price otherwise, as sent", () => {
    const product = createMockProduct({
      price: "1000.00",
      salePrice: 800,
      saleEndsAt: ENDS_MIDNIGHT_16,
    });
    expect(currentOfferPrice(product, T("2026-04-10T08:00:00Z"))).toBe(800);
    expect(currentOfferPrice(product, T("2026-04-16T10:00:00+05:00"))).toBe("1000.00");
    expect(currentOfferPrice(createMockProduct({ price: "1000.00" }))).toBe("1000.00");
  });
});

describe("product card", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.resetModules();
  });

  const renderCard = async (product: ReturnType<typeof createMockProduct>) => {
    vi.doMock("@/app/actions/products", () => ({ checkStock: vi.fn() }));
    vi.doMock("@/app/actions/cart", () => ({ addToCart: vi.fn() }));
    vi.doMock("@/components/Buttons", () => {
      const Stub = () => <button>stub</button>;
      return { AddToCartButton: Stub, WishListButton: Stub, QuickAddButton: Stub };
    });
    vi.doMock("next/link", () => ({
      default: ({ children, href }: { children: React.ReactNode; href: string }) => (
        <a href={href}>{children}</a>
      ),
    }));
    vi.doMock("next/image", () => ({
      default: (props: { alt: string }) => <span role="img" aria-label={props.alt} />,
    }));
    const { default: ProductGridCard } = await import("@/components/ProductGridCard");
    return render(<ProductGridCard product={product as never} index={0} />);
  };

  const sale = (endsAt: string) =>
    createMockProduct({
      id: "pen",
      slug: "pen",
      name: "Gel Pen",
      price: 1000,
      regularPrice: 1000,
      salePrice: 800,
      saleEndsAt: endsAt,
    });

  it("shows the sale price, the struck regular price, 20% OFF and the end day", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    vi.setSystemTime(T("2026-04-10T08:00:00Z"));
    await renderCard(sale(ENDS_MIDNIGHT_16));
    expect(await screen.findByText("Rs. 800")).toBeTruthy();
    expect(screen.getByText("Rs. 1,000")).toBeTruthy();
    expect(screen.getByText("20% OFF")).toBeTruthy();
    expect(screen.getByText("Ends 15 April")).toBeTruthy();
  });

  it("hides the sale from a cached card once its end has passed", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    vi.setSystemTime(T("2026-04-16T10:00:00+05:00"));
    await renderCard(sale(ENDS_MIDNIGHT_16));
    expect(await screen.findByText("Rs. 1,000")).toBeTruthy();
    expect(screen.queryByText("Rs. 800")).toBeNull();
    expect(screen.queryByText(/% OFF/)).toBeNull();
    expect(screen.queryByText(/^Ends/)).toBeNull();
  });

  it("drops the sale when it ends while the page is open", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    vi.setSystemTime(T("2026-04-15T18:58:30Z")); // 90 seconds before the end
    await renderCard(sale(ENDS_MIDNIGHT_16));
    expect(await screen.findByText("Rs. 800")).toBeTruthy();
    await act(async () => {
      vi.setSystemTime(T("2026-04-15T19:00:30Z"));
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.queryByText("Rs. 800")).toBeNull();
    expect(screen.getByText("Rs. 1,000")).toBeTruthy();
  });
});
