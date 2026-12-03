/** Pure kit helpers (frontend spec 054 FE 5): status, part drafts and the form checks. */
import { describe, it, expect } from "vitest";
import {
  draftsToItems,
  kitStatus,
  partsSummary,
  partsToDrafts,
  savingText,
  validateKitForm,
  type KitFormInput,
  type PartDraft,
} from "@/lib/kits";
import type { AdminKit } from "@/types/deals";

const NOW = Date.parse("2026-12-10T10:00:00.000Z");
const kit = (over: Partial<AdminKit> = {}) => ({
  startsAt: null,
  endsAt: null,
  isActive: true,
  archivedAt: null,
  campaignId: null,
  ...over,
});

describe("kitStatus", () => {
  it("a kit with no start and no end is live as soon as it is on", () => {
    expect(kitStatus(kit(), { now: NOW, typeOn: true })).toBe("live");
  });
  it("is held by the Kits switch, its own switch and archive", () => {
    expect(kitStatus(kit(), { now: NOW, typeOn: false })).toBe("typeOff");
    expect(kitStatus(kit({ isActive: false }), { now: NOW, typeOn: true })).toBe("off");
    expect(
      kitStatus(kit({ archivedAt: "2026-12-01T00:00:00.000Z" }), { now: NOW, typeOn: true }),
    ).toBe("archived");
  });
  it("follows an optional start and end", () => {
    expect(
      kitStatus(kit({ startsAt: "2026-12-11T00:00:00.000Z" }), { now: NOW, typeOn: true }),
    ).toBe("scheduled");
    expect(kitStatus(kit({ endsAt: "2026-12-10T10:00:00.000Z" }), { now: NOW, typeOn: true })).toBe(
      "ended",
    );
  });
});

const row = (over: Partial<PartDraft> = {}): PartDraft => ({
  key: "k1",
  productId: "p1",
  productName: "Notebook",
  mode: "plain",
  variantId: "",
  quantity: "2",
  ...over,
});

describe("part drafts", () => {
  it("sends only the option field the mode needs", () => {
    expect(draftsToItems([row()])).toEqual([{ productId: "p1", quantity: 2 }]);
    expect(draftsToItems([row({ mode: "chosen" })])).toEqual([
      { productId: "p1", quantity: 2, shopperChoosesOption: true },
    ]);
    expect(draftsToItems([row({ mode: "fixed", variantId: "v9" })])).toEqual([
      { productId: "p1", quantity: 2, variantId: "v9" },
    ]);
    // A fixed row with no option picked sends neither field (the form refuses it first)
    expect(draftsToItems([row({ mode: "fixed" })])).toEqual([{ productId: "p1", quantity: 2 }]);
  });

  it("rebuilds drafts from a saved kit and back to the same items", () => {
    const parts = [
      {
        id: "a",
        productId: "p1",
        productName: "Notebook",
        quantity: 2,
        shopperChoosesOption: false,
        variantId: null,
      },
      {
        id: "b",
        productId: "p2",
        productName: "Bag",
        quantity: 1,
        shopperChoosesOption: true,
        variantId: null,
      },
      {
        id: "c",
        productId: "p3",
        productName: "Pen",
        quantity: 3,
        shopperChoosesOption: false,
        variantId: "v3",
      },
    ] as unknown as AdminKit["parts"];
    expect(draftsToItems(partsToDrafts(parts))).toEqual([
      { productId: "p1", quantity: 2 },
      { productId: "p2", quantity: 1, shopperChoosesOption: true },
      { productId: "p3", quantity: 3, variantId: "v3" },
    ]);
  });

  it("summarises parts for the list", () => {
    expect(
      partsSummary([
        { productName: "Notebook", quantity: 2 },
        { productName: "Bag", quantity: 1 },
      ]),
    ).toBe("Notebook × 2, Bag × 1");
  });
});

const input = (over: Partial<KitFormInput> = {}): KitFormInput => ({
  name: "Study kit",
  slug: "study-kit",
  price: 1500,
  rows: [row()],
  startsAt: null,
  endsAt: null,
  productHasOptions: () => false,
  ...over,
});

describe("validateKitForm", () => {
  it("accepts a valid kit with no dates", () => {
    expect(validateKitForm(input())).toBeNull();
  });
  it("checks name, address and price", () => {
    expect(validateKitForm(input({ name: " " }))).toMatch(/name/);
    expect(validateKitForm(input({ slug: "" }))).toMatch(/address/);
    expect(validateKitForm(input({ slug: "Bad Slug" }))).toMatch(/lowercase/);
    expect(validateKitForm(input({ price: 0 }))).toMatch(/price/);
    expect(validateKitForm(input({ price: NaN }))).toMatch(/price/);
  });
  it("needs 1 to 20 products", () => {
    expect(validateKitForm(input({ rows: [] }))).toMatch(/at least one/);
    const many = Array.from({ length: 21 }, (_, i) => row({ key: `k${i}`, productId: `p${i}` }));
    expect(validateKitForm(input({ rows: many }))).toMatch(/at most 20/);
  });
  it("checks quantities and a product listed twice", () => {
    expect(validateKitForm(input({ rows: [row({ quantity: "0" })] }))).toMatch(/quantity/);
    expect(validateKitForm(input({ rows: [row({ quantity: "1.5" })] }))).toMatch(/quantity/);
    expect(validateKitForm(input({ rows: [row({ quantity: "101" })] }))).toMatch(/quantity/);
    expect(validateKitForm(input({ rows: [row(), row({ key: "k2" })] }))).toMatch(/twice/);
  });
  it("makes a product with options fixed or chosen, and waits for options to load", () => {
    expect(validateKitForm(input({ productHasOptions: () => true }))).toMatch(/has options/);
    expect(
      validateKitForm(input({ rows: [row({ mode: "fixed" })], productHasOptions: () => true })),
    ).toMatch(/pick which option/);
    expect(
      validateKitForm(input({ rows: [row({ mode: "chosen" })], productHasOptions: () => true })),
    ).toBeNull();
    expect(validateKitForm(input({ productHasOptions: () => null }))).toMatch(/Still loading/);
  });
  it("checks the window and keeps it inside a campaign", () => {
    expect(
      validateKitForm(
        input({ startsAt: "2026-12-10T00:00:00.000Z", endsAt: "2026-12-09T00:00:00.000Z" }),
      ),
    ).toMatch(/after the start/);
    const campaign = {
      startsAt: "2026-12-01T00:00:00.000Z",
      endsAt: "2026-12-31T00:00:00.000Z",
      isActive: true,
    };
    expect(validateKitForm(input(), campaign)).toBeNull(); // no dates: takes the campaign's
    expect(validateKitForm(input({ startsAt: "2026-11-30T00:00:00.000Z" }), campaign)).toMatch(
      /before its campaign/,
    );
    expect(validateKitForm(input({ endsAt: "2027-01-02T00:00:00.000Z" }), campaign)).toMatch(
      /after its campaign/,
    );
    expect(validateKitForm(input(), { ...campaign, isActive: false })).toMatch(/switched off/);
  });
});

describe("savingText", () => {
  const money = (n: number) => `Rs. ${n}`;
  it("says nothing is saved when the API sends no saving", () => {
    expect(savingText(150, money)).toBe("shoppers save Rs. 150");
    expect(savingText(null, money)).toMatch(/no saving/);
    expect(savingText(0, money)).toMatch(/no saving/);
  });
});
