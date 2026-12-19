"use client";

import { Suspense, useEffect, useRef } from "react";
import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { isAdminPath } from "@/lib/adminAccess";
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
 * Mounted once in the root layout. Renders nothing on /admin (D1), in non-production builds or without the ID (D5).
 * The base code waits for the session so a signed-in shopper can be matched (D7); events fired meanwhile wait in
 * the queue and are sent right after `init`. `next/script` runs the base code once per page load.
 *
 * Page views: the base code sends the first one; Meta's own history tracking sends one for every in-app page change
 * after it (D4). It cannot skip addresses, so the Pixel must never be running on an admin page: links into /admin
 * load the page fresh while it runs, and if a page change reaches /admin some other way, the page reloads there.
 */
export default function MetaPixel() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const onAdmin = isAdminPath(pathname);

  // Safety net for D1: an in-app page change into /admin that the link guard and the login redirect did not catch.
  // Reloading starts a fresh admin page, where the Pixel is never loaded, so it cannot track the rest of the visit.
  useEffect(() => {
    if (META_PIXEL_ENABLED && onAdmin && typeof window.fbq === "function") {
      window.location.reload();
    }
  }, [onAdmin]);

  if (!META_PIXEL_ENABLED || !META_PIXEL_ID || onAdmin) return null;

  return (
    <>
      {status !== "loading" && (
        <Script
          id="meta-pixel"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: pixelBaseCode(META_PIXEL_ID, pixelUserData(session?.user)),
          }}
        />
      )}
      {/* useSearchParams needs a Suspense boundary, or the whole site would lose static rendering */}
      <Suspense fallback={null}>
        <PixelSearchEvents />
      </Suspense>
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
 *  - a plain click on a link into /admin loads the admin page fresh instead of an in-app page change (D1). Runs on
 *    `window` in the capture phase, so it is ahead of the link's own handler; new-tab clicks are left alone.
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
