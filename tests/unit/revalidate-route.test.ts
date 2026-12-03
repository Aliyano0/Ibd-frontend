/**
 * Frontend spec 054 FE 2 — the signed route the backend calls when a timed sale starts or ends.
 * Only a signed, recent POST clears the catalogue cache; everything else is refused.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const revalidateTag = vi.fn();
vi.mock("next/cache", () => ({
  revalidateTag: (tag: string, profile: unknown) => revalidateTag(tag, profile),
  updateTag: vi.fn(),
}));

const { POST } = await import("@/app/api/revalidate-catalog/route");
const {
  MAX_REVALIDATE_AGE_MS,
  REVALIDATE_SIGNATURE_HEADER,
  REVALIDATE_TIMESTAMP_HEADER,
  signRevalidate,
  verifyRevalidate,
} = await import("@/lib/revalidate-signing");

const SECRET = "s".repeat(40);
const OTHER = "t".repeat(40);

const call = (headers: Record<string, string> = {}) =>
  POST(
    new Request("https://shop.example.test/api/revalidate-catalog", {
      method: "POST",
      headers,
      body: JSON.stringify({ tag: "catalog" }),
    }) as never,
  );
const signed = (secret = SECRET, at = Date.now()) => ({
  [REVALIDATE_TIMESTAMP_HEADER]: String(at),
  [REVALIDATE_SIGNATURE_HEADER]: signRevalidate(secret, String(at)),
});

describe("revalidate signing recipe", () => {
  it("matches the backend's recipe (shared test vector)", () => {
    // The same value is pinned in ibd-backend/tests/unit/storefront-revalidate.test.ts. Change both or neither.
    expect(signRevalidate(SECRET, "1700000000000")).toBe(
      "89237cbebf1ae94acc1bc36d829ffbabae6df53d60e27501a3f37b4add7adda6",
    );
  });

  it("refuses a stale or future timestamp and a wrong signature", () => {
    const now = 1_700_000_000_000;
    const ts = (ms: number) => String(now + ms);
    const ok = (t: string, secret = SECRET) =>
      verifyRevalidate({
        timestamp: t,
        signature: signRevalidate(secret, t),
        secrets: [SECRET],
        now,
      });
    expect(ok(ts(0))).toBe("ok");
    expect(ok(ts(-MAX_REVALIDATE_AGE_MS))).toBe("ok");
    expect(ok(ts(-MAX_REVALIDATE_AGE_MS - 1))).toBe("stale");
    expect(ok(ts(MAX_REVALIDATE_AGE_MS + 1))).toBe("stale");
    expect(ok(ts(0), OTHER)).toBe("bad-signature");
    expect(verifyRevalidate({ timestamp: "abc", signature: "00", secrets: [SECRET], now })).toBe(
      "stale",
    );
  });
});

describe("POST /api/revalidate-catalog", () => {
  beforeEach(() => {
    revalidateTag.mockClear();
    vi.stubEnv("STOREFRONT_REVALIDATE_SECRET", SECRET);
    vi.stubEnv("STOREFRONT_REVALIDATE_SECRET_PREVIOUS", "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("clears the catalog tag at once for a signed, recent call", async () => {
    const response = await call(signed());
    expect(response.status).toBe(200);
    expect(revalidateTag).toHaveBeenCalledWith("catalog", { expire: 0 });
  });

  it("refuses a call with no signature, a wrong one, or an old timestamp, and clears nothing", async () => {
    expect((await call()).status).toBe(401);
    expect((await call(signed(OTHER))).status).toBe(401);
    expect((await call(signed(SECRET, Date.now() - MAX_REVALIDATE_AGE_MS - 5_000))).status).toBe(
      401,
    );
    expect(
      (
        await call({
          [REVALIDATE_TIMESTAMP_HEADER]: String(Date.now()),
          [REVALIDATE_SIGNATURE_HEADER]: "zz",
        })
      ).status,
    ).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("accepts the previous secret during a rotation, and only then", async () => {
    vi.stubEnv("STOREFRONT_REVALIDATE_SECRET", OTHER);
    vi.stubEnv("STOREFRONT_REVALIDATE_SECRET_PREVIOUS", SECRET);
    expect((await call(signed(SECRET))).status).toBe(200);
    expect((await call(signed(OTHER))).status).toBe(200);
    vi.stubEnv("STOREFRONT_REVALIDATE_SECRET_PREVIOUS", "");
    expect((await call(signed(SECRET))).status).toBe(401);
  });

  it("does not exist (404) until a secret is configured, and ignores a too-short one", async () => {
    vi.stubEnv("STOREFRONT_REVALIDATE_SECRET", "");
    expect((await call(signed())).status).toBe(404);
    vi.stubEnv("STOREFRONT_REVALIDATE_SECRET", "short");
    expect((await call(signed("short"))).status).toBe(404);
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
