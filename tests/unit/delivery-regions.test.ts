/**
 * Spec 060: the region of an address, and the delivery methods shown for it. The spelling table is the backend's
 * (`tests/unit/delivery-regions.test.ts` there): the two must read every address alike.
 */
import { describe, it, expect, beforeEach } from "vitest";
import {
  DELIVERY_REGIONS,
  addressForRegion,
  methodsForRegion,
  quoteDestination,
  readableProvince,
  resolveRegion,
} from "@/lib/deliveryRegions";
import { buildQuoteRequest, quoteKey, resolveTotals } from "@/lib/basketQuote";
import { deliveryCostFor, freeShippingProgressFor, getFreeDeliveryThreshold } from "@/lib/shipping";
import { rateProblem, toRateDrafts, toRates, type RateDraft } from "@/lib/regionRates";
import { needsProvinceCheck, rememberSindh } from "@/lib/confirmedSindhAddresses";
import { tagsForWrite } from "@/lib/cache";
import type { ShippingMethod } from "@/types/api";
import type { BasketQuote } from "@/types/quote";

const standard: ShippingMethod = {
  id: "std",
  name: "Standard",
  code: "standard",
  duration: "2-4 business days",
  baseCost: 400,
  conditionalCost: 400,
  freeShippingThreshold: 4500,
  karachiOnly: false,
  offeredInKarachi: true,
  rates: [
    {
      region: "PUNJAB",
      isActive: true,
      charge: 600,
      freeShippingThreshold: null,
      duration: "4-6 business days",
    },
    {
      region: "SINDH",
      isActive: true,
      charge: 450,
      freeShippingThreshold: 8000,
      duration: "3-5 business days",
    },
  ],
};
const overnight: ShippingMethod = {
  ...standard,
  id: "on",
  name: "Overnight",
  code: "overnight",
  baseCost: 700,
  conditionalCost: null,
  freeShippingThreshold: null,
  karachiOnly: true,
  rates: [],
};

describe("resolveRegion", () => {
  it.each([
    ["Sindh", "Karachi", "KARACHI"],
    ["sindh", "  KARACHI East ", "KARACHI"],
    ["Sindh", "KHI", "KARACHI"],
    ["Karachi", "", "KARACHI"],
    ["Sindh", "Hyderabad", "SINDH"],
    ["Sindh", "Landhi", "SINDH"],
    ["Sindh", undefined, "SINDH"],
    ["Sindh (outside Karachi)", "Sukkur", "SINDH"],
    ["Punjab", "Lahore", "PUNJAB"],
    ["Punjab", "Karachi", "PUNJAB"],
    ["Khyber Pakhtunkhwa", "Peshawar", "KPK"],
    ["K.P.K", "Peshawar", "KPK"],
    ["Balochistan", "Quetta", "BALOCHISTAN"],
    ["Baluchistan", "Quetta", "BALOCHISTAN"],
    ["Islamabad Capital Territory", "Islamabad", "ISLAMABAD"],
    ["ICT", "Islamabad", "ISLAMABAD"],
    ["Azad Kashmir", "Mirpur", "AJK"],
    ["Azad Jammu & Kashmir", "Mirpur", "AJK"],
    ["AJK", "Mirpur", "AJK"],
    ["Gilgit-Baltistan", "Gilgit", "GB"],
    ["gilgit baltistan", "Skardu", "GB"],
    ["", "Karachi", null],
    [undefined, "Karachi", null],
    [null, null, null],
    ["Texas", "Dallas", null],
    ["constructor", "", null],
  ])("%s / %s is %s", (province, city, region) => {
    expect(resolveRegion(province, city)).toBe(region);
  });
});

describe("picking a region", () => {
  it.each(DELIVERY_REGIONS)("$label reads back as itself", ({ code }) => {
    const { province, city } = addressForRegion(code, "Sometown");
    expect(resolveRegion(province, city)).toBe(code);
    const sent = quoteDestination(code)!;
    expect(resolveRegion(sent.state, sent.city)).toBe(code);
  });

  it("fills the city for Karachi and clears it again on leaving", () => {
    expect(addressForRegion("KARACHI", "Landhi")).toEqual({ province: "Sindh", city: "Karachi" });
    expect(addressForRegion("SINDH", "Karachi")).toEqual({ province: "Sindh", city: "" });
    expect(addressForRegion("PUNJAB", "Lahore")).toEqual({ province: "Punjab", city: "Lahore" });
    expect(addressForRegion("", "Lahore")).toEqual({ province: "", city: "Lahore" });
  });

  it("spells a saved province as the list does, or leaves it to be asked", () => {
    expect(readableProvince("KPK")).toBe("Khyber Pakhtunkhwa");
    expect(readableProvince("Karachi")).toBe("Sindh");
    expect(readableProvince("somewhere")).toBe("");
  });
});

