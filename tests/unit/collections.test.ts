import { describe, it, expect } from "vitest";
import { categoryPath, displayCategoryName } from "@/lib/collections";

describe("categoryPath", () => {
  it("builds the lower-case canonical URL that proxy.ts, the sitemap and canonical tags use", () => {
    expect(categoryPath("Office Supplies")).toBe("/products?category=office%20supplies");
    expect(categoryPath("Notebooks & Registers")).toBe(
      "/products?category=notebooks%20%26%20registers",
    );
  });

  it("is idempotent and trims", () => {
    expect(categoryPath("  office supplies ")).toBe("/products?category=office%20supplies");
    expect(categoryPath("OFFICE SUPPLIES")).toBe(categoryPath("office supplies"));
  });
});

describe("displayCategoryName", () => {
  const tree = [
    {
      name: "Office Supplies",
      slug: "office-supplies",
      children: [{ name: "Staplers & Punches", slug: "staplers-punches" }],
    },
  ];

  it("restores the real name from a lower-case URL value", () => {
    expect(displayCategoryName("office supplies", tree)).toBe("Office Supplies");
    expect(displayCategoryName("staplers & punches", tree)).toBe("Staplers & Punches");
    expect(displayCategoryName("office-supplies", tree)).toBe("Office Supplies");
  });

  it("falls back to Title Case for an unknown category", () => {
    expect(displayCategoryName("mystery box", tree)).toBe("Mystery Box");
  });
});

import { formatRs } from "@/lib/shipping";

describe("formatRs", () => {
  it("writes whole rupees with thousands separators", () => {
    expect(formatRs(950)).toBe("Rs. 950");
    expect(formatRs(1500)).toBe("Rs. 1,500");
    expect(formatRs(1200000)).toBe("Rs. 1,200,000");
  });
  it("accepts the strings the API returns and drops a .00", () => {
    expect(formatRs("950.00")).toBe("Rs. 950");
    expect(formatRs("1500")).toBe("Rs. 1,500");
  });
  it("keeps real paisa", () => {
    expect(formatRs(99.5)).toBe("Rs. 99.50");
  });
  it("never prints NaN", () => {
    expect(formatRs(undefined)).toBe("Rs. 0");
    expect(formatRs("abc")).toBe("Rs. 0");
  });
});
