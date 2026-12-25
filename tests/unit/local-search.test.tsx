/** Spec 069: the shop's place, its contact page, and which small categories search engines may list */
import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ContactPage, { metadata as contactMetadata } from "@/app/contact/page";
import { metadata as homeMetadata } from "@/app/page";
import { metadata as shippingMetadata } from "@/app/shipping-and-returns/page";
import { CategoryDescription } from "@/components/product/CategoryDescription";
import LocalBusinessSchema from "@/components/structured-data/LocalBusinessSchema";
import OrganizationSchema from "@/components/structured-data/OrganizationSchema";
import { SHOP_FRONT, STORE } from "@/lib/business";
import { ALL_PRODUCTS } from "@/lib/catalogue";
import { DESCRIPTION_MAX, TITLE_MAX, categoryAbout } from "@/lib/seo";
import { isCategoryListed } from "@/lib/categoryListing";
import { staticEntries } from "@/lib/sitemap";

vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()),
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
}));

const words = (count: number) => Array.from({ length: count }, () => "word").join(" ");
const schemas = (container: HTMLElement) =>
  [...container.querySelectorAll('script[type="application/ld+json"]')].map((script) =>
    JSON.parse(script.textContent!),
  );

describe("which categories are listed", () => {
  it.each([
    [0, words(80), false],
    [1, null, false],
    [1, undefined, false],
    [2, "", false],
    [1, words(39), false],
    [1, words(40), true],
    [2, `  ${words(20)}\n\n${words(20)}  `, true],
    [3, null, true],
  ])("%i products, text %#: %s", (count, text, listed) => {
    expect(isCategoryListed(count, text)).toBe(listed);
  });

  it("every drafted text is long enough", () => {
    const drafts = [
      ...readFileSync("specs/069-category-texts.md", "utf8").matchAll(/^## (.+)\n\n> (.+)$/gm),
    ];
    expect(drafts).toHaveLength(9);
    for (const [, name, text] of drafts) expect(isCategoryListed(1, text), name).toBe(true);
  });
});

describe("the shop in structured data", () => {
  it("is where the Google Maps pin is, and one business everywhere", () => {
    const { container } = render(
      <>
        <LocalBusinessSchema />
        <OrganizationSchema />
      </>,
    );
    const [shop, organisation] = schemas(container);
    expect(shop.geo).toEqual({
      "@type": "GeoCoordinates",
      latitude: 24.83198,
      longitude: 67.1719,
    });
    // The embedded map's own centre, so the two cannot drift apart
    const [, longitude, latitude] = STORE.mapEmbedUrl.match(/!2d([\d.]+)!3d([\d.]+)/)!;
    expect(Number(latitude)).toBeCloseTo(shop.geo.latitude, 4);
    expect(Number(longitude)).toBeCloseTo(shop.geo.longitude, 4);
    expect(shop["@id"]).toBe(organisation["@id"]);
    expect(shop.address).toEqual(organisation.address);
    const days = shop.openingHoursSpecification.flatMap(
      (entry: { dayOfWeek: string[] }) => entry.dayOfWeek,
    );
    expect(new Set(days).size).toBe(7);
    // Friday has two sessions, with a break for prayers
    expect(
      shop.openingHoursSpecification
        .filter((entry: { dayOfWeek: string[] }) => entry.dayOfWeek.includes("Friday"))
        .map((entry: { opens: string; closes: string }) => [entry.opens, entry.closes]),
    ).toEqual([
      ["10:00", "13:00"],
      ["16:00", "20:00"],
    ]);
    expect(days).toHaveLength(8);
  });
});

describe("the homepage and the contact page", () => {
  it("name the city, within what Google shows", () => {
    const contactTitle = `${contactMetadata.title as string} | Iqbal Book Depot`;
    for (const [title, description, max] of [
      // Two letters over the usual limit, but narrow ones: about 564 px in Arial, and Google cuts near 580
      [homeMetadata.title as string, homeMetadata.description!, 62],
      [contactTitle, contactMetadata.description!, TITLE_MAX],
    ] as const) {
      expect(title).toMatch(/Stationery & Book Shop in .*Karachi/);
      expect(title.length).toBeLessThanOrEqual(max);
      expect(description).toContain("Karachi");
      expect(description.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
    }
  });

  it("the contact page has the address, map and ways to reach the shop, and is in the sitemap", () => {
    const { container } = render(<ContactPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText(STORE.addressLines[0])).toBeTruthy();
    expect(screen.getByAltText(SHOP_FRONT.alt)).toBeTruthy();
    expect(schemas(container)[0].image).toContain(SHOP_FRONT.src);
    expect(screen.getByTitle(/Map showing/).getAttribute("src")).toBe(STORE.mapEmbedUrl);
    const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(
      expect.arrayContaining([
        "https://wa.me/923332359864",
        `tel:${STORE.phoneTel}`,
        `mailto:${STORE.email}`,
        "/category/office-registers",
      ]),
    );
    expect(schemas(container)[0]["@type"]).toEqual(["BookStore", "OfficeEquipmentStore"]);
    expect(staticEntries()).toContainEqual({ path: "/contact" });
  });
});

describe("the cities we deliver to", () => {
  it("are named in the text people read and in the descriptions, which still fit", () => {
    render(<ContactPage />);
    expect(
      screen.getByText(/we deliver to Karachi, Lahore, .* and Sialkot, and all over/),
    ).toBeTruthy();
    for (const { description } of [shippingMetadata, ALL_PRODUCTS]) {
      expect(description).toContain("Lahore, Islamabad, Rawalpindi and all over Pakistan");
      expect(description!.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
    }
  });
});

describe("a category's text", () => {
  it.each([
    [
      "Pens",
      "Pens for school and office use, every day. More.",
      "Pens for school and office use, every day.",
    ],
    [
      "Books & Reading",
      "Books and reading for all ages and all classes. More.",
      "Books and reading for all ages and all classes.",
    ],
    ["Pens", "Ballpoint and gel", "Pens: Ballpoint and gel"],
    ["Pens", null, "Pens: stationery and office supplies"],
  ])("does not say %s twice in the description", (name, text, about) => {
    expect(categoryAbout(name, text)).toBe(about);
  });

  it("is all in the page, and a long one opens and closes on phones", () => {
    const text = words(50);
    render(<CategoryDescription text={text} />);
    expect(screen.getByText(text).className).toContain("line-clamp-3");
    const button = screen.getByRole("button", { name: "Read more" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(button);
    expect(screen.getByText(text).className).not.toContain("line-clamp-3");
    expect(screen.getByRole("button", { name: "Read less" })).toBeTruthy();
    cleanup();
    render(<CategoryDescription text="Standard A4 printing paper" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
