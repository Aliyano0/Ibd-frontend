import { describe, expect, it } from "vitest";
import {
  MAX_MANUAL_BADGES,
  productFlagsPayload,
  savedLocallyManufactured,
  toggleBadge,
  toggleItem,
  type ProductFlagsForm,
} from "@/lib/adminProductForm";

// Spec 059: the edit form must open with the saved flag, or the next save clears it.
describe("savedLocallyManufactured", () => {
  it("reads the field the API sends", () => {
    expect(savedLocallyManufactured({ locallyManufactured: true })).toBe(true);
    expect(savedLocallyManufactured({ locallyManufactured: false })).toBe(false);
  });

  it("still accepts the old name and defaults to false", () => {
    expect(
      savedLocallyManufactured({ isLocallyManufactured: true } as unknown as {
        locallyManufactured: boolean;
      }),
    ).toBe(true);
    expect(savedLocallyManufactured({} as { locallyManufactured: boolean })).toBe(false);
  });
});

// ── Spec 058 F6: the toggles and the flag mapping both product forms share ──────────────────────────────────

/** The badge rule as each product page wrote it inline before the move: the reference the shared one must match. */
const inlineToggleBadge = (current: string[], badge: string): string[] => {
  if (current.includes(badge)) return current.filter((b) => b !== badge);
  if (current.length >= 2) return current;
  return [...current, badge];
};

describe("toggleBadge (spec 058 F6)", () => {
  const all = ["SALE", "HOT", "NEW", "LIMITED"];
  const subsets = (items: string[]): string[][] =>
    items.reduce<string[][]>((acc, item) => acc.concat(acc.map((s) => [...s, item])), [[]]);

  it("allows two manual badges", () => {
    expect(MAX_MANUAL_BADGES).toBe(2);
  });

  it("picks, drops, and refuses a third", () => {
    expect(toggleBadge([], "HOT")).toEqual(["HOT"]);
    expect(toggleBadge(["HOT"], "NEW")).toEqual(["HOT", "NEW"]);
    expect(toggleBadge(["HOT", "NEW"], "HOT")).toEqual(["NEW"]);
    expect(toggleBadge(["HOT", "NEW"], "SALE")).toEqual(["HOT", "NEW"]);
  });

  it("hands back the very same list when a badge is refused, so a state update changes nothing", () => {
    const full = ["HOT", "NEW"];
    expect(toggleBadge(full, "SALE")).toBe(full);
  });

  it("gives the same answer as the rule the pages carried, for every list of up to two badges and every badge", () => {
    for (const current of subsets(all).filter((s) => s.length <= 2)) {
      for (const badge of all) {
        expect(toggleBadge(current, badge)).toEqual(inlineToggleBadge(current, badge));
      }
    }
  });

  it("does not change the list it was given", () => {
    const list = ["HOT"];
    toggleBadge(list, "NEW");
    toggleBadge(list, "HOT");
    expect(list).toEqual(["HOT"]);
  });
});

describe("toggleItem (spec 058 F6)", () => {
  it("adds an id that is missing and removes one that is there, keeping the order", () => {
    expect(toggleItem(["a", "b"], "c")).toEqual(["a", "b", "c"]);
    expect(toggleItem(["a", "b", "c"], "b")).toEqual(["a", "c"]);
    expect(toggleItem([], "a")).toEqual(["a"]);
  });

  it("does not change the list it was given", () => {
    const list = ["a"];
    toggleItem(list, "b");
    expect(list).toEqual(["a"]);
  });
});

describe("productFlagsPayload (spec 058 F6)", () => {
  const form: ProductFlagsForm = {
    badges: ["HOT"],
    inStock: false,
    isActive: true,
    isFeatured: true,
    isNewArrival: false,
    isLocallyManufactured: true,
    giftWrapAvailable: false,
  };

  it("names every flag the way the API does; the form's isLocallyManufactured is locallyManufactured", () => {
    expect(productFlagsPayload(form)).toEqual({
      badges: ["HOT"],
      inStock: false,
      isActive: true,
      isFeatured: true,
      isNewArrival: false,
      locallyManufactured: true,
      giftWrapAvailable: false,
    });
  });

  it("sends exactly these seven fields and nothing else", () => {
    expect(Object.keys(productFlagsPayload(form)).sort()).toEqual(
      [
        "badges",
        "giftWrapAvailable",
        "inStock",
        "isActive",
        "isFeatured",
        "isNewArrival",
        "locallyManufactured",
      ].sort(),
    );
  });

  it("keeps a locally made product locally made when the form is saved (spec 059 F-01)", () => {
    expect(productFlagsPayload({ ...form, isLocallyManufactured: true }).locallyManufactured).toBe(
      true,
    );
    expect(productFlagsPayload({ ...form, isLocallyManufactured: false }).locallyManufactured).toBe(
      false,
    );
  });
});
