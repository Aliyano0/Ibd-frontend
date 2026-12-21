# 057 — API host move (Hugging Face Space → DigitalOcean droplet): storefront half

**Status:** documented 2026-12-03; updated 2026-12-21 for the Singapore plan (function region). No storefront code changes. Backend half and all measurements:
`ibd-backend/specs/060-digitalocean-droplet-migration.md`.

## 1. What changes for the storefront

The storefront stays on Vercel. The API's address changes from the Space to `https://api.<domain>`, and the Vercel
functions move to Singapore, next to the API and the database (backend spec 060 §12).

| Where | Change | Why |
|---|---|---|
| Vercel → Project → Settings → Environment Variables (Production) | `NEXT_PUBLIC_API_URL=https://api.<domain>/api/v1` | Every server action and `lib/backend-fetch.ts` call the API through it |
| Vercel → Project → Settings → Functions → Function Regions | **Singapore (`sin1`) only**; deselect Washington (`iad1`) | Every server-rendered page and server action calls the API. From the US each call would cross the world. The repository sets no region (no `vercel.json`), so the dashboard value applies |
| Vercel → Deployments | **Redeploy** after both changes | `NEXT_PUBLIC_` values are written into the build. Two places use it in the browser: the Google sign-in buttons (`app/(protected)/login/page.tsx`, `register/page.tsx`) send the browser to the API, and `lib/csp.ts` puts the API's origin in the page's `connect-src`. An old build would keep both pointing at the Space |
| Nothing else | The signing secret, revalidation secret and session cookies are the same on both hosts | |

Order: the droplet must already answer `https://api.<domain>/api/v1/health/db` with 200 and the Google redirect URI
must be registered **before** the Vercel change. This is step 7 of the cutover (backend spec 060 §6.4): do not change the
region earlier, or the functions would be far from the API that is still in the US.

**Blocker seen 2026-12-21:** the live site answered 402 `DEPLOYMENT_DISABLED` (Vercel account usage or billing). It has to
be back before the cutover.

## 2. Checks after the switch

- Home, a category, a product page and search load; no console errors; no request to the old `hf.space` address
  (browser developer tools, Network tab).
- A guest order at phone width (375 px) reaches the thank-you page.
- "Continue with Google" leaves for `https://api.<domain>/api/v1/auth/google/login` and comes back signed in.
- Admin: the dashboard and the orders list load.
- The deployment summary in Vercel lists the functions in `sin1`.

## 3. Repeated-code audit (read-only)

Measured 2026-12-03 over `app`, `components`, `lib`, `hooks`, `store` and `types` (tests excluded): 322 files, 47,426
meaningful lines, **9,826 (20.7 %) in repeated blocks** of 8 or more lines. Nothing was changed; each item below should be
its own small spec, with the existing tests and a browser check at 375, 768 and 1440 px.

| # | Repeated between | Size | Shared piece it would become |
|---|---|---|---|
| 1 | `components/ProductCarouselCard.tsx`, `ProductGridCard.tsx`, `ProductListCard.tsx` | 200 to 234 lines each, largely the same | One card core (image, price and sale badge, rating, wishlist, add to cart) with three layouts. Today a price or badge change is made 3 times |
| 2 | `app/product/[slug]/ProductDetailClient.tsx` (1,185 lines) and `components/product/QuickViewModal.tsx` (611) | about 90 shared blocks | Shared gallery, variant picker and add-to-cart hooks/components |
| 3 | `login`, `register`, `forgot-password`, `reset-password` pages | about 150 shared blocks | Shared password field (show/hide, strength), error box and auth card |
| 4 | `app/privacy-policy/page.tsx` and `app/terms-and-conditions/page.tsx` | same page frame | One legal-page layout |
| 5 | `app/admin/products/new/page.tsx` and `[id]/page.tsx` | about 40 blocks | One product form used by both |
| 6 | `components/admin/CategoryTreeWithDragDrop.tsx` and `CategoryTreeWithInlineEdit.tsx` (both used) | about 45 blocks | Shared tree row |
| 7 | `components/admin/deals/*` (quantity, spend, kit forms and previews) | about 50 blocks | Shared date-range, status and preview pieces |
| 8 | `app/(protected)/user/_tabs/AccountShell.tsx` and `app/admin/orders/page.tsx` | about 40 blocks | Shared order-status display |

Planned in [058-shared-code-refactor.md](./058-shared-code-refactor.md) (2026-12-03), which supersedes this list.
Suggested order here: 1, 3, 2, then the admin items. Changing shared customer-facing components counts as a breaking change
for the owner to approve first (storefront `CLAUDE.md`).
