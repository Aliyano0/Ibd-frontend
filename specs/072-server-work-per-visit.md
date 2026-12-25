# 072 — Less server work per visit: narrow proxy, cached product lists, quiet menus

**Status:** §4.1 to §4.4 merged into `main` 2026-12-21, not live (the Vercel account is blocked). §4.5 built and tested
2026-12-22 on branch `fix/session-check-once`.
[Progress](./072-Progress.md) · [Test cases](./072-server-work-per-visit-TEST-CASES.md) · Continues spec
[047](./047-vercel-usage-and-storefront-caching.md). API half: `ibd-backend/specs/070-neon-idle-again.md`.

## 1. Problem

Vercel's free plan includes 4 hours of function CPU a month. They were used up and the shop went offline (402
`DEPLOYMENT_DISABLED`, seen 2026-12-21). The owner's usage page named two causes: `/products` and the middleware.

## 2. Measured before (production build, local API, Chromium)

| Visit, 1440 px | Proxy runs | Function runs |
|---|---|---|
| Homepage | 31 | 16 |
| `/products` | 26 | 14 |
| A category | 29 | 17 |

- `proxy.ts` matched every page. The host runs it before looking in its cache, so cached pages cost CPU too. For most
  pages it only added security headers.
- Next.js loads the links it can see in advance. The header, category bar and footer are on every page, and most of the
  runs above are their links.
- `/products`, `/category/<slug>` and `/brand/<slug>` read the query string, which makes Next.js render them on every
  visit.

## 3. After

| Visit | Proxy runs | Function runs |
|---|---|---|
| Homepage, 1440 px | 31 → **0** | 16 → **3** |
| Homepage, 375 px | 21 → **0** | 15 → **3** |
| `/products`, 375 px | 13 → **0** | 10 → **3** |
| A category, 375 px | 13 → **0** | 10 → **3** |

Of the 3 that are left, 2 are the sign-in check (`/api/auth/session`; 1 since §4.5) and 1 is Vercel's own script, which is a missing
page on a local server. A filter, search or page change is one function run each, as before.

### 3.1 Processor time (what the plan counts)
One recorded visit (home, shop, page 2, a brand, a search, a category, a product; 1440 px), replayed on both builds with
only the requests that run a function:

| | Before | After |
|---|---|---|
| Function runs | 79 | 13 |
| Processor time | 649 ms | **48.7 ms (13 times less)** |

The proxy's own cost on cached pages was too small to measure locally. Rebuilding one page after a product save costs about
51 ms. Local numbers: the ratio is the result, not the milliseconds. Vercel's usage page has the final word (VE-2).

## 4. Design

### 4.1 The proxy runs only where it decides something
`/login`, `/register`, `/user…`, `/admin…`, and `/products?category=…` (old category links, spec 065 D8). Its rules did not
change. The security headers moved to `lib/securityHeaders.ts`, used by `next.config.ts`: same names and values, now also
on redirects. **`CSP_ENFORCE` is now read when the site is built**, so changing it needs a redeploy.

### 4.2 Lists come from the cache
`lib/listRewrites.ts` maps each public address to an internal page under `app/lists`, inside the host's router, without
running code:

| Address | Internal page | HTML |
|---|---|---|
| `/products`, `?page=N`, `?collection=…` | `/lists/shop/<collection or all>/<page>` | Products, cached |
| `/category/<slug>`, `?page=N` | `/lists/category/<slug>/<page>` | Products, cached |
| `/brand/<slug>`, `?page=N` | `/lists/brand/<slug>/<page>` | Products, cached |
| Any of them with a search or filter | `/lists/filtered` | A loading picture; the browser loads the list |

- Each page is made on its first visit and kept for a day. The `catalog` tag clears it on every product, category, deal or
  stock write, as it does product pages.
- Unknown query parameters (`utm_source`, `fbclid`) no longer cause a render.
- When the API fails, a page is an error and is not stored, so an empty shop is never cached; a cached page keeps being
  served.
- Visitors who type an internal address are sent to `/products`.

