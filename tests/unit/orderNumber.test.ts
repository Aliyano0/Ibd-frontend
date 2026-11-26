import { describe, it, expect } from "vitest";
import { humanOrderNumber } from "@/lib/orderNumber";

describe("humanOrderNumber", () => {
  it("shows the short number when there is one", () => {
    expect(
      humanOrderNumber({ displayNumber: "IBD-QK418", orderNumber: "cmuoxklji0002p6zpqjka76ee" }),
    ).toBe("IBD-QK418");
  });
  it("falls back to the long reference for orders without one", () => {
    expect(humanOrderNumber({ displayNumber: null, orderNumber: "cmux" })).toBe("cmux");
    expect(humanOrderNumber({ orderNumber: "cmux" })).toBe("cmux");
  });
  it("never throws on empty input", () => {
    expect(humanOrderNumber({})).toBe("");
  });
});
