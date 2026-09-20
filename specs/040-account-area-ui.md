# Spec 040 — Account Area UI (Overview, Orders, Addresses, Wishlist, Settings)

**Status**: Proposed — awaiting implementation
**Branch**: `039-online-transfer-payment`
**Backend counterpart**: [`040-account-area-api.md`](../../ibd-backend/specs/040-account-area-api.md) — its **P0 must ship first**
**Depends on**: 039 (checkout, badges, receipts) · BE 040
**Created**: 2026-09-18

---

## 1. Overview / problem statement

`app/(protected)/user/ProfileClient.tsx` is a **1,560-line** single file rendering four
tabs, and it carries real defects:

- **"Save Profile" persists nothing** — `handleSave` calls
  `useUserStore().updateProfile()`, which is only a zustand setter
  (`userStore.ts:169-172`), so profile edits are lost on reload.
- **No address book**, although the checkout gate advertises "Use saved addresses"
  (`CheckoutGate.tsx:102`) — a false promise today.
- **No draft surface**: the abandoned-checkout loop is reachable only through the 6h
  recovery email; there is no in-account "continue your checkout".
- **Wishlist is client-side only** (no Prisma model) — lost with the browser.
- `userStore.inventory` is orphaned (only `ProfileClient` reads it; admin uses
  `/admin/reports`) and surfaces as a phantom "Inventory" stat.
- The Profile and Settings tabs overlap, so customers can't predict where things live.

## 2. Routes / information architecture

| Route | Tab | Status |
|---|---|---|
| `/user` | **Overview** | new — replaces the Profile tab |
| `/user/orders` | Orders | **URL must not change** — payment emails link to it |
| `/user/addresses` | Addresses | new |
| `/user/wishlist` | Wishlist | unchanged |
| `/user/settings` | Settings | unchanged |

**File split** — `ProfileClient.tsx` becomes:

```
app/(protected)/user/_tabs/AccountShell.tsx   // tab nav + sidebar pill + <children/>
app/(protected)/user/_tabs/OverviewTab.tsx
app/(protected)/user/_tabs/OrdersTab.tsx
app/(protected)/user/_tabs/AddressesTab.tsx
app/(protected)/user/_tabs/WishlistTab.tsx
app/(protected)/user/_tabs/SettingsTab.tsx
```

`_tabs/` is a private folder (never routed). The four page files stay thin — metadata
plus their tab component. Shared pieces (`ReceiptReUploadModal`, status maps) move with
them.

## 2.1 Non-goals

Avatar upload or any avatar change · billing-address picker · adopting a guest draft
into an account on login · deleting `PUT /users/password` / the `updatePassword()`
action (kept, documented as reserved).

---

## 3. Overview tab + sidebar pill

**Draft card — "Continue your checkout"** (only when signed in *and* an active draft
exists; `GET /users/me/draft` → `200` with `data: null` hides it):

- Summary: item count, total, "saved X ago", "expires in Xh" countdown, up to 3
  product thumbnails (unavailable items greyed with a "no longer available" tag).
- **Resume** → `POST /users/me/draft/resume` → `router.push('/checkout?resume=' + token)`.
  The checkout's existing resume flow rebuilds the cart from the revalidated snapshot
  and shows the change banners (price/stock/promo/shipping).