### 4.3 The list is told its address
`useSearchParams` would leave the list out of a cached page's HTML. `ProductsPageClient` therefore starts from the address
the page was made for (`served`) and then follows the browser's own, read by a small component in its own `Suspense`.

### 4.4 Menus load in advance only under the pointer
Header, category bar, mobile menu and footer use `HoverPrefetchLink` (spec 047).

### 4.5 One sign-in check per page load
next-auth asked `/api/auth/session` twice on every full page load. After a check it tells other tabs on a **new**
`BroadcastChannel`, and a channel hears every other channel of the same name, also in its own tab, so the tab answered
its own message with a second check. For signed-in shoppers the second session also made `AuthSync` load the cart and the
wishlist again (2 more server actions).

`components/SessionProvider.tsx` counts the checks this tab makes and skips one message for each. Messages from other tabs
still count, so a sign-in or sign-out there shows here. It uses next-auth's exported `__NEXTAUTH`; the version is pinned
(`5.0.0-beta.32`), and `session-provider.test.tsx` runs the real provider, so an upgrade that changes this fails a test.

### 4.6 Browsers without usable storage

Sentry, 2026-12-24: "Cannot read properties of null (reading 'setItem')" on the homepage, from the sign-in check (`AuthSync`). In some browsers, mostly those inside other apps, `window.localStorage` is `null`. Before the fix:

| Storage | What the visitor saw |
|---|---|
| Missing (`null`) or full | "Application error" instead of the site |
| Blocked (reading it throws) | The site, but a cart that loads for ever; a placed order would be reported as failed |

`lib/browserStorage.ts` now stands between the two stores and the browser: reading gives nothing and writing does nothing when storage cannot be used. The cart then works until the page is reloaded. On the server it throws, as before, so nothing is shared between visitors. Sign-in does not depend on it: the session is an `httpOnly` cookie.

### 4.7 The guest's password is not saved

A guest's unfinished checkout form is kept in `localStorage`. It included the password typed for "create an account", as plain text, and stayed there when the order was never placed. Now `lib/savedCheckoutForm.ts` leaves the password out of what is saved, and `AuthSync` removes one saved by an older version on the visitor's next page. The rest of the form is kept as before.

### 4.8 The backend's tokens stay on the server

Both tokens are kept in the encrypted, `httpOnly` cookie `ibd.session-token`. Page scripts could still get them in two ways:

| Way | Before | Now |
|---|---|---|
| `/api/auth/session` and `useSession()` | Included the access token (15 minutes), which no page used | Only who is signed in, their role and the end date. Server code calls `authWithToken()` (`auth.ts`): same cookie, same refresh |
| Google sign-in | The page received both tokens, the refresh token (7 days) too, and posted them back with the person's name and role | The page passes on the one-time code; the `google-oauth` provider trades it on the server (`lib/googleExchange.ts`) |

The second change also closes a gap: the provider believed the role the browser sent. Somebody could give their own session the role ADMIN and see the admin pages' frame. The backend checks its own token on every call, so no data was open.

The cookie has not changed, so people who are signed in stay signed in. This replaces step 2 and 3 of spec 064 §2.

### 4.9 Logging out reaches the backend

Logging out only cleared the browser's cookie; the backend was never told. A copy of the cookie kept working until the
login ran out, up to 7 days. Now the `signOut` event in `auth.config.ts` calls `POST /auth/logout`
(`lib/endBackendSession.ts`), so every way of logging out is covered: phone menu, account page and admin area. It waits at
most 4 seconds and never fails: without an answer the person is still signed out of the browser, and the log says that the
login was not ended. Access tokens end at the same moment with backend spec 071.

The dashboard's "Needs your attention" list (`components/admin/NeedsAttention.tsx`) now shows only work the person can open.
Moderators had a link to the reviews, a page for admins.

### 4.10 A new refresh token on each use

The backend can replace the refresh token (backend spec 071 §3). A new token must reach the browser's cookie, and only the
answer of `/api/auth/session` always saves it. Pages, server actions and the proxy read the session without saving. So:

