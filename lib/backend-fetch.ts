/**
 * The one way the storefront calls the backend API (frontend spec 048). It is `fetch` plus the internal signature.
 *
 * Every backend call must go through it (tests/unit/backend-fetch-coverage.test.ts enforces that): once the backend
 * runs in `enforce` mode, an unsigned call is refused. Without `INTERNAL_API_HMAC_SECRET` it is plain `fetch`, so the
 * code can be deployed before the secret exists.
 */
import {
  isServiceRead,
  staticReadHeaders,
  timestampedHeaders,
  visitorFromHeaders,
  type Visitor,
} from "@/lib/internal-signing";

const DEFAULT_API_URL = "http://localhost:5000/api/v1";

/**
 * The visitor behind the current request, or null where there is none to read (the proxy, where a token refresh can
 * run). `unstable_rethrow` lets Next's own control-flow errors through: swallowing the one that marks a route as
 * dynamic would corrupt static rendering.
 */
async function currentVisitor(): Promise<Visitor | null> {
  const { headers } = await import("next/headers");
  try {
    return visitorFromHeaders(await headers());
  } catch (error) {
    const { unstable_rethrow } = await import("next/navigation");
    unstable_rethrow(error);
    return null;
  }
}

/**
 * The bytes the signature covers. A multipart body is not signed (the backend reads it after the check), so it counts
 * as empty. Any other body type is refused: signing something other than what is sent would fail only in production.
 */
function signedBody(body: RequestInit["body"]): string {
  if (body === undefined || body === null) return "";
  if (typeof body === "string") return body;
  if (typeof FormData !== "undefined" && body instanceof FormData) return "";
  throw new Error("backendFetch: only string (JSON) and FormData bodies can be signed");
}

export async function backendFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const secret = process.env.INTERNAL_API_HMAC_SECRET?.trim();
  if (!secret) return fetch(url, init);

  // Parse exactly as fetch will: "/products/slug/../../admin" is sent as "/admin", so that is what gets signed and
  // what decides whether this is a public read.
  const target = new URL(url);
  const base = new URL(process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL);
  const basePath = base.pathname.replace(/\/$/, "");
  const relPath = target.pathname.startsWith(`${basePath}/`)
    ? target.pathname.slice(basePath.length)
    : target.pathname;

  const method = (init.method ?? "GET").toUpperCase();
  const pathWithQuery = `${target.pathname}${target.search}`;
  const headers = new Headers(init.headers);

  const signature = isServiceRead(method, relPath, headers.has("authorization"))
    ? staticReadHeaders(secret, method, pathWithQuery)
    : timestampedHeaders(
        secret,
        {
          method,
          pathWithQuery,
          body: signedBody(init.body),
          nowSec: Math.floor(Date.now() / 1000),
        },
        await currentVisitor(),
      );

  // A plain object, not a Headers instance: it keeps the shape Next hashes into its cache key predictable.
  const merged: Record<string, string> = {
    ...Object.fromEntries(headers.entries()),
    ...signature,
  };
  return fetch(url, { ...init, headers: merged });
}
