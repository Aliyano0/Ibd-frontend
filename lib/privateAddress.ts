/**
 * Page addresses that hold a private code (frontend spec 071 D10). Whoever has such an address can review an order,
 * set a new password, confirm an email or open a saved checkout, so it must not be handed to an outside service.
 * The Meta Pixel sends the page address with every event; it is never loaded on these pages.
 *
 * A new link that carries a code in its address belongs here.
 */

/** `/reset-password?token=`, `/verify-email?token=`, `/checkout?resume=` */
const CODE_PARAMS = ["token", "resume"] as const;

/** Where to go after signing in: `/login?callbackUrl=/checkout?resume=…` holds the code one level down. */
const RETURN_PARAMS = ["callbackUrl", "returnTo"] as const;

/** `address` is a path with its query, or a full URL. */
export function hasPrivateAddress(address: string | null | undefined): boolean {
  if (!address) return false;
  let url: URL;
  try {
    url = new URL(address, "http://site.invalid");
  } catch {
    return false;
  }
  if (url.pathname.startsWith("/review/")) return true;
  if (CODE_PARAMS.some((name) => url.searchParams.has(name))) return true;
  // Each step reads a shorter text than the one before, so this ends
  return RETURN_PARAMS.some((name) => hasPrivateAddress(url.searchParams.get(name)));
}