describe("methodsForRegion", () => {
  const ids = (region: Parameters<typeof methodsForRegion>[1]) =>
    methodsForRegion([standard, overnight], region).map((m) => m.id);

  it("offers Overnight in Karachi only, and nothing before a province or without a rate", () => {
    expect(ids("KARACHI")).toEqual(["std", "on"]);
    expect(ids("PUNJAB")).toEqual(["std"]);
    expect(ids("GB")).toEqual([]);
    expect(ids(null)).toEqual([]);
  });

  it("skips a rate switched off and a method not offered in Karachi", () => {
    const off = { ...standard, rates: [{ ...standard.rates![0]!, isActive: false }] };
    expect(methodsForRegion([off], "PUNJAB")).toEqual([]);
    expect(methodsForRegion([{ ...standard, offeredInKarachi: false }], "KARACHI")).toEqual([]);
  });

  it("carries the region's charge, time and free-delivery amount", () => {
    const [karachi] = methodsForRegion([standard], "KARACHI");
    expect([deliveryCostFor(karachi, 4499), deliveryCostFor(karachi, 4500)]).toEqual([400, 0]);
    const [punjab] = methodsForRegion([standard], "PUNJAB");
    expect(deliveryCostFor(punjab, 100_000)).toBe(600);
    expect(punjab?.duration).toBe("4-6 business days");
    expect(freeShippingProgressFor(punjab, 100)).toBeNull();
    const [sindh] = methodsForRegion([standard], "SINDH");
    expect([deliveryCostFor(sindh, 7999), deliveryCostFor(sindh, 8000)]).toEqual([450, 0]);
  });

  it("takes the free-delivery claim only from methods offered in Karachi", () => {
    expect(getFreeDeliveryThreshold([standard])).toBe(4500);
    expect(getFreeDeliveryThreshold([{ ...standard, offeredInKarachi: false }])).toBeNull();
  });
});

describe("the quote", () => {
  const items = [{ id: "p1", quantity: 1 }];
  const request = (region: Parameters<typeof quoteDestination>[0]) =>
    buildQuoteRequest(items, {
      giftWrapEnabled: false,
      shippingMethodId: "std",
      destination: quoteDestination(region),
    });

  it("is asked again when the region changes", () => {
    expect(quoteKey(request("PUNJAB"))).not.toBe(quoteKey(request("GB")));
    expect(quoteKey(request("SINDH"))).not.toBe(quoteKey(request("KARACHI")));
    expect(request(null)).not.toHaveProperty("destination");
  });

  it("never shows the last region's charge, or Free, while the new quote is on its way", () => {
    const quote = (shippingCost: number, methodId: string | null) =>
      ({
        totals: {
          subtotal: 1000,
          discountAmount: 0,
          discountSource: null,
          shippingCost,
          giftWrapTotal: 0,
          total: 1000 + shippingCost,
        },
        itemSavings: { amount: 0, name: null },
        spend: { applied: null, hint: null },
        promo: { status: "none" },
        shipping: methodId ? { methodId, cost: shippingCost } : null,
      }) as unknown as BasketQuote;
    const view = (q: BasketQuote, method?: ShippingMethod) =>
      resolveTotals({
        quote: q,
        localSubtotal: 1000,
        localGiftWrapTotal: 0,
        shippingMethod: method,
        stale: true,
      });
    const [punjab] = methodsForRegion([standard], "PUNJAB");
    expect(view(quote(400, "std"), punjab)).toMatchObject({ shippingCost: 600, total: 1600 });
    expect(view(quote(0, null), punjab)).toMatchObject({ shippingCost: 600, total: 1600 });
    // Province cleared again: goods only
    expect(view(quote(400, "std"))).toMatchObject({ shippingCost: 0, total: 1000 });
  });
});

describe("the dashboard's region cards", () => {
  const draft = (over: Partial<RateDraft> = {}): RateDraft => ({
    region: "PUNJAB",
    offered: true,
    charge: "600",
    duration: "4-6 days",
    freeFrom: "",
    ...over,
  });

  it("start empty and not offered, and send nothing", () => {
    const drafts = toRateDrafts([]);
    expect(drafts).toHaveLength(7);
    expect(drafts.every((d) => !d.offered && rateProblem(d) === null)).toBe(true);
    expect(toRates(drafts)).toEqual([]);
  });

  it("keep what was saved, through and back", () => {
    expect(toRates(toRateDrafts(standard.rates)).sort((a, b) => a.charge - b.charge)).toEqual(
      [...standard.rates!].sort((a, b) => a.charge - b.charge),
    );
  });

  it("need a charge and a time; free delivery is optional", () => {
    expect(rateProblem(draft())).toBeNull();
    expect(rateProblem(draft({ charge: "0" }))).toBeNull();
    expect(rateProblem(draft({ charge: "" }))).toContain("charge");
    expect(rateProblem(draft({ charge: "-1" }))).toContain("charge");
    expect(rateProblem(draft({ duration: " " }))).toContain("time");
    expect(rateProblem(draft({ freeFrom: "0" }))).toContain("Free delivery");
    expect(rateProblem(draft({ offered: false, duration: "" }))).not.toBeNull();
  });
});

describe("old saved addresses that say Sindh", () => {
  let stored: Record<string, string> = {};
  beforeEach(() => {
    stored = {};
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => stored[key] ?? null,
        setItem: (key: string, value: string) => void (stored[key] = value),
        removeItem: (key: string) => void delete stored[key],
      },
    });
  });

  it("are asked about until confirmed; Karachi and other provinces are not", () => {
    const lahore = { id: "a1", city: "Lahore", state: "Sindh" };
    expect(needsProvinceCheck(lahore)).toBe(true);
    expect(needsProvinceCheck({ ...lahore, city: "Karachi" })).toBe(false);
    expect(needsProvinceCheck({ ...lahore, state: "Punjab" })).toBe(false);
    rememberSindh(lahore);
    expect(needsProvinceCheck(lahore)).toBe(false);
    expect(needsProvinceCheck({ ...lahore, city: "Multan" })).toBe(true);
    stored["ibd-confirmed-sindh-addresses"] = "not json";
    expect(needsProvinceCheck(lahore)).toBe(true);
  });
});

describe("cached pages", () => {
  it("follow the switch and the charges at once", () => {
    expect(tagsForWrite("/admin/features/regionalDelivery", "PATCH").immediate).toContain(
      "shipping",
    );
    expect(tagsForWrite("/shipping-methods/admin/m1/rates", "PUT").immediate).toContain("shipping");
  });
});
