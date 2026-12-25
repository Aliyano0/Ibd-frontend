"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { isAdminPath } from "@/lib/adminAccess";
import { hasPrivateAddress } from "@/lib/privateAddress";
import {
  META_PIXEL_ENABLED,
  META_PIXEL_ID,
  contactMethodFor,
  mustLoadFully,
  pixelBaseCode,
  pixelUserData,
  trackPixel,
} from "@/lib/metaPixel";

/**
 * Meta Pixel loader and site-wide events (frontend spec 071 §1, §3).
 *
 * Mounted once in the root layout. Renders nothing in non-production builds or without the ID (D5).
 */
export default function MetaPixel() {
  if (!META_PIXEL_ENABLED || !META_PIXEL_ID) return null;
  // useSearchParams needs a Suspense boundary, or the whole site would lose static rendering
  return (
    <Suspense fallback={null}>
      <PixelRunner pixelId={META_PIXEL_ID} />
    </Suspense>
  );
}

/**
 * The base code waits for the session so a signed-in shopper can be matched (D7); events fired meanwhile wait in
 * the queue and are sent right after `init`. `next/script` runs the base code once per page load.
 *
 * Page views: the base code sends the first one; Meta's own history tracking sends one for every in-app page change
 * after it (D4). It cannot skip addresses, so the Pixel must never be running on an admin page (D1) or on a page whose
 * address holds a private code (D10): links between those and the shop load the page fresh, and if a page change gets
 * there some other way, the page reloads.
 */
function PixelRunner({ pixelId }: { pixelId: string }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const { data: session, status } = useSession();
  const onAdmin = isAdminPath(pathname);
  const onPrivate = hasPrivateAddress(`${pathname}?${search}`);

  // Left a private address without a fresh page load (a search from the header, for example): Back would return to it
  // in this same loaded page, so the Pixel stays off here until the next one.
  const [sawPrivate, setSawPrivate] = useState(onPrivate);
  if (onPrivate && !sawPrivate) setSawPrivate(true);

  // Safety net: an in-app page change that the link guard and the sign-in redirect did not catch. Reloading starts a
  // fresh page, where the Pixel is never loaded, so it cannot track the rest of the visit.
  useEffect(() => {
    if ((onAdmin || onPrivate) && typeof window.fbq === "function") {
      window.location.reload();
    }
  }, [onAdmin, onPrivate]);

  if (onAdmin) return null;

  return (
    <>
      {status !== "loading" && !onPrivate && !sawPrivate && (
        <Script
          id="meta-pixel"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: pixelBaseCode(pixelId, pixelUserData(session?.user)),
          }}
        />
      )}
      {/* The next page's Pixel also reports the page before it: give it the site's name only, not the private address */}
      {onPrivate && <meta name="referrer" content="strict-origin" />}
      <PixelSearchEvents />
      <PixelClicks />
    </>
  );
}

/** Search when the products page shows a new search term (header search, the products page box, any search link). */
function PixelSearchEvents() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const term = pathname === "/products" ? (searchParams.get("search") ?? "").trim() : "";
  const lastSearch = useRef<string | null>(null);

  useEffect(() => {
    if (term && term !== lastSearch.current) {
      trackPixel("Search", { search_string: term });
    }
    lastSearch.current = term || null;
  }, [term]);

  return null;
}

/**
 * Two click rules for the whole shop:
 *  - Contact for any WhatsApp, phone or email link;
 *  - a plain click on a link between the shop and a page the Pixel must not see (D1, D10) loads the page fresh
 *    instead of an in-app page change. Runs on `window` in the capture phase, so it is ahead of the link's own
 *    handler; new-tab clicks are left alone.
 */
function PixelClicks() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest("a[href]");
      if (!link) return;
      const href = link.getAttribute("href");

      const method = contactMethodFor(href);
      if (method) {
        trackPixel("Contact", { contact_method: method });
        return;
      }

      const plainClick =
        event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
      const sameTab = (link.getAttribute("target") || "_self") === "_self";
      if (plainClick && sameTab && !link.hasAttribute("download") && mustLoadFully(href)) {
        event.preventDefault();
        event.stopPropagation();
        window.location.assign(new URL(href as string, window.location.href).href);
      }
    };
    window.addEventListener("click", onClick, { capture: true });
    return () => window.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
