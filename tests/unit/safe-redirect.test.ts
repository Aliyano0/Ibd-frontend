import { describe, expect, it } from "vitest";
import { safeCallbackPath } from "@/lib/safeRedirect";

// Spec 059: after sign-in the visitor may only be sent to a path on this site.
describe("safeCallbackPath", () => {
  it.each(["/", "/user/orders", "/checkout?step=2", "/product/dollar-my-pencil#reviews"])(
    "keeps %s",
    (p) => {
      expect(safeCallbackPath(p)).toBe(p);
    },
  );

  it.each([
    "https://evil.example.test/steal",
    "//evil.example.test/x",
    "/\\evil.example.test",
    "\\\\evil.example.test",
    "javascript:alert(1)",
    "/\t/evil.example.test",
    "http:/evil.example.test",
    "evil.example.test",
  ])("refuses %s", (p) => {
    expect(safeCallbackPath(p)).toBe("/");
  });

  it("uses the fallback for empty values", () => {
    expect(safeCallbackPath(null)).toBe("/");
    expect(safeCallbackPath("", "/user")).toBe("/user");
  });
});
