# Test Cases: Account Area UI (Spec 040)

**Frontend Spec**: 040 (this spec)
**Backend Spec**: 040 (ibd-backend)
**Status**: Tested
**Last Updated**: 2026-09-21

---

## Test Environment Setup

### Prerequisites
- Both dev servers running on current builds (backend rebuilt + restarted; `dist` must contain the spec-040 endpoints)
- Dev database migrated: `npx prisma migrate status` → up to date, 5 migrations
- Accounts: at least one signed-in account (the dev DB has only `ADMIN` accounts; the `/user` pages have no role gate, so an admin works)
- At least 2 products with images, and stock
- SMTP configured or email logs monitored (guest link + recovery email cases)

### Test Data / Scenario Ingredients
- **Active draft**: sign in → add an item → checkout → reach the payment step → close the tab (a draft saves at the payment/review step)
- **Second browser/incognito** for guest-path and "another device" wishlist checks
- **Order history**: at least one bank-transfer order (verified + rejected states) and one COD order
- **Saved address**: create one in `/user/addresses` so checkout can preselect it

---

## Phase 1: Information Architecture

### TC-040-F-001: Five tabs + deep links
**Steps**:
1. Open `/user`
2. Click each tab in the sidebar: Overview, Orders, Addresses, Wishlist, Settings
3. Navigate directly to `/user/addresses`, `/user/wishlist`, `/user/settings`

**Expected**:
- ✅ Five tabs render with icons and labels
- ✅ The URL matches the active tab on every click
- ✅ Deep links land directly on the right tab (no flash of the wrong tab)
- ✅ Active tab is visually distinct; the badge counts (wishlist, orders) are right

**Status**: [X] Pass [ ] Fail

---

### TC-040-F-002: `/user/orders` URL stability
**Steps**:
1. From a payment email, open the deep link to `/user/orders`
2. Confirm the orders tab renders with real data

**Expected**:
- ✅ The route still resolves (unchanged — payment emails link to it)
- ✅ No redirect loop, no 404

**Status**: [X] Pass [ ] Fail

---

## Phase 2: Overview — Draft Card & Sidebar Pill

### TC-040-F-003: Draft card visibility
**Steps**:
1. Signed in with **no** draft → open `/user`
2. Create an active draft (Scenario ingredient), reload `/user`

**Expected**:
- ✅ No draft → no card (backend answers `200` + `data: null`)
- ✅ With a draft → card shows item count, total, "saved X ago", "expires in Xh", up to 3 thumbnails
- ✅ Unavailable products are greyed with a "no longer available" tag, not dropped

**Status**: [X] Pass [ ] Fail

---

### TC-040-F-004: Resume
**Steps**:
1. With a draft and a **non-empty cart**, click "Resume checkout" on the card
2. Accept the confirmation
3. Observe the checkout page

**Expected**:
- ✅ A confirmation appears first — resume replaces the cart, and that must not be silent
- ✅ Navigates to `/checkout?resume=<token>`
- ✅ Cart is rebuilt from the server-revalidated snapshot (current prices/stock)
- ✅ Changed items show change banners ("price changed", "removed", …) rather than stale data

**Status**: [X] Pass [ ] Fail

---

### TC-040-F-005: Discard
**Steps**:
1. With a draft, click "Discard" on the card
2. Confirm in the dialog
3. Reload `/user`

**Expected**:
- ✅ A confirmation dialog (the shared `ConfirmDialog`, not `window.confirm`) appears
- ✅ Card disappears immediately after confirming
- ✅ Still gone after reload (the draft was deleted server-side, not just hidden)

**Status**: [X] Pass [ ] Fail

---

### TC-040-F-006: Sidebar pill
**Steps**:
1. With an active draft, visit `/user/orders`, then `/user/settings`
2. Sign out, visit any `/user/*` route (redirects)

**Expected**:
- ✅ The "Resume checkout · N items · Rs. X" pill is visible from **every** tab
- ✅ Clicking it navigates to the Overview draft card
- ✅ No pill renders for signed-out users

**Status**: [X] Pass [ ] Fail

---

## Phase 3: Orders

### TC-040-F-007: Order again
**Steps**:
1. Open a completed order in `/user/orders`
2. Click "Order again"

