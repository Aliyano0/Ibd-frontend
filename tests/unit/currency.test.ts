import { describe, expect, it } from "vitest";
import { formatNumber, formatPrice, PRICE_LOCALE } from "@/lib/currency";
import { formatRs } from "@/lib/shipping";

describe("formatPrice (lib/currency.ts)", () => {
  it("writes whole rupees without decimals", () => {
    expect(formatPrice(0)).toBe("Rs. 0");
    expect(formatPrice(950)).toBe("Rs. 950");
    expect(formatPrice(1500)).toBe("Rs. 1,500");
  });

  it("groups in thousands (international), not lakhs", () => {
    expect(formatPrice(49999)).toBe("Rs. 49,999");
    expect(formatPrice(100000)).toBe("Rs. 100,000");
    expect(formatPrice(1234567)).toBe("Rs. 1,234,567");
    expect(formatPrice(12345678)).toBe("Rs. 12,345,678");
  });

  it("shows paisa, always two digits, only when present", () => {
    expect(formatPrice(99.5)).toBe("Rs. 99.50");
    expect(formatPrice(1234.05)).toBe("Rs. 1,234.05");
    expect(formatPrice("950.00")).toBe("Rs. 950");
    expect(formatPrice("1250.10")).toBe("Rs. 1,250.10");
  });

  it("rounds to paisa before choosing the shape", () => {
    expect(formatPrice(99.999)).toBe("Rs. 100");
    expect(formatPrice(0.004)).toBe("Rs. 0");
    expect(formatPrice(-0.004)).toBe("Rs. 0");
  });

  it("marks negatives", () => {
    expect(formatPrice(-500)).toBe("-Rs. 500");
    expect(formatPrice(-1234.5)).toBe("-Rs. 1,234.50");
  });

  it("falls back to Rs. 0 for missing or non-numeric input", () => {
    expect(formatPrice(null)).toBe("Rs. 0");
    expect(formatPrice(undefined)).toBe("Rs. 0");
    expect(formatPrice("")).toBe("Rs. 0");
    expect(formatPrice("abc")).toBe("Rs. 0");
    expect(formatPrice(Number.NaN)).toBe("Rs. 0");
    expect(formatPrice(Number.POSITIVE_INFINITY)).toBe("Rs. 0");
  });

  it("formatNumber is the same number without prefix or sign", () => {
    expect(formatNumber(1234567)).toBe("1,234,567");
    expect(formatNumber(-99.5)).toBe("99.50");
    expect(formatNumber(null)).toBe("0");
  });

  it("formatRs is the same function under its older name", () => {
    expect(formatRs(1200000)).toBe(formatPrice(1200000));
  });

  it("pins its locale, so the server and the browser cannot disagree", () => {
    expect(PRICE_LOCALE).toBe("en-PK");
  });
});
