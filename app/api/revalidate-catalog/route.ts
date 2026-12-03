import { NextResponse, type NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache";
import {
  REVALIDATE_SIGNATURE_HEADER,
  REVALIDATE_TIMESTAMP_HEADER,
  revalidateSecrets,
  verifyRevalidate,
} from "@/lib/revalidate-signing";

/**
 * Clears the cached catalogue when the backend says a timed sale started or ended (frontend spec 054 FE 2).
 *
 * An incoming call, so it cannot be a Server Action. Only a signed, recent POST from the backend is accepted
 * (lib/revalidate-signing.ts); everything else gets a bare refusal that says nothing about why. With no secret
 * set the route does not exist (404), so it is inert until the owner configures it.
 */
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const verdict = verifyRevalidate({
    timestamp: request.headers.get(REVALIDATE_TIMESTAMP_HEADER),
    signature: request.headers.get(REVALIDATE_SIGNATURE_HEADER),
    secrets: revalidateSecrets(),
  });

  if (verdict === "unconfigured") return new NextResponse(null, { status: 404 });
  if (verdict !== "ok") return new NextResponse(null, { status: 401 });

  // Expire at once: the next visitor to each page gets fresh prices, not a stale copy.
  revalidateTag(CACHE_TAGS.catalog, { expire: 0 });
  return NextResponse.json({ ok: true });
}
