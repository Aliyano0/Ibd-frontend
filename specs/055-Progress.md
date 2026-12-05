# 055 — Progress: storefront lint warnings cleanup

Spec: [055-lint-cleanup.md](./055-lint-cleanup.md)

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 0. Decisions and spec | Owner answers | ✅ done | 2026-11-28 | |
| 1. Unused values | All | ✅ done | 2026-12-03 | 436 → 368, limit 368 |
| 2. Types in actions and lib | `any` | ✅ done | 2026-12-03 | 368 → 198, limit 198 |
| 3. Types in screens and tests | `any` | ✅ done | 2026-12-03 | 198 → 73, limit 73; no `any` left |
| 4. React Hooks rules | Screen by screen | ✅ done | 2026-12-03 | 73 → 0, limit 0 |
| 5. Rules as errors | Owner approved | ✅ done | 2026-12-03 | `LEGACY_WARN` removed |
| 6. Follow-up fixes | Findings | ✅ done | 2026-12-03 | Search, variant pictures |
| 7. Unused files | Owner approved | ✅ done | 2026-12-03 | Five files deleted; live parts tested |
| 8. Product image order | Owner approved | ✅ done | 2026-12-03 | Dragging saves the order |
| 9. Bulk variant generator | Owner reported SKU errors | ✅ done | 2026-12-04 | Reproduced and fixed |
| 10. Cart sync and delete | Stale cart and delete races | ✅ done | 2026-12-04 | Eight faults reproduced and fixed |

2026-12-03: branch `chore/lint-cleanup` cut from `main`; recount 436 warnings; owner decisions recorded in the spec. No code changed yet; phase 1 is next.

### Phase 1 (2026-12-03)
- Unused imports, variables, caught errors and the commented-out team section removed. An unused image helper in
  `lib/performance.ts` deleted (no caller anywhere).
- Checked for missing features: the cart's API calls are made by the cart page and `AuthSync`.
- Found, not changed: three states were set but never shown, now removed. The header search shows "No results found"
  while it is still searching; the variant image list and the image drag have no loading or drag preview.
- Checks: format, lint (368), typecheck, 796/796 tests, build.

### Phase 2 (2026-12-03)
- Server actions: caught errors are `unknown`; the few fields read off them go through `thrownFields` (`lib/errors.ts`).
- Real types for admin product and category writes (`ProductWriteInput`, `CategoryWriteInput`) and their answers;
  `ApiResponse` now defaults to `unknown`, and error `details` are `unknown`. `lib/performance.ts` generics typed.
- One disable with its reason in `lib/api-client.ts`: the signed-out redirect is a full page load on purpose.
- Noted: nothing imports `lib/performance.ts`; typed, not deleted.
- Checks: format, lint (198), typecheck, 796/796 tests, build.

### Phase 3 (2026-12-03)
- Screens, hooks and components: caught errors are `unknown`; field handlers, variant attributes, addresses and the
  token refresh are typed. `BulkVariantInput` added to `types/api.ts`.
- Tests: typed mocks; globals are replaced with `vi.stubGlobal`.
- Checks: format, lint (73), typecheck, 796/796 tests, build.

### Phase 4 (2026-12-03)
- Pinning tests first (16, in `tests/unit/hooks-cleanup*.test.tsx`); they pass on the old code and the new.
- Rewritten, same behaviour: admin navigation is its own component and the drawer closes during render; "am I in the
  browser", window width and pointer type use `useSyncExternalStore` (new `hooks/useIsClient.ts`,
  `hooks/useIsNarrowerThan.ts`, existing `useMediaQuery`); forms reset during render (variant wizard, receipt
  re-upload, profile settings); short searches clear their results where the text changes; the verify-email failure
  for a missing token is derived; the cart's default delivery method uses the current value; functions are declared
  before the effects that call them.
- Kept, with a one-line disable giving the reason: loading on mount, browser-only storage and address reads, the
  hero's late slide mounting, and checkout, draft-order and XPay code. In checkout the only code moves are two
  declaration orders (saved addresses, delivery methods).
- `useXPayPayment`'s `resumeFromOrder` omits `orderNumber` from its dependencies. Left as is (payment code):
  `orderNumber` is only set together with `orderId`, which is listed.
- Found, not changed: `components/admin/ProductImageUpload.tsx`, `components/admin/VariantWizardModal.tsx`,
  `components/VariantSelector.tsx` and `components/product/VariantSelector.tsx` (only its tests import it) are used
  by no screen. From reading the code, `ProductImageUpload` would re-render without end if `existingImages` were left
  out.
- One commit per rewritten screen, comment-only changes together, checkout and payment last.
- Checks: format, lint (0), typecheck, 812/812 tests, build; browser journey before and after at 375px and 1440px
  ([test cases](./055-lint-cleanup-TEST-CASES.md)).

### Rules as errors and follow-up fixes (2026-12-03, owner approved)
- `LEGACY_WARN` removed from `eslint.config.mjs`; those rules and `no-unused-vars` are errors. `exhaustive-deps` and
  `no-img-element` keep Next.js's warning level, and `lint:ci` (`--max-warnings 0`) fails on them too.