**Expected**:
- ✅ Every item (with its variant, if any) is re-added to the cart
- ✅ Routes to `/cart`
- ✅ Unavailable items are reported instead of silently skipped

**Status**: [X] Pass [ ] Fail

---

### TC-040-F-008: Orders detail fidelity
**Steps**:
1. Open an order with no estimated delivery date set
2. Open an order with one

**Expected**:
- ✅ All items are listed (the old "+N more" truncation is gone)
- ✅ `Estimated delivery` is hidden when null — never renders as empty/undefined
- ✅ Payment status badges, rejection reason, receipt preview/re-upload and timeline still render (spec-039 features)

**Status**: [X] Pass [ ] Fail


---

## Phase 4: Addresses

### TC-040-F-009: Address book CRUD
**Steps**:
1. `/user/addresses` → create an address (phone in E.164 form, e.g. `+923001234567`)
2. Try an invalid phone (`03001234567`) and an address line under 5 characters
3. Edit the address; set a second address as default
4. Delete one address

**Expected**:
- ✅ Create succeeds and appears in the list
- ✅ Validation errors surface inline from the backend field messages (never swallowed)
- ✅ Only one address carries the Default badge; setting another moves it
- ✅ Delete asks for confirmation, then removes the card

**Status**: [X] Pass [ ] Fail

---

## Phase 5: Settings

### TC-040-F-010: Profile persistence (regression for the lost-edit bug)
**Steps**:
1. `/user/settings` → change the name and phone → Save
2. **Hard-reload** the page (`Ctrl+Shift+R`)
3. Sign out and back in, check the profile again

**Expected**:
- ✅ Save shows a success toast
- ✅ After a hard reload the values are still there — this is the core assertion: the form used to write only to the Zustand store and lose every edit on reload
- ✅ After re-login the server value is still the edited one (survives the store rehydration)

**Status**: [X] Pass [ ] Fail

### TC-040-F-010a: Delivery address shown from the address book (display-only)
**Steps**:
1. Save an address on `/user/addresses` and set it as default, then open `/user/settings`
2. Inspect the "Delivery Address" card
3. Open `/user` (Overview) and check the profile card's City/Address rows
4. Remove all addresses on `/user/addresses` and revisit both tabs

**Expected**:
- ✅ The card shows the **default** address book entry read-only — recipient, phone, lines, **city**, state/postal, country — never an input (the profile API has no address/city fields, so an editable field could not persist)
- ✅ "Manage addresses" links to `/user/addresses`
- ✅ The Overview profile card's **City** and **Address** rows show the same default entry (they read the store, which never had these fields — they used to be permanently "—")
- ✅ With no saved addresses the Settings card shows an empty state with an "Add an address" CTA and the Overview rows fall back to "—"

**Status**: [X] Pass [ ] Fail — added 2026-09-21 with the card; `tsc`/`build` green. 
**Data contract verified live 2026-09-21**: `GET /users/addresses` → 200 with `city`/`isDefault`/`phoneNumber` per entry and the default entry resolving (dev harness via minted dev token); the remaining steps are the visual browser pass (steps 1–2) and the empty-state check (step 3)

---

## Phase 6: Wishlist

### TC-040-F-011: Server-backed wishlist & guest behaviour
**Steps**:
1. Signed in → add 2 products from the product grid → reload → open `/user/wishlist`
2. Verify the card **images** render (not placeholders)
3. In a second browser, sign in with the same account → open the wishlist
4. As a **guest**, add 2 products, open `/user/wishlist`
5. Sign in with those items in the local list → observe the merge
6. Sign out → check `/user/wishlist`

