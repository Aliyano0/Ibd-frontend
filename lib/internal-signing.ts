/**
 * Signs the storefront's calls to the backend API (frontend spec 048; the backend half is backend spec 051).
 *
 * The canonical string is shared with the backend verifier (ibd-backend/src/utils/internal-signing.ts) and both pass
 * the vectors in tests/fixtures/internal-signing-vectors.json. Change them together.
 *
 * Server only: it reads `INTERNAL_API_HMAC_SECRET`. That name has no `NEXT_PUBLIC_` prefix, so Next never puts its
 * value in a browser bundle.
 */
import { createHash, createHmac } from "node:crypto";

export const SIGNATURE_HEADER = "X-Internal-Signature";
export const TIMESTAMP_HEADER = "X-Internal-Timestamp";
export const CALLER_HEADER = "X-Internal-Caller";
export const CLIENT_IP_HEADER = "X-Internal-Client-IP";
export const CLIENT_UA_HEADER = "X-Internal-Client-UA";
export const REQUEST_ID_HEADER = "X-Internal-Request-ID";

export const VISITOR_CALLER = "visitor";
export const SERVICE_CALLER = "service:web";

/** The backend cuts the user agent to this length before verifying, so the signer must cut to it too. */
export const MAX_USER_AGENT_LENGTH = 256;

/**
 * Public reads signed as `service:web` with a static signature. Keep in step with SERVICE_GET_PREFIXES in the
 * backend's internal-signature middleware.
 */
export const SERVICE_GET_PREFIXES = [
  "/products",
  "/categories",
  "/brands",
  "/shipping-methods",
  "/store-settings",
  "/variants",
  "/payments/xpay/config",
  "/campaigns",
  "/kits",
] as const;

const SERVICE_DENIED_PREFIXES = ["/shipping-methods/admin"] as const;

export interface CanonicalInput {
  timestamp: string;
  method: string;
  pathWithQuery: string;
  caller: string;
  clientIp: string;
  userAgent: string;
  requestId: string;
  body: string;
}

export function canonicalString(input: CanonicalInput): string {
  return [
    input.timestamp,
    input.method.toUpperCase(),
    input.pathWithQuery,
    input.caller,
    input.clientIp,
    input.userAgent,
    input.requestId,
    createHash("sha256").update(input.body).digest("hex"),
  ].join("\n");
}

export function sign(secret: string, canonical: string): string {
  return createHmac("sha256", secret).update(canonical).digest("hex");
}

const matches = (path: string, prefix: string): boolean =>
  path === prefix || path.startsWith(`${prefix}/`);

/** True when a request is a public read that must be signed without a timestamp. `relPath` excludes the API prefix. */
export function isServiceRead(method: string, relPath: string, hasAuthorization: boolean): boolean {
  if (hasAuthorization) return false;
  const verb = method.toUpperCase();
  if (verb !== "GET" && verb !== "HEAD") return false;
  return (
    SERVICE_GET_PREFIXES.some((p) => matches(relPath, p)) &&
    !SERVICE_DENIED_PREFIXES.some((p) => matches(relPath, p))
  );
}

/**
 * The headers of a cached public read. **No timestamp and nothing per-request**: Next puts every header into its
 * fetch cache key, so anything that changed between calls would make every cached catalogue read a miss.
 */
export function staticReadHeaders(
  secret: string,
  method: string,
  pathWithQuery: string,
): Record<string, string> {
  const signature = sign(
    secret,
    canonicalString({
      timestamp: "",
      method,
      pathWithQuery,
      caller: SERVICE_CALLER,
      clientIp: "",
      userAgent: "",
      requestId: "",
      body: "",
    }),
  );
  return { [CALLER_HEADER]: SERVICE_CALLER, [SIGNATURE_HEADER]: signature };
}

export interface Visitor {
  ip: string;
  userAgent: string;
  requestId: string;
}

/** The headers of a timestamped call: for a visitor, or (with `visitor` null) for the storefront itself. */
export function timestampedHeaders(
  secret: string,
  call: { method: string; pathWithQuery: string; body: string; nowSec: number },
  visitor: Visitor | null,
): Record<string, string> {
  const caller = visitor ? VISITOR_CALLER : SERVICE_CALLER;
  const timestamp = String(call.nowSec);
  const clientIp = visitor?.ip ?? "";
  const userAgent = (visitor?.userAgent ?? "").slice(0, MAX_USER_AGENT_LENGTH);
  const requestId = visitor?.requestId ?? "";
  const signature = sign(
    secret,
    canonicalString({ ...call, timestamp, caller, clientIp, userAgent, requestId }),
  );
  return {
    [CALLER_HEADER]: caller,
    [TIMESTAMP_HEADER]: timestamp,
    [REQUEST_ID_HEADER]: requestId,
    [SIGNATURE_HEADER]: signature,
    ...(visitor ? { [CLIENT_IP_HEADER]: clientIp, [CLIENT_UA_HEADER]: userAgent } : {}),
  };
}

/** Keeps printable ASCII only: a header value outside it would be rejected or re-encoded on the way. */
const headerSafe = (value: string): string => value.replace(/[^\x20-\x7e]/g, "").trim();

/**
 * The visitor's address and browser, from the incoming request's headers. On Vercel these address headers are set by
 * the platform, which overwrites anything the visitor sent. Elsewhere (a developer's machine) the address falls back
 * to loopback, which the backend accepts only outside production.
 */
export function visitorFromHeaders(incoming: { get(name: string): string | null }): Visitor {
  const ip =
    incoming.get("x-vercel-forwarded-for") ??
    incoming.get("x-real-ip") ??
    incoming.get("x-forwarded-for") ??
    "";
  return {
    ip: headerSafe(ip.split(",")[0] ?? "") || "127.0.0.1",
    userAgent: headerSafe((incoming.get("user-agent") ?? "").slice(0, MAX_USER_AGENT_LENGTH)),
    // Stable for the whole incoming request, so Next can still deduplicate identical reads inside one render.
    requestId: headerSafe(incoming.get("x-vercel-id") ?? "").slice(0, 128),
  };
}