- Header search shows "Searching…" until the answer for the typed text arrives. Also fixed, found by its test: a late
  answer to an older search replaced the newer results.
- Variant edit form shows "Loading images…". Also fixed: it showed the previously opened variant's pictures until the
  answer arrived, and a late answer could put another variant's pictures in the form.
- **Correction:** the phase 1 note that image dragging shows no preview was wrong. `VisualImageGrid` renders one
  (checked in the browser).
- Found by that check, not changed: dropping a product image does not reorder anything, although the screen says
  "Drag images to reorder them". The page ignores the new order (`onImagesChange` is empty). The backend can store
  `displayOrder` (`PUT /api/v1/images/:id`), so saving it is possible; alternatively remove the drag handle and tip.
- XPay is disabled; the owner will review it when live credentials arrive. The XPay note above
  (`resumeFromOrder` dependencies) belongs to that review, with the browser checks of card and wallet payment.

### Unused files and image order (2026-12-03, owner approved)
- Tests first for what is live: colour swatches, size tiles, choosing options on the product page and Quick View,
  `VisualImageGrid` and `BulkVariantWizard`.
- Deleted `components/VariantSelector.tsx`, `components/product/VariantSelector.tsx`,
  `components/admin/ProductImageUpload.tsx`, `components/admin/VariantWizardModal.tsx` and `lib/performance.ts`, the
  old selector's tests, the wizard test and the two quarantined `user-flows` cases that imported the old selector.
  Older notes (specs 023 and 025, `audits/`, root `*.md` guides) still name them.
- `createProductVariant` and `setDefaultVariant` in `app/actions/admin.ts` lost their only user with the wizard and
  were removed (owner, 2026-12-04). `app/actions/variants.ts` makes the same backend calls and is what the screens use.
- `bulkUpdateVariants`, `bulkDeleteVariants` (`app/actions/variants.ts`), `addVariantImage` and `updateVariantImage`
  (`app/actions/variant-images.ts`) had no user either and were removed (owner, 2026-12-04). The backend routes stay.
- Dragging a product picture now saves the order (`saveProductImageOrder`, `lib/imageOrder.ts`, existing
  `PUT /images/:id`): shown at once, dragging held while saving, the stored order restored with a message on failure.
  `/images/…` writes clear the catalogue cache. On touch screens the drag and delete buttons are now visible.
- Backend partner (058): new uploads go after the existing pictures, so they do not collide with a saved order. Until
  that is released, an upload can still tie with the first picture.
- Not changed: variant pictures cannot be reordered, and their uploads still number from 0.

### Bulk variant generator (2026-12-04, owner reported "SKU already exists" for colour variants)
Reproduced in the browser on the local database before changing anything:

| Fault | Seen | Cause | Fix |
|---|---|---|---|
| Same colours on a second product | `SKUs already exist: RED, GRE` | SKU was the first 3 letters of each value; SKUs are unique shop-wide | `<product SKU>-<full values>` (`lib/bulkVariants.ts`) |
| Green with Grey, Light Blue with Light Green | `Duplicate SKUs in batch` | Same 3 letters | Full values; a number is added if still taken |
| Page Count | `Validation failed` | Sent as text; the server wants a number | Whole numbers only, sent as numbers |
| Price left at 0 | `Validation failed` | No check before sending | Message under the price; Next held |
| New variants not listed until reload | List unchanged | The list loads only once | List reads again after creating |
| Reopening after success | Showed the finished run (from the code) | State reset only on Cancel | Reset after success too |

Also: the wizard reads the product's variants and leaves out combinations it already has (letter case aside), so old
short-SKU variants are not created twice; if they cannot be read, nothing is generated. A value can be added once, and
a run over the server's 50 is held with a message. Existing SKUs are not renamed.

- A variant's *Original Price* was never saved (the backend drops it on every create and update) and no shop screen
  read it. The field was removed from the bulk wizard and the add/edit variant form (owner, 2026-12-04). The product's
  own original price is unchanged; the database column and the backend validators were left as they are.
- Checks: lint (0), format, typecheck, 74 files / 835 tests, build.
- Checks after removing the field: lint (0), format, typecheck, 75 files / 837 tests, build.

### Cart sync and delete (2026-12-04, owner: stale cart and suspected delete race)
Each fault was reproduced in the browser (or, for the promo code, against the previous sync code) before the fix. The
same code is on `origin/main`.

| Fault | Cause | Fix |
|---|---|---|
| A second browser with an already bought line: "Price mismatch" on every order | `mergeCarts` kept a line the account no longer had | Such lines are dropped (kits too) |
| Deleted while the add was still saving: the line came back | The add's answer re-added it | `lib/pendingAdds`: the answer follows what the browser holds now and tells the account |
| Deleted while the cart re-synced: came back as a line the account did not have | The sync merged the cart as it was before the request | Reads the cart after the answer; removals made meanwhile stay |
| Server could not delete or change: screen said it did | `success: false` ignored | Line stays, message shown; "not found" counts as removed |
| Delete pressed twice: two requests, two messages | Nothing held the buttons | Delete and quantity buttons held while saving |
| Guest adds, signs in, deletes: stayed in the account | Lines sent at sign-in never learned their account id | The id is recorded |
| Guest gift wrap not saved to the account | Not sent at sign-in | Sent; if refused, added unwrapped with a message |
| Reload during an add left a ghost duplicate | The temporary line was saved in the browser | Dropped at the next sync |
| Signed-in reload or tab focus lost the promo code | The sync cleared the whole cart first | Only the lines are replaced |