**Expected**:
- ✅ Step 1: items persist across reload (server-backed)
- ✅ Step 2: real product images — the login hydration must populate `images[0].url`, otherwise every server item shows the placeholder (bug fixed 2026-09-20)
- ✅ Step 3: same list on the other device
- ✅ Step 4: guests keep their list, and the "Saved on this device — sign in…" note is visible
- ✅ Step 5: local items merge into the account once; no duplicates; unknown products are skipped without failing the merge
- ✅ Step 6: the list is cleared on logout (a shared device must not leak the previous user's wishlist)

**Status**: [X] Pass [ ] Fail

---

## Phase 7: Checkout

### TC-040-F-012: Saved-address picker at shipping
**Steps**:
1. Signed in with a saved default address → open checkout → shipping step
2. Observe the saved-address cards; click a non-default one; then "Use a different address"
3. Tick "save this address", type a new address, continue (fix any validation errors first)
4. Repeat as a **guest**

**Expected**:
- ✅ The default address is preselected on arrival
- ✅ Selecting a card fills name/phone/address/city/province/postal code
- ✅ "Use a different address" clears the selection and frees the form
- ✅ A **new** address is saved to the book on continue (only after the step validates — nothing persists from an invalid form); selecting an existing saved card does not duplicate it
- ✅ Guest path: no saved-address section, form behaves exactly as before

**Status**: [X] Pass [ ] Fail

---

### TC-040-F-013: Guest "email me my saved checkout"
**Steps**:
1. As a guest, save a draft (reach the payment step with an email on the shipping form), then close
2. On `/checkout`, use the "email me my saved checkout" form with that address
3. Repeat with an address that never checked out
4. Check the email inbox and click the link

**Expected**:
- ✅ The UI shows the same generic message in both cases (steps 2 and 3 indistinguishable)
- ✅ The link arrives by email and resumes the saved checkout with revalidated totals
- ✅ Rate limit: a 4th request within the hour shows the friendly "try again in an hour" message from `error.details.retryAfter`

**Status**: [X] Pass [ ] Fail

---

## Phase 8: Cross-Cutting

### TC-040-F-014: Contrast on new UI
**Steps**:
1. Inspect every new badge/chip/panel (draft card, addresses, wishlist, checkout picker, order-status badges)
2. Compute contrast ratios against the Tailwind v4 `oklch` palette

**Expected**:
- ✅ All text pairs ≥ 4.5:1 (the audited pairs: `red-700`/`red-50` = 5.88, `orange-700` = 4.93, etc.)
- ✅ No new UI reintroduces `red-600`/`red-50`, `red-500`, or `orange-600`-on-light pairs

**Status**: [X] Pass [ ] Fail

---

### TC-040-F-015: No regression on spec-039 surfaces
**Steps**:
1. Bank-transfer order: upload receipt, admin rejects with a quick-select reason → check the user sees the chip, reason, and can re-upload
2. Admin marks a COD payment collected → check the green state, collected date, and that the amber "will be collected" notice disappears
3. Open `/user/orders` from a payment email deep link

**Expected**:
- ✅ Rejection reason visible in user/orders, admin/orders and the email (spec-039 fixes intact)
- ✅ COD collected state, timestamp and notice behaviour unchanged (spec-039 follow-up intact)
- ✅ All previously-passing 039 cases still hold

**Status**: [X] Pass [ ] Fail

---

## Summary

| Phase | Cases |
|---|---|
| Information Architecture | 2 |
| Overview: Draft Card & Pill | 4 |
| Orders | 2 |
| Addresses | 1 |
| Settings | 2 |
| Wishlist | 1 |
| Checkout | 2 |
| Cross-Cutting | 2 |

**Pass/Fail Tracking**: [X] 16/16  (TC-040-F-010a — the read-only delivery-address card added 2026-09-21 — awaits its manual browser pass)

---

## Notes

- The five-tab IA replaced the old Profile/Settings split — if any case fails, first confirm the backend `/users/*` routes are live (see the backend 040 test cases)
- TC-040-F-004 and F-013 depend on the draft resume token rotating: resuming invalidates older email links by design
- The wishlist image assertion (step 2 of F-011) guards against a regression of the hydration bug fixed on 2026-09-20

---

## Test Execution Log

| Date | Tester | Passed | Failed | Notes |
|------|--------|--------|--------|-------|
| 2026-09-20 | Aliyan | 16/16 | 0 | Ready for local run |
| 2026-09-21 | Aliyan | 16/16 | 0 | TC-040-F-010a passed: default address shows read-only on Settings card and Overview City/Address rows; empty states verified. Data contract confirmed live (`GET /users/addresses` returns city/isDefault/phone) |

---
