# 071: Meta Pixel — page views and shopping events for Meta ads

**Date:** 2026-12-19 · **Area:** whole storefront (not `/admin`) · **Asked by:** owner

## Goal
Send Meta (Facebook/Instagram ads) what shoppers do on the site, so ads can be measured and optimised for sales:
page views, product views, searches, add to cart, checkout, payment choice, purchases, sign-ups, enquiries and
WhatsApp/phone/email contact. Pixel ID `1214413414661897` (from the owner's Meta snippet).

## Decisions
- **D1 — Admin pages are never tracked** (owner, 2026-12-19). Nothing is sent from `/admin` or `/admin/*`, whether
  the visit starts there or reaches it by a link from the shop.
- **D2 — All standard events that help ads** (owner, 2026-12-19). List in §3.
- **D3 — Loaded with `next/script`, `afterInteractive`** (not a raw `<script>` in `<head>`, not `lazyOnload`):
  - a raw script in `<head>` competes with the page's own code while it loads, and React does not manage it;
  - `lazyOnload` waits for browser idle time, so visitors who leave quickly are never counted;
  - the `worker` (Partytown) strategy does not work with the App Router (Next 16 docs), and `@next/third-parties` has
    no Meta helper.
- **D4 — Page views: Meta's own history tracking, and the Pixel never runs on an admin page.** (Revised 2026-12-20
  after the browser pass; the first version turned Meta's tracking off and sent PageViews from our code.)
  - The base code sends the first PageView (as Meta's snippet does); Meta's script sends one for every later in-app
    page change, query changes included (filters, paging).
  - Turning that tracking off (`fbq.disablePushState = true`) is not an option: the Pixel then **drops every PageView
    after the first**, even ones our code sends, and it reads the flag only once, when it starts, so it cannot be
    switched per page. Both seen in the browser on 2026-12-20.
  - Meta's tracking cannot skip addresses, so D1 is kept by never letting the Pixel run on an admin page:
    1. it is never loaded on a page load that starts in /admin;
    2. while it runs, a plain click on a link into /admin loads the admin page fresh (`window` capture listener);
    3. the login redirect (password and Google) into /admin loads the page fresh (`pushLeavingPixel`);
    4. safety net: if an in-app page change reaches /admin any other way, the page reloads there. That case sends
       one PageView for the admin page before the reload; no shop code takes that path today.
- **D5 — The ID comes from `NEXT_PUBLIC_META_PIXEL_ID`, and the Pixel loads only in production builds.** Unset means
  no Pixel at all, so local runs, tests and preview builds without the variable send nothing to Meta.
- **D6 — Every event carries an `eventID`.** Not needed by the Pixel alone, but it lets a later server-side copy of the
  same event (Conversions API, phase 2) be matched and not counted twice. Purchase uses `purchase-<orderNumber>`, so
  the server can rebuild the same id without talking to the browser.
- **D7 — Signed-in shoppers are matched by email and account id** (manual advanced matching, `fbq('init', id,
  { em, external_id })`). The Pixel hashes both (SHA-256) in the browser before sending. Meta only accepts these in
  the `init` call, so guests are not matched this way: see §5.
- **D8 — Product ids are our product UUIDs** (`content_ids`). A Meta product catalogue added later must use the same
  ids, or catalogue ads will not link events to products. Kits use their kit id.
- **D9 — Currency `PKR`, values in rupees** as numbers (no formatting).
- **D10 — The Pixel never runs on a page whose address holds a private code** (2026-12-25). It sends the page address with
  every event, and whoever has such an address can review an order, set a password, confirm an email or open a saved
  checkout (name, address, phone). The list is in `lib/privateAddress.ts`: `/review/<token>`, any `?token=` (password
  reset, email confirmation), any `?resume=` (saved checkout), and a `callbackUrl` or `returnTo` that leads to one.
  **A new link with a code in its address must be added there.**
  - Kept the same way as D1: links and redirects between these pages and the shop load the page fresh, with the same
    reload as a safety net. Leaving needs it too, or Back would show the private address to a running Pixel.
  - The page tells the browser to pass on only the site's name as the previous page (`referrer: strict-origin`), because
    the next page's Pixel reports that as well.
  - The Google sign-in page needs nothing: it removes its code from the address before the Pixel loads.
  - **What it costs:** an order placed from a saved-checkout link is not reported to Meta as a Purchase. Phase 2 can send
    it from the server. A visit that leaves such a page through the header search is not tracked until the next fresh load.

## 1. Loading
- `components/analytics/MetaPixel.tsx` (client), rendered once in `app/layout.tsx` inside `<SessionProvider>`.
- It loads nothing on `/admin`, on an address with a private code (D10), in non-production builds, or without the ID. Otherwise it renders the Meta base
  code through `<Script id="meta-pixel" strategy="afterInteractive">`, after the session has loaded (so D7 can use it).
- The base code is Meta's snippet with two changes: the `init` call takes the matching data (D7), and the events
  fired before it ran are sent right after the first PageView.
- Events fired before the base code has run (a product page's ViewContent on first load) wait in
  `window.__ibdPixelQueue` and are sent right after `init`, in order.
- The `<noscript>` image (`/tr?id=…&ev=PageView&noscript=1`) is in the root layout's `<body>`, same conditions as D5.

## 2. Security policy (`lib/csp.ts`)
- `script-src` + `https://connect.facebook.net` (the Pixel script and its config script).
- `connect-src` + `https://www.facebook.com` (event requests sent with `fetch`/`sendBeacon`).
- `img-src` already allows `https:` (the `/tr` image fallback). No frame needed.
- Exact hosts, no wildcard, so the policy tests' "no wildcard" rules still hold.

## 3. Events
`lib/metaPixel.ts` holds `trackPixel(event, params, eventId?)` and the helpers below. It does nothing on the server,
on `/admin`, on an address with a private code (D10), or when the Pixel is off, and never throws.

| Event | When | Where | Data |
|---|---|---|---|
| PageView | First page: the base code. Every later in-app page change (path or query): Meta's script (D4) | base code / Meta | — |
| ViewContent | Product page shown; kit page shown | `ProductDetailClient`, `KitDetailClient` | content_ids, contents, content_name, content_category, value, currency |
| Search | `/products?search=…` shown with a new term (header search and any search link); a filter change on the same term sends none | `MetaPixel` (`PixelSearchEvents`) | search_string |
| AddToCart | Item added (guest at once; signed-in after the server accepts it); kit added | `AddToCartButton`, `useAddKit` | contents (id, quantity, item_price), value, currency |
| AddToWishlist | Product added to the wishlist | `WishListButton` | content_ids, value, currency |
| InitiateCheckout | Checkout page opened with a non-empty cart (once per visit to the page) | `CheckoutClient` | contents, num_items, value, currency |
| AddPaymentInfo | Payment step completed (valid) | `CheckoutClient` | contents, value, currency, payment_type |
| Purchase | Order placed: Cash on Delivery and bank transfer at once; card (XPay) when payment is confirmed | `CheckoutClient` | contents, num_items, value (order total), currency, order_id (the number the customer sees, IBD-…); eventID `purchase-<internal orderNumber>`; sent once per order per browser tab |
| CompleteRegistration | Account created on the register page | `register/page.tsx` | — |
| Lead | Bulk order / school list request sent | `BulkOrderForm` | content_category (inquiry type) |
| Contact | Click on a WhatsApp (`wa.me`), `tel:` or `mailto:` link anywhere in the shop | `MetaPixel` (`PixelClicks`) | contact_method |

Meta also sends its own **automatic events** (`SubscribedButtonClick`: the text of a clicked button) because the
Pixel's "automatic events" setting is on in Events Manager. Not ours, not needed; the owner can turn it off there.

Bank transfer counts as a Purchase when the order is placed, before the receipt is checked: the order exists and the
shopper has finished checkout. A rejected transfer is not taken back in Meta (phase 2 could send a refund signal).

## 4. Phases
1. **Pixel + all events (browser)** — this spec, §1–§3.
2. **Conversions API (server-side copies)** — *waits for the owner's choice and an access token.* Meta's
   recommended setup sends the key events (at least Purchase) from our server too, with the same `eventID`, so
   events lost to ad blockers, Safari/iOS limits or a closed tab still arrive, and guests can be matched by the
   checkout email and phone (hashed). Fits the existing pattern: the order server action already runs on our
   server and can read `_fbp`/`_fbc` cookies, IP and user agent. Needs a CAPI access token from Events Manager as a
   server-only variable (never `NEXT_PUBLIC_`).
3. **Release** — owner sets `NEXT_PUBLIC_META_PIXEL_ID` on Vercel (Production), push to `main`, check in Meta Events
   Manager → Test events.

## 5. Owner actions (outside the code)
- Add `NEXT_PUBLIC_META_PIXEL_ID=1214413414661897` to Vercel → Production environment, then redeploy.
- Events Manager → the Pixel → Settings: turn on **Automatic advanced matching** (matches guests by the email/phone
  they type at checkout; the code cannot do this for guests, D7).
- Update the Privacy Policy page to say the site uses the Meta Pixel (cookies, page and purchase activity, hashed
  email for signed-in shoppers) for advertising. The wording is the owner's call; not changed in this spec.
- Optional: verify the domain `iqbalbookdepot.com` in Business Manager and set up Aggregated Event Measurement with
  Purchase as the top event (matters for iOS visitors).

## Not in this spec
- Google sign-ups (new accounts made by Google sign-in do not send CompleteRegistration).
- A cookie-consent banner (none exists on the site; not legally required for Pakistan as far as we know — owner's
  call if the shop starts selling abroad).
- Admin-placed (manual) orders: never a Purchase, they happen in `/admin`.