- Checks: lint (0), format, typecheck, 76 files / 854 tests, build.

### Feature flows and the reopened checkout (2026-12-04, owner: test review links, timed discounts, kits, saved checkout)
- Review links, timed discounts (sales, campaign, quantity deal, spend and save), kits and saved checkout were run end
  to end on a local production build: test cases §9.
- Found and fixed: a checkout reopened from the emailed link had no email, so the order was refused (§10). Needs the
  backend's resume answer; works with the older API by opening on step 1.
- Seen and left as they are: test cases §11.
- Checks: lint (0), format, typecheck, 77 files / 857 tests, build.
- **Open follow-ups:** what has not been tested is listed as F1–F10 in the test cases, §12.
- 2026-12-04, later: F4, F5 and F8 run locally (test cases §13). F8 closed. F4 and F5 found faults B1–B7, listed
  there and not fixed yet; B1 is new on this branch and should be fixed before release.

### Faults B1–B7 fixed (2026-12-04, owner: fix all, remove the avatar field)
- All seven fixed, and an eighth found while retesting: restoring a saved checkout while signed in did not update the
  account's cart, so Place Order failed. Details and cases 94–104: test cases §14.
- B5 needs the backend change (backend spec 058). The rest works with the older API.
- New files: `lib/accountCart.ts`, `lib/profileForm.ts`, `checkout/components/SavedCheckoutLink.tsx`.

### B9: customer "Cancel Order" did nothing (2026-12-05, branch `fix/customer-order-cancel`)
- The button only pretended to cancel. It now cancels on the server and reports the answer in a dialog; no browser
  `confirm`/`alert`. Details and cases 116–122: test cases §16.
- Files: new `user/_tabs/CancelOrderDialogs.tsx`; `AccountShell.tsx`; `ConfirmDialog.tsx` (`hideCancel`).
- Checks: format, lint (0), typecheck, 81 files / 900 tests, build, browser run. Merged into main and pushed the same day (owner).

### Reorder: dialog and B10 (2026-12-05, same branch)
- Reorder reports in a dialog, no `alert`. B10: reordered items never reached the account's cart, so checkout failed
  with "Cart is empty"; fixed in a separate commit. Cases 123–128: test cases §17.
- Checks: format, lint (0), typecheck, 82 files / 908 tests, build, browser run. Merged into main and pushed the same day (owner).
- "Download Invoice": recorded for discussion in backend spec 062 §9; button unchanged.

### Open faults reproduced and fixed (2026-12-05, branch `fix/open-faults` from main)

Todo list, done one by one. All were reproduced first on a local production build with a temporary local database.

| # | Fault | Reproduced | State |
|---|---|---|---|
| 1 | Old price after a price change and an order (F9) | 3 of 3 | ✅ fixed, test cases §18 |
| 2 | `token-revocation.db` times out (backend) | Under heavy CPU load | ✅ fixed, backend 058 |
| 3 | `order-cancel-restock.db` fails (backend) | With a simulated backwards clock step | ✅ fixed, backend 058 |
| 4 | Footer lists "Cards & JazzCash" with XPay off | 375, 768, 1440 | ✅ fixed, §19 |
| 5 | Reloading a restored checkout says "expired" | Yes | ✅ fixed, §20 (needs the backend) |
| 6 | Account's checkout link opened signed out goes through as guest | Yes | ✅ fixed, §21 (needs the backend) |
| 7 | Signed-in shopper opening `/checkout` directly gets an empty form | Yes | ✅ fixed, §22 |
| 8 | Review confirmation does not mention approval | Yes | ➖ left as it was: spec 053 §0b forbids it |
| 9 | Sold-out kit warning lacks a full stop | Yes | ✅ fixed, §23 |
| 10 | Dev database failed migration | Checked read-only | ✅ applied on the owner’s word, backend 058 |

- Checks: format, lint (0), typecheck, 87 files / 974 tests, build, browser run.
- **Merged into local `main`; not pushed or deployed.** Backend first: §20 and §21 need it; with the older API they
  behave as before.

### Account checkout links: guest option and other accounts (2026-12-05, owner; same branch)
- "Continue as guest" on the sign-in screen; a different signed-in account is asked to sign out. Test cases §24,
  cases 143–149. Needs the backend (spec 058). With an older API the guest button only reports that it failed.
- Checks: format, lint (0), typecheck, 87 files / 981 tests, build, browser run with the checkout gate off and on.
- Todo item 10 (dev database) done: backend spec 058.
- Merged into local `main`; not pushed or deployed.

## Released (2026-12-05)
- The open faults above are live: storefront `260be56` after backend `e76d0bf`. Details in `061-Progress.md`.
