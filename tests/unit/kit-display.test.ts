import { describe, it, expect } from "vitest";
import {
  kitBuyState,
  kitContentsText,
  kitEndsLabel,
  kitsForCampaign,
  liveKits,
  kitPath,
} from "@/lib/kitDisplay";
import type { PublicKit } from "@/types/kits";

const kit = (over: Partial<PublicKit> = {}): PublicKit =>
  ({
    id: "k1",
    name: "Kit",
    slug: "kit",
    images: [],
    price: 1000,
    endsAt: null,
    campaignSlug: null,
    available: true,
    availableQuantity: 4,
    saving: null,
    singleUnitTotal: 1000,
    parts: [
      { productName: "Notebook", quantity: 2 },
      { productName: "Pen", quantity: 1 },
    ],
    ...over,
  }) as PublicKit;

const NOW = new Date("2026-04-10T08:00:00Z").getTime();

describe("kit display rules", () => {
  it("allows buying up to the stock, never above the per-line limit", () => {
    expect(kitBuyState(kit(), NOW)).toEqual({ kind: "ready", max: 4 });
    expect(kitBuyState(kit({ availableQuantity: 50 }), NOW)).toEqual({ kind: "ready", max: 10 });
  });

  it("is unavailable when a part is off or out of stock, even if the quantity says otherwise", () => {
    expect(kitBuyState(kit({ available: false }), NOW).kind).toBe("unavailable");
    expect(kitBuyState(kit({ availableQuantity: 0 }), NOW).kind).toBe("unavailable");
  });

  it("is ended by the browser clock once the end has passed, but not while the time is unknown", () => {
    const ending = kit({ endsAt: "2026-04-10T07:00:00.000Z" });
    expect(kitBuyState(ending, NOW).kind).toBe("ended");
    expect(kitBuyState(ending, null).kind).toBe("ready");
  });

  it("drops an ended kit from the list", () => {
    const kits = [kit(), kit({ id: "k2", endsAt: "2026-04-10T07:00:00.000Z" })];
    expect(liveKits(kits, NOW).map((k) => k.id)).toEqual(["k1"]);
    expect(liveKits(kits, null)).toHaveLength(2);
  });

  it("words the contents, the end and the address", () => {
    expect(kitContentsText(kit())).toBe("Notebook × 2, Pen × 1");
    expect(kitEndsLabel(kit({ endsAt: "2026-04-15T19:00:00.000Z" }), NOW)).toBe("Ends 15 April");
    expect(kitEndsLabel(kit(), NOW)).toBeNull();
    expect(kitPath("study-starter")).toBe("/kits/study-starter");
  });

  it("keeps only the kits of one campaign page (FE 5c)", () => {
    const kits = [
      kit({ id: "a", campaignSlug: "back-to-school" }),
      kit({ id: "b", campaignSlug: "eid" }),
      kit({ id: "c", campaignSlug: null }),
    ];
    expect(kitsForCampaign(kits, "back-to-school").map((k) => k.id)).toEqual(["a"]);
    expect(kitsForCampaign(kits, "none")).toEqual([]);
  });
});