- **Discard** → `DELETE /users/me/draft` → card and pill disappear.
- **Confirm before Resume when the cart is non-empty** ("Resume replaces your current
  cart") — reconcile mirrors the draft snapshot exactly, so anything not in the draft
  is dropped.

**Sidebar pill** (in `AccountShell`, visible from every tab):
`Resume checkout · N items · Rs. X` → navigates to Overview, where the card lives.
Hidden when there is no draft or the visitor is a guest. This is what actually
recovers the sale — the Overview card alone is only visible if the customer goes
looking for it.

**Other Overview content**: latest order card (status pill → Orders tab), quick stats
(orders count, wishlist count — the phantom `inventory` stat is removed), and a
"profile incomplete" nudge (e.g. missing phone number → Settings). The profile
card's **City** and **Address** rows (added 2026-09-21) are display-only, sourced
from the address book's default entry (fallback: first saved) — the profile API
has no address/city fields, so they show "—" when nothing is saved.

## 4. Orders tab

- **"Order again"** — re-add every item (`productId`/`variantId`/`quantity`) to the
  cart and navigate to `/cart`. The single biggest convenience win for repeat buyers.
- Render **all** items (drop the "2 shown + N more" collapse) — the reason customers
  called the page "incomplete".
- Hide `Estimated delivery` when null instead of showing an empty field.
- Keep everything that already works: AA-audited status badges, rejection reason,
  receipt thumbnail + re-upload modal, status timeline, admin note.

---

## 5. Addresses tab (new)

CRUD cards over the activated `/users/addresses*` endpoints
(`getUserAddresses` / `addAddress` / `updateAddress` / `deleteAddress` from
`app/actions/user.ts` — the actions already exist):

- Card shows recipient, phone, address lines, city/state/postal/country and a
  **Default** badge.
- "Set as default", edit, delete (confirm dialog).
- Empty state with a "add your first address" CTA.
- Field set mirrors checkout exactly: `fullName, phoneNumber, addressLine1,
  addressLine2, city, state, postalCode, country`.

## 6. Settings tab

- **Profile form → `updateUserProfile()`** with success/error toasts. This is the
  persistence fix: today the form writes only to the zustand store.
- Password unchanged — `/auth/change-password` (OAuth-aware + reuse prevention).
  `updatePassword()` from `app/actions/user.ts` stays unused and is documented as
  reserved (see BE 040 §6).
- **Delivery address (added 2026-09-21) — display-only.** The profile API has no
  address/city fields, so Settings shows the address book's default entry
  (recipient, phone, lines, **city**, state/postal, country) read-only, with a
  "Manage addresses" link to `/user/addresses` and an empty-state CTA when none
  is saved. No inputs here by design — an editable city/address field could
  never persist.
- **Avatar untouched**, per decision.
- Danger zone (delete account) unchanged.

## 7. Wishlist — server-backed for signed-in customers

- New `store/wishlistStore.ts`; wishlist state moves **out of `useCartStore`**.
- **Authenticated**: server-backed via `GET/POST/DELETE /users/me/wishlist`; the
  server is the source of truth, so the wishlist survives devices and browsers.
- **Guests**: localStorage exactly as today, plus a **"Saved on this device"** label
  so the UI never implies more than it delivers.
- **Login**: one-time merge (local → server, de-duplicated by the endpoint's
  idempotent add), then local is cleared and the server list wins.
- **Logout**: local list cleared — an account wishlist never leaks to the next person
  on a shared device.
- Merge runs from `AuthSync` on session change.

---

## 8. Checkout — saved shipping address (authenticated)

- Shipping step shows **address radio cards** (default preselected) above the manual
  form, plus **"Add new address"** (inline form) and a
  **"Save to my address book"** checkbox on the manual form — so the book grows from
  normal checkouts.
- Selecting an address copies its fields into the existing form state — **no schema
  change** (`Order.shippingAddress` is a JSON snapshot column parsed with
  `JSON.parse` in `order.service`).
- Guests see the manual form exactly as today, unchanged.
- `CheckoutGate.tsx` "Use saved addresses" becomes a true statement.

## 9. Guest "email me my saved checkout" (P3 — needs BE P2)

- On the checkout gate: email field + honeypot, submitting to
  `POST /orders/draft/send-link`.
- The response is generic either way ("If a saved checkout exists for that address,
  we've emailed you a link") — the endpoint must not reveal which emails have active
  carts.

## 10. Store changes

- `userStore`: remove `inventory` (and `addProduct`/`updateProduct`) — only
  `ProfileClient` reads it and the admin area uses `/admin/reports`.
- New `wishlistStore` (§7); `useCartStore.wishlist` and its helpers removed after the
  migration.
- New server actions: `getMyDraft`, `resumeMyDraft` (mints a token),
  `discardMyDraft` in `app/actions/draftOrders.ts`; wishlist actions in a new
  `app/actions/wishlist.ts`.

## 11. Phases

| Phase | Scope | Depends on |
|---|---|---|
| **P1** | §2 IA split + §3 Overview/pill + §4 Orders + §5 Addresses + §6 Settings + §7 Wishlist | BE 040 P0 |
| **P2** | §8 checkout address picker | BE 040 P0 |
| **P3** | §9 guest link form | BE 040 P2 |

## 12. Cross-cutting requirements

- **Contrast**: every new badge/chip/panel uses the AA-audited palette from the
  TC-088 fix (`red-700`/`orange-700` on their `-50` tints; `amber-700`, `emerald-700`,
  `indigo-700`, `blue-700`, `green-700` as mapped) — no new pair ships unmeasured.
- **No regression**: receipt re-upload, rejection reason display, order timeline and
  the payment emails' `/user/orders` deep link must keep working.
- All fetches go through server actions with the standard `ApiResponse` envelope.

---

## 13. Test cases

> Runnable, step-by-step version with Pass/Fail tracking:
> **`specs/040-account-area-ui-TEST-CASES.md`**. The table below stays as the concise reference.

| ID | Test | Expected |
|---|---|---|
| TC-040-F-001 | IA | 5 tabs render; deep links (`/user/addresses`, …) land on the right tab |
| TC-040-F-002 | Stable URL | `/user/orders` still resolves to the orders tab (payment-email links) |
| TC-040-F-003 | Draft card | hidden with no draft (`200`, `data: null`); shows count/total/age/expiry/thumbnails when present |
| TC-040-F-004 | Resume | navigates to `/checkout?resume=…`; cart rebuilt with revalidated totals + change banners |
| TC-040-F-005 | Discard | card and pill disappear |
| TC-040-F-006 | Pill | visible on every tab while a draft exists; hidden for guests; navigates to Overview |
| TC-040-F-007 | Order again | re-adds every item with its variant and routes to `/cart` |
| TC-040-F-008 | Orders detail | all items listed; `Estimated delivery` hidden when null |
| TC-040-F-009 | Addresses | create / edit / delete / set-default; only one default; validation errors surfaced |
| TC-040-F-010 | **Profile persistence** | saving the profile survives a full page reload (regression for the lost-edit bug) |
| TC-040-F-011 | Wishlist | signed-in add/remove persists across reload and device; guest stays local with the "Saved on this device" label; login merges once, logout clears |
| TC-040-F-012 | Checkout picker | default address preselected; selection fills the form; save-to-book creates an address; guest path unchanged |
| TC-040-F-013 | Guest link form | generic response either way; the link arrives by email and resumes |
| TC-040-F-014 | Contrast | every new badge/chip/panel passes the AA audit |
| TC-040-F-015 | No regression | receipt re-upload, rejection reason, timeline, email deep links all still work |

---

## 14. Verification

- `npx tsc --noEmit` → exit 0
- `npm run build` → exit 0 (`Compiled successfully`, route table intact — one new
  `/user/addresses` route)
- Contrast re-audit on the new surfaces

---

## 15. Effort estimate

| Item | Days |
|---|---|
| IA split into `_tabs/` + `AccountShell` | 0.75 |
| Overview tab + draft card + sidebar pill | 0.75 |
| Orders tab (order again, all items, null delivery) | 0.5 |
| Addresses tab (CRUD + default) | 0.75 |
| Settings persistence fix | 0.25 |
| Wishlist store + server sync + guest label | 0.75 |
| Checkout address picker (P2) | 0.75 |
| Guest link form (P3) | 0.25 |
| Test cases + docs | 0.5 |
| **Total (P1 + P2)** | **4.5** |

---

## 16. Acceptance criteria

- [ ] `ProfileClient.tsx` gone; five tab components + `AccountShell` in place
- [ ] Profile edits survive a reload
- [ ] Address book CRUD live and preselectable at checkout
- [ ] Draft card + pill visible for signed-in customers with an active draft
- [ ] Wishlist survives devices for signed-in customers; labelled local for guests
- [ ] Checkout gate's "Use saved addresses" is true
- [ ] All new UI passes the WCAG AA contrast audit
- [ ] Both builds clean; no `/user/orders` URL change




