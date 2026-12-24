/**
 * Product structured data (frontend spec 048). Google takes these values as claims about the offer, so they must
 * match what the shop charges. Fixture rates are the production ones read on 2026-11-26; the code reads them from
 * the database.
 */
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ProductSchema from "@/components/structured-data/ProductSchema";
import { getStandardDelivery } from "@/lib/shipping";
import type { Product, ShippingMethod } from "@/types/api";

const method = (overrides: Partial<ShippingMethod> = {}): ShippingMethod => ({
  id: "s",
  name: "Standard Delivery",
  code: "standard",
  duration: "2-4 business days",
  baseCost: 0,
  freeShippingThreshold: 4500,
  conditionalCost: 400,
  isActive: true,
  ...overrides,
});
const overnight = method({
  id: "o",
  code: "overnight",
  duration: "Next business day (Karachi Only)",
  baseCost: 700,
  freeShippingThreshold: null,
  conditionalCost: null,
});

const offerFor = (price: string, methods?: ShippingMethod[] | null) => {
  const product = {
    id: "p1",
    name: "Pen",
    slug: "pen",
    description: "A pen",
    price,
    inStock: true,
    updatedAt: "2026-11-01T00:00:00Z",
  } as unknown as Product;
  const { container } = render(<ProductSchema product={product} shippingMethods={methods} />);
  return JSON.parse(container.querySelector("script")!.innerHTML).offers;
};

describe("getStandardDelivery", () => {
  it.each([
    [950, 400],
    [4499.99, 400],
    [4500, 0],
    [9000, 0],
  ])("charges for a Rs. %d order as the backend does", (subtotal, cost) => {
    expect(getStandardDelivery(subtotal, [overnight, method()])?.cost).toBe(cost);
  });

  it("uses the base cost below the threshold when there is no conditional cost", () => {
    expect(getStandardDelivery(10, [method({ conditionalCost: null, baseCost: 250 })])?.cost).toBe(
      250,
    );
  });

  it("uses the base cost when there is no threshold", () => {
    const flat = method({ freeShippingThreshold: null, baseCost: 150 });
    expect(getStandardDelivery(100000, [flat])?.cost).toBe(150);
  });

  it.each([
    ["2-4 business days", { min: 2, max: 4 }],
    ["2–4 days", { min: 2, max: 4 }],
    ["3 to 5 working days", { min: 3, max: 5 }],
    ["1 business day", { min: 1, max: 1 }],
    ["Next business day", null],
    ["Same day", null],
    ["5-2 days", null],
  ])("reads %s", (duration, days) => {
    expect(getStandardDelivery(1, [method({ duration })])?.days).toEqual(days);
  });

  it("says nothing without an active standard method", () => {
    expect(getStandardDelivery(1, [overnight])).toBeNull();
    expect(getStandardDelivery(1, [method({ isActive: false })])).toBeNull();
    expect(getStandardDelivery(1, null)).toBeNull();
  });
});

describe("ProductSchema offer", () => {
  it("states the price in PKR with no end date", () => {
    const offer = offerFor("950", [method()]);
    expect(offer.price).toBe("950");
    expect(offer.priceCurrency).toBe("PKR");
    expect(offer).not.toHaveProperty("priceValidUntil");
  });

  it("states the real delivery charge and the days the site promises", () => {
    const { shippingRate, deliveryTime } = offerFor("950", [method(), overnight]).shippingDetails;
    expect(shippingRate).toMatchObject({ value: 400, currency: "PKR" });
    expect(deliveryTime.transitTime).toMatchObject({ minValue: 2, maxValue: 4 });
    expect(deliveryTime.handlingTime).toMatchObject({ minValue: 0, maxValue: 0 });
  });

  it("says free only when this product on its own qualifies", () => {
    expect(offerFor("4500", [method()]).shippingDetails.shippingRate.value).toBe(0);
  });

  it("leaves delivery time out when the wording has no numbers", () => {
    expect(offerFor("950", [method({ duration: "Soon" })]).shippingDetails).not.toHaveProperty(
      "deliveryTime",
    );
  });

  it("leaves delivery out entirely when the rates could not be loaded", () => {
    expect(offerFor("950", null)).not.toHaveProperty("shippingDetails");
  });
});

describe("ProductSchema aggregateRating (spec 053 §2)", () => {
  const schemaFor = (product: Record<string, unknown>) => {
    const { container } = render(
      <ProductSchema
        product={
          {
            id: "p1",
            name: "Pen",
            slug: "pen",
            description: "A pen",
            price: "950",
            inStock: true,
            updatedAt: "2026-11-01T00:00:00Z",
            ...product,
          } as unknown as Product
        }
        shippingMethods={null}
      />,
    );
    return JSON.parse(container.querySelector("script")!.innerHTML);
  };

  it("omits aggregateRating with no approved reviews", () => {
    expect(schemaFor({ averageRating: null, totalReviews: 0 })).not.toHaveProperty(
      "aggregateRating",
    );
    expect(schemaFor({ averageRating: 4.5, totalReviews: 0 })).not.toHaveProperty(
      "aggregateRating",
    );
  });

  it("adds aggregateRating with the same numbers the page shows", () => {
    expect(schemaFor({ averageRating: 4.5, totalReviews: 3 }).aggregateRating).toEqual({
      "@type": "AggregateRating",
      ratingValue: 4.5,
      reviewCount: 3,
      bestRating: 5,
      worstRating: 1,
    });
  });
});

it("leaves the description out for a product that has none", () => {
  const product = { id: "p1", name: "Pen", slug: "pen", description: null, price: "50" };
  const { container } = render(<ProductSchema product={product as unknown as Product} />);
  const schema = JSON.parse(container.querySelector("script")!.innerHTML);
  expect(schema.name).toBe("Pen");
  expect(schema).not.toHaveProperty("description");
});
