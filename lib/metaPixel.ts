/**
 * Meta Pixel (frontend spec 071): the ID, the base code, and the one function every event goes through.
 *
 * Rules every caller relies on:
 *  - Nothing is sent from `/admin` (D1), from a page whose address holds a private code (D10), in a non-production build, or without `NEXT_PUBLIC_META_PIXEL_ID` (D5).
 *  - Tracking never throws and never waits: a blocked or broken Pixel must not touch the shop.
 *  - Every event carries an `eventID` (D6) so a server-side copy (Conversions API, phase 2) can be deduplicated.
 */
import { isAdminPath } from "@/lib/adminAccess";
import { hasPrivateAddress } from "@/lib/privateAddress";

/** Digits only, as Meta issues them; anything else (typo, quotes, "off") means no Pixel. */
export function parsePixelId(raw: string | undefined | null): string | null {
  const id = (raw ?? "").trim();
  return /^\d{5,20}$/.test(id) ? id : null;
}

export const META_PIXEL_ID = parsePixelId(process.env.NEXT_PUBLIC_META_PIXEL_ID);

/** On only in a production build with an ID (D5). Inlined at build time. */
export const META_PIXEL_ENABLED = process.env.NODE_ENV === "production" && META_PIXEL_ID !== null;

export const PIXEL_CURRENCY = "PKR";

export type PixelEvent =
  | "PageView"
  | "ViewContent"
  | "Search"
  | "AddToCart"
  | "AddToWishlist"
  | "InitiateCheckout"
  | "AddPaymentInfo"
  | "Purchase"
  | "CompleteRegistration"
  | "Lead"
  | "Contact";

/** One line of `contents`: product (or kit) id, how many, and the unit price in rupees. */
export interface PixelContent {
  id: string;
  quantity: number;
  item_price?: number;
}

type FbqCall = unknown[];

declare global {
  interface Window {
    fbq?: (...args: FbqCall) => void;
    /** Events fired before the base code ran; the base code sends them right after `init` (spec 071 §1). */
    __ibdPixelQueue?: FbqCall[];
  }
}

export function newEventId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // fall through
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Pages the Pixel must never run on: the staff area (D1) and addresses that hold a private code (D10). */
export function isPixelFree(address: { pathname: string; search: string }): boolean {
  return isAdminPath(address.pathname) || hasPrivateAddress(address.pathname + address.search);
}

/**
 * Send one standard event. Returns the event id it was sent with, or `null` when nothing was sent.
 * Before the base code has run, the call waits in `window.__ibdPixelQueue` and keeps its order.
 */
export function trackPixel(
  event: PixelEvent,
  params: Record<string, unknown> = {},
  eventId: string = newEventId(),
): string | null {
  if (!META_PIXEL_ENABLED || typeof window === "undefined") return null;
  if (isPixelFree(window.location)) return null;
  const call: FbqCall = ["track", event, params, { eventID: eventId }];
  try {
    if (typeof window.fbq === "function") {
      window.fbq(...call);
    } else {
      (window.__ibdPixelQueue ??= []).push(call);
    }
  } catch {
    // Tracking must never break the shop.
  }
  return eventId;
}

/** Rupees as a plain number with at most 2 decimals; anything unusable becomes 0. */
export function pixelValue(amount: unknown): number {
  const n = typeof amount === "number" ? amount : parseFloat(String(amount));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
}

interface CartLineLike {
  id: string;
  quantity: number;
  priceValue: number;
}
interface CartKitLike {
  kitId: string;
  quantity: number;
  price: number;
}

/** `contents` for a basket: one entry per product (variants of one product are added up) and per kit. */
export function contentsFromCart(
  items: readonly CartLineLike[],
  kits: readonly CartKitLike[] = [],
): PixelContent[] {
  const byId = new Map<string, PixelContent>();
  const add = (id: string, quantity: number, price: number) => {
    if (!id || id.startsWith("temp-") || !(quantity > 0)) return;
    const prev = byId.get(id);
    if (prev) {
      prev.quantity += quantity;
    } else {
      byId.set(id, { id, quantity, item_price: pixelValue(price) });
    }
  };
  for (const item of items) add(item.id, item.quantity, item.priceValue);
  for (const kit of kits) add(kit.kitId, kit.quantity, kit.price);
  return [...byId.values()];
}

/** The checkout-type event data Meta asks for: contents, ids, item count, value, currency. */
export function basketParams(contents: readonly PixelContent[], value: number) {
  return {
    content_type: "product",
    contents,
    content_ids: contents.map((c) => c.id),
    num_items: contents.reduce((sum, c) => sum + c.quantity, 0),
    value: pixelValue(value),
    currency: PIXEL_CURRENCY,
  };
}

interface PixelItem {
  id: string;
  name?: string;
  category?: string;
}

/** The data of one product (or kit) for ViewContent and AddToCart. */
export function itemParams(item: PixelItem, quantity: number, unitPrice: number) {
  const price = pixelValue(unitPrice);
  return {
    content_type: "product",
    content_ids: [item.id],
    contents: [{ id: item.id, quantity, item_price: price }],
    ...(item.name ? { content_name: item.name } : {}),
    ...(item.category ? { content_category: item.category } : {}),
    value: pixelValue(price * quantity),
    currency: PIXEL_CURRENCY,
  };
}

