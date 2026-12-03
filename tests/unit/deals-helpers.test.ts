/**
 * Frontend spec 054 FE 1 — the deals dashboard's pure helpers: Pakistan-time entry and display, status of a
 * deal (the same window rule the backend prices by), form checks and slugs.
 */
import { describe, it, expect } from "vitest";
import {
  dealStatus,
  discountLabel,
  formatPkt,
  isoToPktInput,
  pktInputToIso,
  slugify,
  targetsSummary,
  validateCampaignForm,
  validateSaleForm,
} from "@/lib/deals";

const T = (iso: string) => new Date(iso).getTime();
const rs = (n: number) => `Rs. ${n}`;

describe("Pakistan time", () => {
  it("shows UTC as UTC+5 in the input and reads it back", () => {
    expect(isoToPktInput("2026-04-15T19:00:00.000Z")).toBe("2026-04-16T00:00");
    expect(pktInputToIso("2026-04-16T00:00")).toBe("2026-04-15T19:00:00.000Z");
  });

  it("round-trips across a day boundary", () => {
    const iso = "2026-12-31T20:30:00.000Z"; // 01:30 on 1 Jan in Pakistan
    expect(isoToPktInput(iso)).toBe("2027-01-01T01:30");
    expect(pktInputToIso(isoToPktInput(iso))).toBe(iso);
  });

  it("treats empty or malformed input as none", () => {
    expect(isoToPktInput(null)).toBe("");
    expect(isoToPktInput("not a date")).toBe("");
    expect(pktInputToIso("")).toBeNull();
    expect(pktInputToIso("2026-04-16")).toBeNull();
    expect(pktInputToIso("2026-13-45T99:99")).toBeNull();
  });

  it("formats in Pakistan time whatever the machine's zone", () => {
    expect(formatPkt("2026-04-15T19:00:00.000Z")).toBe("16 Apr 2026, 12:00 am");
    expect(formatPkt("2026-04-16T06:59:00.000Z")).toBe("16 Apr 2026, 11:59 am");
    expect(formatPkt(null)).toBe("");
  });
});

describe("dealStatus", () => {
  const sale = {
    startsAt: "2026-04-01T00:00:00.000Z",
    endsAt: "2026-04-10T00:00:00.000Z",
    isActive: true,
    archivedAt: null,
  };
  const at = (iso: string, extra = {}) => dealStatus(sale, { now: T(iso), typeOn: true, ...extra });

  it("is scheduled before the start, live at the start, ended at the end", () => {
    expect(at("2026-03-31T23:59:59.999Z")).toBe("scheduled");
    expect(at("2026-04-01T00:00:00.000Z")).toBe("live"); // start is included
    expect(at("2026-04-09T23:59:59.999Z")).toBe("live");
    expect(at("2026-04-10T00:00:00.000Z")).toBe("ended"); // end is excluded
  });

  it("an open-ended deal stays live", () => {
    expect(
      dealStatus({ ...sale, endsAt: null }, { now: T("2030-01-01T00:00:00Z"), typeOn: true }),
    ).toBe("live");
  });

  it("off and archived win over the window", () => {
    expect(at("2026-04-05T00:00:00Z", { campaign: null })).toBe("live");
    expect(
      dealStatus({ ...sale, isActive: false }, { now: T("2026-04-05T00:00:00Z"), typeOn: true }),
    ).toBe("off");
    expect(
      dealStatus(
        { ...sale, archivedAt: "2026-04-02T00:00:00Z", isActive: false },
        { now: T("2026-04-05T00:00:00Z"), typeOn: true },
      ),
    ).toBe("archived");
  });

  it("says the type is switched off only for a deal that would otherwise be live", () => {
    const now = T("2026-04-05T00:00:00Z");
    expect(dealStatus(sale, { now, typeOn: false })).toBe("typeOff");
    expect(dealStatus(sale, { now: T("2026-05-01T00:00:00Z"), typeOn: false })).toBe("ended");
    expect(dealStatus(sale, { now: T("2026-03-01T00:00:00Z"), typeOn: false })).toBe("scheduled");
  });

  it("a campaign's switch and window hold its sales", () => {
    const now = T("2026-04-05T00:00:00Z");
    const campaign = { ...sale, startsAt: "2026-04-01T00:00:00Z", endsAt: "2026-04-20T00:00:00Z" };
    expect(dealStatus(sale, { now, typeOn: true, campaign })).toBe("live");
    expect(
      dealStatus(sale, { now, typeOn: true, campaign: { ...campaign, isActive: false } }),
    ).toBe("off");
    expect(
      dealStatus(sale, {
        now,
        typeOn: true,
        campaign: { ...campaign, startsAt: "2026-04-08T00:00:00Z" },
      }),
    ).toBe("scheduled");
    expect(
      dealStatus(sale, {
        now: T("2026-04-12T00:00:00Z"),
        typeOn: true,
        campaign: { ...campaign, endsAt: "2026-04-11T00:00:00Z" },
      }),
    ).toBe("ended");
  });
});