- `handlers` in `auth.ts` is its own Auth.js instance and sends `rotate: true`.
- `auth()` and `authWithToken()` never ask for a new one. They get an access token, as before.

An answer that gets lost does no harm: the backend accepts the old token until the new one is used. When a replaced token
comes back later, somebody else holds a copy of the login; the backend ends it and the customer sees "Your session has
expired" on the login page. The cart stays.

### 4.11 A product without a description
Its page answered `500`. The page, the structured data and the admin form now take `null` (`Product.description` is `string | null`). The admin form always asks for a description, so only products added another way can have none.

### 4.12 Accounts made at checkout
Backend 071 §5 repairs these accounts; the pages follow:
- The password is checked in the first step by the rules of the sign-up page, with the reason under the field. Before, eight letters were enough.
- The confirmation page says to open the emailed link before signing in, and names the address.
- Signing in with an unconfirmed address says so and offers the email again. The login page always had that part, but the reason was lost on the way (`email_not_verified` in `auth.config.ts`), so it said "Invalid email or password".
- The password no longer goes into the browser's storage with the order's fingerprint (`lib/checkout-idempotency.ts`), which §4.7 had missed.

### 4.13 The guest's wishlist
`AuthSync` emptied the wishlist whenever nobody was signed in, so a guest lost it at every page load and it never reached the account at sign-in (since spec 040). Now it is emptied only when somebody was signed in before.

### 4.14 Logging out empties this device's cart
Owner decision, 2026-12-25. The lines stayed on the device after logging out, where the next visitor of a shared computer saw them. The account keeps its cart and shows it at the next sign-in.
- `useLogout` first sends the account any line it does not hold yet, then empties the device, then signs out. If signing out fails, the cart is put back.
- The phone menu now logs out through `useLogout` too.
- Another open tab reads the emptied cart when it learns of the logout; before, it would have written its old copy back.
- When a login ends by itself, or after a password change, the cart stays, because the customer is asked to sign in again (spec 050).

The checkout header counts pieces, as the cart page does; it counted lines.

### 4.15 Staying signed in
The owner was signed out in the middle of admin work on 2026-12-25. Every failed renewal of the access token counted as the
end of the login: no answer, a restart, "too many requests", or a database that was waking up. Backend 071 §6 makes such
failures rare; here they no longer sign anybody out.

- Only a `401` from the backend ends the login (`refreshAccessToken` in `auth.config.ts`). Anything else is tried again at the
  next read. A renewal starts 5 minutes early, so the old access token usually still works meanwhile. If it has run out, the
  action says that the server did not answer and that the person is still signed in (`RefreshUnavailable`).
- In the admin area a click or key press renews the saved session, at most every 4 minutes (`SessionProvider`). Before, somebody
  who stayed on one page never got a renewed token saved, so every call fetched its own. There is no timer: a forgotten tab
  would keep the database awake.
- "Remember me for 30 days" now does what it says. The cookie may last 30 days; a login without the tick ends after 7, quietly
  (`loginIsOver`). The choice reaches the backend as a real yes or no: Auth.js passes it as text, and "false" counted as yes.
- The tick box is a real one: its words can be clicked and the keyboard reaches it.

## 5. What visitors and search engines notice
- Pages for search engines: status, title, canonical address, robots rule, heading and number of products are the same as
  before on every address compared (test cases SE-1).
- Searches and filters show the loading picture first instead of arriving complete. They were never offered to search
  engines. Opened directly, their browser tab says "Shop All Products", also for a filtered category or brand.

## 6. Left for later
- `/api/auth/session` still runs once on each full page load, for guests too, and when a signed-in shopper comes back to
  the tab. Each page opened in one tab also makes the other open tabs check once.
- One product edit still clears every list and product page. Clearing only the pages it touches would save rebuilds.
- Loading searches and filters straight from the API in the browser, without a function: needs the API on the droplet
  (backend spec 060) and public reads allowed without a signature.
- Hobby is for non-commercial use only; lower usage does not change that.
