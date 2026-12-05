/**
 * Spec 047 — which cached storefront data a successful backend write clears.
 *
 * Product pages and catalogue reads are cached for a day; freshness depends entirely on every write
 * clearing the right tag. These cases pin the mapping and the "never break the write" rule.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const updateTag = vi.fn();
const revalidateTag = vi.fn();
vi.mock("next/cache", () => ({
  updateTag: (tag: string) => updateTag(tag),
  revalidateTag: (tag: string, profile: unknown) => revalidateTag(tag, profile),
}));

const { tagsForWrite, invalidateAfterWrite, cachedFetch, CACHE_TAGS } = await import("@/lib/cache");

describe("tagsForWrite", () => {
  it("clears nothing for reads", () => {
    expect(tagsForWrite("/products/slug/pen", "GET")).toEqual({ immediate: [], background: [] });
  });

  it.each([
    ["/admin/products/p1", "PUT"],
    ["/admin/products", "POST"],
    ["/admin/products/p1/stock", "PATCH"],
    ["/admin/products/p1/images", "POST"],
    ["/products/p1/default-variant", "PATCH"],
    ["/variants/v1", "DELETE"],
    ["/variant-images/i1", "PUT"],
    ["/images/i1", "PUT"], // the order of a product's pictures
    ["/admin/variants/v1/images", "POST"],
    ["/admin/reviews/r1/approve", "PATCH"],
  ])("an admin product write %s %s clears the catalog at once", (endpoint, method) => {
    expect(tagsForWrite(endpoint, method)).toEqual({
      immediate: [CACHE_TAGS.catalog],
      background: [],
    });
  });

  it("a category write clears categories and the catalog at once", () => {
    for (const endpoint of [
      "/categories",
      "/categories/c1",
      "/categories/reorder",
      "/admin/categories/c1",
    ]) {
      expect(tagsForWrite(endpoint, "PUT").immediate).toEqual([
        CACHE_TAGS.categories,
        CACHE_TAGS.catalog,
      ]);
    }
  });

  it("shipping and feature writes clear their own tags", () => {
    expect(tagsForWrite("/shipping-methods/admin/s1", "PUT").immediate).toEqual([
      CACHE_TAGS.shipping,
    ]);
    expect(tagsForWrite("/admin/features/gift-wrap", "PATCH").immediate).toEqual([
      CACHE_TAGS.storeSettings,
    ]);
  });

  it("a sale or campaign write clears the catalog at once (the price on pages changed)", () => {
    for (const [endpoint, method] of [
      ["/admin/sales", "POST"],
      ["/admin/sales/preview", "POST"],
      ["/admin/sales/s1", "PUT"],
      ["/admin/sales/s1/switch", "PATCH"],
      ["/admin/sales/s1", "DELETE"],
      ["/admin/sales/s1/copy", "POST"],
      ["/admin/campaigns", "POST"],
      ["/admin/campaigns/c1", "PUT"],
      ["/admin/campaigns/c1/switch", "PATCH"],
      ["/admin/campaigns/c1/copy", "POST"],
      ["/admin/quantity-deals", "POST"],
      ["/admin/quantity-deals/preview", "POST"],
      ["/admin/quantity-deals/q1", "PUT"],
      ["/admin/quantity-deals/q1/switch", "PATCH"],
      ["/admin/quantity-deals/q1", "DELETE"],
      ["/admin/quantity-deals/q1/copy", "POST"],
      ["/admin/spend-deals", "POST"],
      ["/admin/spend-deals/s1", "PUT"],
      ["/admin/spend-deals/s1/switch", "PATCH"],
      ["/admin/spend-deals/s1", "DELETE"],
      ["/admin/spend-deals/s1/copy", "POST"],
      ["/admin/kits", "POST"],
      ["/admin/kits/preview", "POST"],
      ["/admin/kits/k1", "PUT"],
      ["/admin/kits/k1/switch", "PATCH"],
      ["/admin/kits/k1", "DELETE"],
      ["/admin/kits/k1/copy", "POST"],
    ]) {
      expect(tagsForWrite(endpoint, method)).toEqual({
        immediate: [CACHE_TAGS.catalog],
        background: [],
      });
    }
  });

  it("switching a deal type clears settings and the catalog; other switches only settings", () => {
    for (const feature of ["timedSales", "kits", "quantityDeals", "spendAndSave"]) {
      expect(tagsForWrite(`/admin/features/${feature}`, "PATCH").immediate).toEqual([
        CACHE_TAGS.storeSettings,
        CACHE_TAGS.catalog,
      ]);
    }
    expect(tagsForWrite("/admin/features/giftWrap", "PATCH").immediate).toEqual([
      CACHE_TAGS.storeSettings,
    ]);
  });

  it("orders refresh the stock tag in the background, never the catalog", () => {
    for (const [endpoint, method] of [
      ["/orders", "POST"],
      ["/orders/o1/cancel", "POST"],
      ["/admin/orders/o1/status", "PUT"],
      ["/admin/orders/o1/payment-status", "PUT"],
      ["/admin/orders", "POST"],
    ]) {
      expect(tagsForWrite(endpoint, method)).toEqual({
        immediate: [],
        background: [CACHE_TAGS.stock],
      });
    }
  });

  it.each([
    ["/auth/register", "POST"],
    ["/cart/items", "POST"],
    ["/users/me/wishlist", "POST"],
    ["/orders/draft", "POST"],
    ["/orders/track", "POST"],
    ["/orders/o1/receipt", "POST"],
    ["/inquiries", "POST"],
    ["/admin/promo-codes", "POST"],
    ["/payments/xpay/intent", "POST"],
  ])("a write that changes no catalogue data (%s) clears nothing", (endpoint, method) => {
    expect(tagsForWrite(endpoint, method)).toEqual({ immediate: [], background: [] });
  });

  it("ignores the query string and matches whole path segments", () => {
    expect(tagsForWrite("/admin/products/p1?force=1", "PUT").immediate).toEqual([
      CACHE_TAGS.catalog,
    ]);
    expect(tagsForWrite("/productsx", "POST").immediate).toEqual([]);
  });
});

describe("invalidateAfterWrite", () => {
  beforeEach(() => {
    updateTag.mockReset();
    revalidateTag.mockReset();
  });

  it("uses updateTag for admin edits", () => {
    invalidateAfterWrite("/admin/products/p1", "PUT");
    expect(updateTag).toHaveBeenCalledWith("catalog");
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("uses revalidateTag(…, 'max') for orders", () => {
    invalidateAfterWrite("/orders", "POST");
    expect(revalidateTag).toHaveBeenCalledWith("stock", "max");
    expect(revalidateTag).not.toHaveBeenCalledWith("catalog", "max");
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("falls back to an expire-now revalidateTag outside a Server Action", () => {
    updateTag.mockImplementation(() => {
      throw new Error("updateTag can only be called from within a Server Action");
    });
    invalidateAfterWrite("/admin/features/gift-wrap", "PATCH");
    expect(revalidateTag).toHaveBeenCalledWith("store-settings", { expire: 0 });
  });

  it("never throws, so a successful write is never reported as a failure", () => {
    updateTag.mockImplementation(() => {
      throw new Error("boom");
    });
    revalidateTag.mockImplementation(() => {
      throw new Error("boom");
    });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => invalidateAfterWrite("/admin/products/p1", "PUT")).not.toThrow();
    spy.mockRestore();
  });
});

describe("cachedFetch", () => {
  // An order refreshes `stock` only, so a catalogue read without it would keep an old stock figure for a day.
  it("tags every catalogue read with stock as well", () => {
    expect(cachedFetch([CACHE_TAGS.catalog]).next.tags).toEqual(["catalog", "stock"]);
    expect(cachedFetch([CACHE_TAGS.catalog, CACHE_TAGS.categories]).next.tags).toEqual([
      "catalog",
      "categories",
      "stock",
    ]);
  });

  it("leaves other reads alone", () => {
    expect(cachedFetch([CACHE_TAGS.shipping]).next.tags).toEqual(["shipping"]);
    expect(cachedFetch([CACHE_TAGS.categories], false).next.tags).toEqual(["categories"]);
  });
});