describe("labels", () => {
  it("names a discount and summarises targets", () => {
    expect(discountLabel({ discountType: "PERCENTAGE", value: 20 }, rs)).toBe("20% off");
    expect(discountLabel({ discountType: "FIXED_AMOUNT", value: 125 }, rs)).toBe("Rs. 125 off");
    expect(targetsSummary({ categories: ["a", "b"], brands: ["x"], products: ["p"] })).toBe(
      "2 categories, 1 brand, 1 product",
    );
    expect(targetsSummary({})).toBe("No targets");
  });

  it("makes a slug the API accepts", () => {
    expect(slugify("Back to School 2026!")).toBe("back-to-school-2026");
    expect(slugify("Eid & Ramadan")).toBe("eid-and-ramadan");
    expect(slugify("  --  ")).toBe("");
  });
});

describe("validateSaleForm", () => {
  const base = {
    name: "Notebooks",
    discountType: "PERCENTAGE" as const,
    value: 20,
    targets: { categories: ["c1"] },
    startsAt: "2026-04-01T00:00:00.000Z",
    endsAt: "2026-04-10T00:00:00.000Z",
  };

  it("accepts a good sale", () => {
    expect(validateSaleForm(base)).toBeNull();
  });

  it("checks name, value, targets and dates", () => {
    expect(validateSaleForm({ ...base, name: " " })).toMatch(/name/i);
    expect(validateSaleForm({ ...base, value: 0 })).toMatch(/above 0/);
    expect(validateSaleForm({ ...base, value: 91 })).toMatch(/1 and 90/);
    expect(validateSaleForm({ ...base, value: 0.5 })).toMatch(/1 and 90/);
    expect(validateSaleForm({ ...base, targets: {} })).toMatch(/at least one/i);
    expect(validateSaleForm({ ...base, startsAt: null })).toMatch(/starts/);
    expect(validateSaleForm({ ...base, endsAt: base.startsAt })).toMatch(/after the start/);
  });

  it("allows a fixed amount above 90 but a sale on its own needs an end", () => {
    expect(validateSaleForm({ ...base, discountType: "FIXED_AMOUNT", value: 125 })).toBeNull();
    expect(validateSaleForm({ ...base, endsAt: null })).toMatch(/needs an end/);
  });

  it("keeps a sale inside its campaign", () => {
    const campaign = {
      startsAt: "2026-04-01T00:00:00.000Z",
      endsAt: "2026-04-10T00:00:00.000Z",
      isActive: true,
    };
    expect(validateSaleForm(base, campaign)).toBeNull();
    expect(validateSaleForm({ ...base, startsAt: "2026-03-30T00:00:00.000Z" }, campaign)).toMatch(
      /before its campaign/,
    );
    expect(validateSaleForm({ ...base, endsAt: "2026-04-12T00:00:00.000Z" }, campaign)).toMatch(
      /after its campaign/,
    );
    expect(validateSaleForm(base, { ...campaign, isActive: false })).toMatch(/switched off/);
    expect(validateSaleForm({ ...base, endsAt: null }, campaign)).toBeNull(); // open end: the campaign ends it
  });
});

describe("validateCampaignForm", () => {
  const ok = {
    name: "Back to School",
    slug: "back-to-school",
    startsAt: "2026-04-01T00:00:00.000Z",
    endsAt: "2026-04-30T00:00:00.000Z",
  };

  it("accepts a good campaign and checks each field", () => {
    expect(validateCampaignForm(ok)).toBeNull();
    expect(validateCampaignForm({ ...ok, name: "" })).toMatch(/name/i);
    expect(validateCampaignForm({ ...ok, slug: "" })).toMatch(/address/);
    expect(validateCampaignForm({ ...ok, slug: "Back School" })).toMatch(/lowercase/);
    expect(validateCampaignForm({ ...ok, startsAt: null })).toMatch(/starts/);
    expect(validateCampaignForm({ ...ok, endsAt: null })).toMatch(/ends/);
    expect(validateCampaignForm({ ...ok, endsAt: ok.startsAt })).toMatch(/after the start/);
  });
});
