/**
 * One idempotency key per distinct checkout attempt (frontend spec 050 §3,
 * backend spec 053 §5).
 *
 * The key must survive a retry and a page reload, but it must NOT survive a change
 * to the order: a different cart, address or payment method is a different
 * attempt and needs a new key. The fingerprint of the request body is what draws
 * that line, so the helpers live here (not inside the checkout hook) and can be
 * unit-tested without a browser.
 */

export const IDEMPOTENCY_STORAGE_KEY = "ibd-checkout-idempotency";

/** JSON with sorted keys, so the same order fingerprints the same every time. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, item]) => item !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
}

/** Fingerprint of the order payload; identical contents produce identical strings. */
export function checkoutFingerprint(orderData: unknown): string {
  return stableStringify(orderData);
}

/** Session storage when available, or null in a server render / private mode. */
function defaultStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

type IdempotencyOptions = {
  storage?: Storage | null;
  createKey?: () => string;
};

/**
 * Reuse the stored key while the order is unchanged; otherwise make (and store) a
 * new one. With no storage the key still protects this submission, it just cannot
 * be reused after a reload.
 */
export function getOrCreateIdempotencyKey(
  fingerprint: string,
  options: IdempotencyOptions = {},
): string {
  const storage = options.storage === undefined ? defaultStorage() : options.storage;
  const createKey = options.createKey ?? (() => crypto.randomUUID());

  if (storage) {
    try {
      const raw = storage.getItem(IDEMPOTENCY_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { fingerprint?: string; key?: string };
        if (saved.fingerprint === fingerprint && typeof saved.key === "string" && saved.key) {
          return saved.key;
        }
      }
    } catch {
      // Corrupted entry: fall through and replace it.
    }
  }

  const key = createKey();
  if (storage) {
    try {
      storage.setItem(IDEMPOTENCY_STORAGE_KEY, JSON.stringify({ fingerprint, key }));
    } catch {
      // Storage unavailable — the key still protects this submission.
    }
  }
  return key;
}

/** A placed order ends the attempt, so the next checkout starts with a new key. */
export function clearIdempotencyKey(storage: Storage | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(IDEMPOTENCY_STORAGE_KEY);
  } catch {
    // Nothing to do.
  }
}
