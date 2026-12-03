/**
 * Spec 052 §3 — storefront form rules mirror backend 055 §5. Pure helpers, no rendering.
 */
import { describe, expect, it } from "vitest";
import {
  courierFormFromShipment,
  emptyCourierForm,
  hasAnyCourierField,
  isHttpsUrl,
  validateCourierFields,
} from "@/lib/courier";

describe("courier form validation", () => {
  it("trims values and sends only accepted characters", () => {
    const result = validateCourierFields({
      courierName: "  Speedy Courier  ",
      trackingNumber: " PK 123-456/7 ",
      trackingUrl: " https://example.com/t/1 ",
    });
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.value).toEqual({
        courierName: "Speedy Courier",
        trackingNumber: "PK 123-456/7",
        trackingUrl: "https://example.com/t/1",
      });
    }
  });

  it("omits an absent tracking link", () => {
    const result = validateCourierFields({
      ...emptyCourierForm(),
      courierName: "Speedy",
      trackingNumber: "PK-1",
    });
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.value).not.toHaveProperty("trackingUrl");
  });

  it("refuses empty or over-long names and unsafe tracking numbers", () => {
    expect(validateCourierFields({ ...emptyCourierForm(), courierName: "   " })).toMatchObject({
      valid: false,
      field: "courierName",
    });
    expect(
      validateCourierFields({ ...emptyCourierForm(), courierName: "x".repeat(61) }),
    ).toMatchObject({ valid: false, field: "courierName" });
    expect(
      validateCourierFields({
        ...emptyCourierForm(),
        courierName: "Speedy",
        trackingNumber: "<script>",
      }),
    ).toMatchObject({ valid: false, field: "trackingNumber" });
    expect(
      validateCourierFields({
        ...emptyCourierForm(),
        courierName: "Speedy",
        trackingNumber: "x".repeat(81),
      }),
    ).toMatchObject({ valid: false, field: "trackingNumber" });
  });

  it("refuses http, javascript, whitespace and over-long links", () => {
    for (const trackingUrl of [
      "http://example.com/t",
      "javascript:alert(1)",
      "https://example.com/ with space",
      `https://example.com/${"x".repeat(2048)}`,
    ]) {
      expect(
        validateCourierFields({
          ...emptyCourierForm(),
          courierName: "Speedy",
          trackingNumber: "PK-1",
          trackingUrl,
        }),
      ).toMatchObject({ valid: false, field: "trackingUrl" });
    }
  });

  it("recognises when the SHIPPED step touched any field", () => {
    expect(hasAnyCourierField(emptyCourierForm())).toBe(false);
    expect(hasAnyCourierField({ ...emptyCourierForm(), trackingUrl: " " })).toBe(false);
    expect(hasAnyCourierField({ ...emptyCourierForm(), courierName: "Speedy" })).toBe(true);
    expect(isHttpsUrl("https://example.com/t")).toBe(true);
    expect(isHttpsUrl(null)).toBe(false);
  });

  it("prefills from the shipment returned by the API", () => {
    expect(
      courierFormFromShipment({
        courierName: "Speedy",
        trackingNumber: "PK-1",
        trackingUrl: "https://example.com/t",
      }),
    ).toEqual({
      courierName: "Speedy",
      trackingNumber: "PK-1",
      trackingUrl: "https://example.com/t",
    });
    expect(courierFormFromShipment(null)).toEqual(emptyCourierForm());
  });
});
