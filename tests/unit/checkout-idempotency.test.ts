/**
 * Frontend spec 050 §3 — the idempotency key rules.
 *
 * The key must be stable for one attempt (including across a reload) and must
 * change whenever the order contents change. These tests pin that, without
 * rendering the checkout hook.
 */
import { describe, it, expect, beforeEach } from "vitest";
import {
  IDEMPOTENCY_STORAGE_KEY,
  checkoutFingerprint,
  clearIdempotencyKey,
  getOrCreateIdempotencyKey,
  stableStringify,
} from "@/lib/checkout-idempotency";

const order = (overrides: Record<string, unknown> = {}) => ({
  shippingAddress: { city: "Lahore", addressLine1: "7 Retry Lane" },
  paymentMethod: "COD",
  items: [{ productId: "p1", quantity: 1 }],
  ...overrides,
});

describe("checkout idempotency key", () => {
  let storage: Storage;
  let counter: number;
  const createKey = () => `key-${++counter}`;

  beforeEach(() => {
    window.sessionStorage.clear();
    storage = window.sessionStorage;
    counter = 0;
  });

  it("reuses the same key for the same order contents", () => {
    const fingerprint = checkoutFingerprint(order());
    const first = getOrCreateIdempotencyKey(fingerprint, { storage, createKey });
    const second = getOrCreateIdempotencyKey(fingerprint, { storage, createKey });
    expect(second).toBe(first);
  });

  it("keeps the key through a reload (a fresh call reads session storage)", () => {
    const fingerprint = checkoutFingerprint(order());
    const first = getOrCreateIdempotencyKey(fingerprint, { storage, createKey });
    const afterReload = getOrCreateIdempotencyKey(fingerprint, { storage, createKey });
    expect(afterReload).toBe(first);
    expect(JSON.parse(storage.getItem(IDEMPOTENCY_STORAGE_KEY)!).key).toBe(first);
  });

  it("makes a new key when the order changes", () => {
    const first = getOrCreateIdempotencyKey(checkoutFingerprint(order()), {
      storage,
      createKey,
    });
    const changed = getOrCreateIdempotencyKey(
      checkoutFingerprint(order({ paymentMethod: "XPAY_ONLINE" })),
      { storage, createKey },
    );
    expect(changed).not.toBe(first);
  });

  it("makes a new key after a placed order clears the attempt", () => {
    const fingerprint = checkoutFingerprint(order());
    const first = getOrCreateIdempotencyKey(fingerprint, { storage, createKey });
    clearIdempotencyKey(storage);
    const next = getOrCreateIdempotencyKey(fingerprint, { storage, createKey });
    expect(next).not.toBe(first);
  });

  it("never stores a guest's new password, and another password is another attempt (spec 072 §4.7)", () => {
    const attempt = (password: string) =>
      getOrCreateIdempotencyKey(checkoutFingerprint(order({ createAccount: true, password })), {
        storage,
        createKey,
        secret: password,
      });
    const first = attempt("FreshPass1!");
    expect(JSON.stringify({ ...storage })).not.toContain("FreshPass1!");
    expect(attempt("FreshPass1!")).toBe(first);
    expect(attempt("OtherPass2!")).not.toBe(first);
  });

  it("ignores a corrupted stored entry", () => {
    storage.setItem(IDEMPOTENCY_STORAGE_KEY, "not json");
    const key = getOrCreateIdempotencyKey(checkoutFingerprint(order()), { storage, createKey });
    expect(key).toBe("key-1");
  });

  it("still returns a key when storage is unavailable", () => {
    const key = getOrCreateIdempotencyKey(checkoutFingerprint(order()), {
      storage: null,
      createKey,
    });
    expect(key).toBe("key-1");
  });
});

describe("stableStringify", () => {
  it("gives the same string regardless of key order", () => {
    expect(stableStringify({ a: 1, b: 2 })).toBe(stableStringify({ b: 2, a: 1 }));
  });

  it("keeps array order, because item order is part of the order", () => {
    expect(stableStringify([1, 2])).not.toBe(stableStringify([2, 1]));
  });

  it("drops undefined values, as JSON does", () => {
    expect(stableStringify({ a: 1, b: undefined })).toBe(stableStringify({ a: 1 }));
  });
});