export function trackViewContent(item: PixelItem, unitPrice: number): string | null {
  return trackPixel("ViewContent", itemParams(item, 1, unitPrice));
}

export function trackAddToCart(
  item: PixelItem,
  quantity: number,
  unitPrice: number,
): string | null {
  if (!item.id || !(quantity > 0)) return null;
  return trackPixel("AddToCart", itemParams(item, quantity, unitPrice));
}

/** Purchase uses a fixed id so the server can send the same one later (D6). */
export function purchaseEventId(orderNumber: string): string {
  return `purchase-${orderNumber}`;
}

/**
 * One Purchase per order per tab: a re-render, a retried confirmation or the XPay callback firing twice must not
 * count the sale twice. Returns whether it was sent.
 */
export function trackPurchase(
  orderNumber: string | null | undefined,
  contents: readonly PixelContent[],
  value: number,
  /** The number the customer sees (IBD-…), sent as `order_id` so the owner can find the order; the id stays internal */
  displayNumber?: string | null,
): boolean {
  if (!orderNumber || !META_PIXEL_ENABLED || typeof window === "undefined") return false;
  const key = `ibd.pixel.purchase.${orderNumber}`;
  try {
    if (window.sessionStorage.getItem(key)) return false;
  } catch {
    // No sessionStorage (private mode): send anyway; Meta deduplicates by eventID as well.
  }
  const sent = trackPixel(
    "Purchase",
    { ...basketParams(contents, value), order_id: displayNumber || orderNumber },
    purchaseEventId(orderNumber),
  );
  if (sent) {
    try {
      window.sessionStorage.setItem(key, "1");
    } catch {
      // ignore
    }
  }
  return sent !== null;
}

/** What kind of contact a link opens, for the Contact event; `null` for an ordinary link. */
export function contactMethodFor(
  href: string | null | undefined,
): "whatsapp" | "phone" | "email" | null {
  const h = (href ?? "").trim().toLowerCase();
  if (!h) return null;
  if (h.startsWith("tel:")) return "phone";
  if (h.startsWith("mailto:")) return "email";
  if (/^https?:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\//.test(h)) return "whatsapp";
  return null;
}

/** Signed-in shopper data for manual advanced matching (D7). Meta hashes these in the browser. */
export interface PixelUserData {
  em?: string;
  external_id?: string;
}

export function pixelUserData(
  user: { email?: string | null; id?: string | null } | null | undefined,
) {
  const data: PixelUserData = {};
  const email = user?.email?.trim().toLowerCase();
  if (email && email.includes("@")) data.em = email;
  if (user?.id) data.external_id = String(user.id);
  return data;
}

/**
 * Whether going to `path` must be a full page load, so that the Pixel and a page it must not see
 * ({@link isPixelFree}) never share one loaded page.
 *
 * Meta's script sends a PageView by itself for every in-app page change (its history tracking, D4), and offers no way
 * to skip some addresses. So a full load is needed in two cases:
 *  - the Pixel runs here and `path` is Pixel-free;
 *  - this page's address holds a private code and `path` is an ordinary page. The Pixel starts there, and with an
 *    in-app change the browser's Back button would show it the private address.
 */
export function mustLoadFully(path: string | null | undefined): boolean {
  if (!path || !META_PIXEL_ENABLED || typeof window === "undefined") return false;
  try {
    const url = new URL(path, window.location.href);
    if (url.origin !== window.location.origin) return false;
    if (typeof window.fbq === "function") return isPixelFree(url);
    const here = window.location;
    return hasPrivateAddress(here.pathname + here.search) && !isPixelFree(url);
  } catch {
    return false;
  }
}

/** `router.push`, or a fresh page load where the Pixel needs one (see {@link mustLoadFully}). */
export function pushLeavingPixel(
  router: { push: (href: string) => void },
  path: string,
): "full" | "push" {
  if (mustLoadFully(path)) {
    window.location.assign(path);
    return "full";
  }
  router.push(path);
  return "push";
}

/**
 * The base code (spec 071 §1): Meta's snippet, with
 *  - `init` taking the matching data (D7);
 *  - the events fired before it ran sent right after the first PageView, in order.
 * Meta's own history tracking stays on (D4): it sends a PageView for every later in-app page change. Turning it off
 * (`disablePushState`) also makes the Pixel drop every PageView after the first, so it must stay on (seen 2026-12-20).
 */
export function pixelBaseCode(pixelId: string, userData: PixelUserData = {}): string {
  const id = parsePixelId(pixelId);
  if (!id) return "";
  // JSON in an inline script: escape "<" so a value can never close the script tag.
  const matching = JSON.stringify(userData).replace(/</g, "\\u003c");
  return [
    "!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?",
    "n.callMethod.apply(n,arguments):n.queue.push(arguments)};",
    "if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';",
    "n.queue=[];t=b.createElement(e);t.async=!0;",
    "t.src=v;s=b.getElementsByTagName(e)[0];",
    "s.parentNode.insertBefore(t,s)}(window,document,'script',",
    "'https://connect.facebook.net/en_US/fbevents.js');",
    `fbq('init','${id}',${matching});`,
    "fbq('track','PageView');",
    "(window.__ibdPixelQueue||[]).splice(0).forEach(function(a){fbq.apply(null,a)});",
  ].join("\n");
}
