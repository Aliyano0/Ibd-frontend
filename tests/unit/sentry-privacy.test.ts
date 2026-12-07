/** Spec 053 §3 — private review tokens must not reach Sentry URLs. */
import { describe, expect, it } from "vitest";
import {
  scrubReviewToken,
  scrubReviewTokenFromEnvelope,
  scrubReviewTokenFromSpan,
} from "@/lib/sentryPrivacy";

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

/**
 * Sentry 11 streams spans and produces no transaction events, so `beforeSendTransaction` never runs. Spans carry the
 * request URL in their name and in attributes (`url.full`, `url.path`, `http.target`, …): scan them all.
 */
describe("scrubReviewTokenFromSpan", () => {
  const span = (over: Record<string, unknown> = {}) => ({
    name: "GET /review/abcDEF-_123",
    is_segment: true,
    attributes: {
      "url.full": "https://iqbalbookdepot.com/review/abcDEF-_123?x=1",
      "url.path": "/review/abcDEF-_123",
      "http.route": "/review/[token]",
      "http.response.status_code": 200,
      "sentry.source": "url",
    } as Record<string, unknown>,
    ...over,
  });

  it("redacts the token in the span name and in every string attribute", () => {
    const out = scrubReviewTokenFromSpan(span());
    expect(out.name).toBe("GET /review/[token]");
    expect(out.attributes["url.full"]).toBe("https://iqbalbookdepot.com/review/[token]?x=1");
    expect(out.attributes["url.path"]).toBe("/review/[token]");
  });

  it("leaves other attributes, numbers and the route pattern as they were", () => {
    const out = scrubReviewTokenFromSpan(span());
    expect(out.attributes["http.route"]).toBe("/review/[token]");
    expect(out.attributes["http.response.status_code"]).toBe(200);
    expect(out.attributes["sentry.source"]).toBe("url");
  });

  it("reads attributes given as { value } objects, and several tokens in one string", () => {
    const out = scrubReviewTokenFromSpan(
      span({
        attributes: {
          "http.url": { value: "https://x.test/review/aaa111", type: "string" },
          "http.referrer": "https://x.test/review/aaa111 then https://x.test/review/bbb222",
        },
      }),
    );
    expect((out.attributes["http.url"] as { value: string }).value).toBe(
      "https://x.test/review/[token]",
    );
    expect(out.attributes["http.referrer"]).toBe(
      "https://x.test/review/[token] then https://x.test/review/[token]",
    );
  });

  it("leaves a span for another page untouched and never drops a span", () => {
    const plain = {
      name: "GET /products",
      is_segment: true,
      attributes: { "url.path": "/products" },
    };
    const out = scrubReviewTokenFromSpan(plain);
    expect(out).toEqual({
      name: "GET /products",
      is_segment: true,
      attributes: { "url.path": "/products" },
    });
  });

  it("copes with a span that has no attributes", () => {
    const out = scrubReviewTokenFromSpan({ name: "GET /review/zzz999" } as { name: string });
    expect(out.name).toBe("GET /review/[token]");
  });
});

describe("scrubReviewTokenFromEnvelope", () => {
  it("redacts the request name in the trace header, in place", () => {
    const envelope = [
      {
        event_id: "e",
        trace: { trace_id: "t", transaction: "GET /review/abcDEF-_123", environment: "production" },
      },
      [[{ type: "span" }, { items: [] }]],
    ];
    scrubReviewTokenFromEnvelope(envelope);
    expect(envelope[0]).toEqual({
      event_id: "e",
      trace: { trace_id: "t", transaction: "GET /review/[token]", environment: "production" },
    });
  });

  it("leaves an envelope without a trace header, or about another page, alone", () => {
    const plain = [{ event_id: "e" }, []];
    scrubReviewTokenFromEnvelope(plain);
    expect(plain).toEqual([{ event_id: "e" }, []]);
    const other = [{ trace: { transaction: "GET /products" } }, []];
    scrubReviewTokenFromEnvelope(other);
    expect(other[0]).toEqual({ trace: { transaction: "GET /products" } });
  });

  it("does not throw on shapes it does not know", () => {
    expect(() => scrubReviewTokenFromEnvelope(null)).not.toThrow();
    expect(() => scrubReviewTokenFromEnvelope([null, []])).not.toThrow();
    expect(() => scrubReviewTokenFromEnvelope("text")).not.toThrow();
  });
});
