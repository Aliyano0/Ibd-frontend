/** Spec 053 §3 — private review tokens must not reach Sentry URLs. */
import { describe, expect, it } from "vitest";
import { scrubReviewToken } from "@/lib/sentryPrivacy";

describe("scrubReviewToken", () => {
  it("redacts the token path segment in request URLs and transactions", () => {
    const event = scrubReviewToken({
      request: { url: "https://iqbalbookdepot.com/review/abcDEF-_123?x=1" },
      transaction: "/review/abcDEF-_123",
    });
    expect(event.request?.url).toBe("https://iqbalbookdepot.com/review/[token]?x=1");
    expect(event.transaction).toBe("/review/[token]");
  });

  it("leaves other URLs untouched", () => {
    const event = scrubReviewToken({ request: { url: "https://iqbalbookdepot.com/products" } });
    expect(event.request?.url).toBe("https://iqbalbookdepot.com/products");
  });
});
