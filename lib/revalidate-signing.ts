import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * The signed call the backend makes when a timed sale starts or ends (backend spec 057 §7.3). Such a change causes no
 * write, so nothing else would clear the storefront's 24-hour catalogue cache.
 *
 * Same recipe as the backend (ibd-backend/src/utils/storefront-revalidate.ts); change both together. The shared
 * test vector is pinned in tests/unit/revalidate-route.test.ts here and in the backend's storefront-revalidate test.
 *
 *   signature = HMAC-SHA256(secret, `${timestamp}.POST.${path}`), hex, timestamp in milliseconds
 *
 * Server only: it reads `STOREFRONT_REVALIDATE_SECRET` (own secret, 32+ characters, no `NEXT_PUBLIC_` prefix).
 * `STOREFRONT_REVALIDATE_SECRET_PREVIOUS` is accepted during a rotation.
 */
export const REVALIDATE_PATH = "/api/revalidate-catalog";
export const REVALIDATE_TIMESTAMP_HEADER = "x-revalidate-timestamp";
export const REVALIDATE_SIGNATURE_HEADER = "x-revalidate-signature";
/** A call older (or further in the future) than this is refused, so a captured call cannot be replayed later. */
export const MAX_REVALIDATE_AGE_MS = 5 * 60 * 1000;
const MIN_SECRET_LENGTH = 32;

export const signRevalidate = (secret: string, timestamp: string, path = REVALIDATE_PATH): string =>
  createHmac("sha256", secret).update(`${timestamp}.POST.${path}`).digest("hex");

/** The usable secrets, current first. A secret that is too short is ignored, never used to verify. */
export function revalidateSecrets(env: NodeJS.ProcessEnv = process.env): string[] {
  return [env.STOREFRONT_REVALIDATE_SECRET, env.STOREFRONT_REVALIDATE_SECRET_PREVIOUS]
    .map((value) => value?.trim() ?? "")
    .filter((value) => value.length >= MIN_SECRET_LENGTH);
}

export type RevalidateVerdict = "ok" | "unconfigured" | "missing" | "stale" | "bad-signature";

export function verifyRevalidate(input: {
  timestamp: string | null;
  signature: string | null;
  secrets: string[];
  now?: number;
}): RevalidateVerdict {
  if (input.secrets.length === 0) return "unconfigured";
  if (!input.timestamp || !input.signature) return "missing";
  const sent = Number(input.timestamp);
  const now = input.now ?? Date.now();
  if (!Number.isFinite(sent) || Math.abs(now - sent) > MAX_REVALIDATE_AGE_MS) return "stale";

  const given = Buffer.from(input.signature, "hex");
  const accepted = input.secrets.some((secret) => {
    const expected = Buffer.from(signRevalidate(secret, input.timestamp as string), "hex");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
  return accepted ? "ok" : "bad-signature";
}
