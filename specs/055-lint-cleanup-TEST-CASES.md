# 055 — Test cases: storefront lint warnings cleanup

Spec: [055-lint-cleanup.md](./055-lint-cleanup.md) · Progress: [055-Progress.md](./055-Progress.md)
Run on 2026-12-03 on `chore/lint-cleanup`. Browser checks used the local backend and local Docker database, with
jobs, email, XPay and Cloudinary off and Sentry blocked.

## 1. Whole-project checks
| # | Check | Expected | Result |
|---|---|---|---|
| 1 | `npm run lint:ci` | 0 warnings, limit 0 | ✅ |
| 2 | `npm run format:check`, `npm run typecheck` | clean | ✅ |
| 3 | `npm test` | all pass | ✅ 68 files, 812 tests (796 before + 16 new) |
| 4 | `npm run build` (stand-in settings) | builds | ✅ |

## 2. Behaviour pinned by unit tests
`tests/unit/hooks-cleanup.test.tsx` and `tests/unit/hooks-cleanup-screens.test.tsx`. All 16 passed on the code as it
was before phase 4 (a temporary worktree of the earlier commit) and on the code after it.

| # | Screen | Case |
|---|---|---|
| 5 | Admin shell | Current page marked, waiting reviews shown, drawer closes when the page changes |
| 6 | Variant wizard | Starts empty each time it opens |
| 7 | Receipt re-upload | Forgets the uploaded file when reopened |
| 8 | Email verification | A link without a token fails at once |
| 9 | Header search | Old results go when the text becomes too short, and do not come back stale |
| 10 | Receipt viewer | Keyboard shortcuts with a mouse, none on touch |
| 11 | Home hero | Server HTML has the autoplay controls; reduced motion removes pause after mount |
| 12 | Quick view | Nothing on the server, dialog in the browser |
| 13 | Checkout shipping | Default saved address fills the form; addresses are loaded once |
| 14 | Account sync | Profile loaded once per signed-in person, cart synced again for a new session object |
| 15 | Checkout delivery | First method selected, loaded once |
| 16 | Cart delivery | First method selected; the shopper's later choice stays |
| 17–20 | Admin categories, promo codes, shipping, variants | List loads once on opening; variants again only for another product |

## 3. Browser checks (375px and 1440px)
The same journey ran before and after the rewrites: page facts (headings, fields, selected states, text, sideways
overflow, errors) for 40 screen checks. The only difference was a relative time ("3h ago" → "4h ago").

| # | Screens in the journey | Result |
|---|---|---|
| 21 | Guest: home, products, search, quick view (open, close, reopen), product, track order with a prefilled number, verify email without a token, cart, checkout step 1 | ✅ same |
| 22 | Admin: dashboard, categories, promo codes, shipping, orders, payment verification, product edit, phone drawer | ✅ same |
| 23 | Customer: account overview, settings, addresses | ✅ same |

Interactions checked after the rewrites only, each without sideways overflow, hydration or page errors:

| # | Interaction | Result |
|---|---|---|
| 24 | Saved default address fills checkout | ✅ |
| 25 | Cart selects a delivery method by default and follows a click | ✅ |
| 26 | Search: results, then too short (gone), then results again | ✅ |
| 27 | `/products?category=school-supplies` ticks the category and opens it | ✅ |
| 28 | Category bar: bottom sheet below 1280px, hover menu above | ✅ |
| 29 | Home hero with reduced motion has no pause button | ✅ |
| 30 | Receipt viewer shortcut hint on desktop only (temporary local order, restored) | ✅ |
| 31 | Verify email with a bad token fails | ✅ |
| 32 | Guest checkout reaches the payment step with delivery priced; no order placed | ✅ |

## 4. Follow-up fixes (2026-12-03)
The new tests failed before their fixes. Afterwards all checks passed: lint (0, rules as errors), format, typecheck,
70 files / 818 tests, build.

| # | Case | How | Result |
|---|---|---|---|
| 33 | Search says it is searching; "no results" only after an empty answer; earlier results are not labelled with newer text; a late older answer is ignored; a failed request ends the search | `tests/unit/header-search-state.test.tsx` | ✅ |
| 34 | Variant form says pictures are loading; another variant's late answer is ignored; empty answer says none | `tests/unit/variant-images-loading.test.tsx` | ✅ |
| 35 | Search and variant form at 375px and 1440px with slowed requests | browser | ✅ no overflow or page errors |
| 36 | Product image drag shows a preview (1440px) | browser | ✅ preview shown; order does not change on drop (see progress) |
| 37 | Deleting a Google account (no body) through the local API | `DELETE /api/v1/auth/account` with a throwaway user | ✅ 200, account inactive |

## 5. Unused files and image order (2026-12-03)
All checks passed afterwards: lint (0), format, typecheck, 73 files / 824 tests, build. The 24 tests of the deleted
selector went with it.

| # | Case | How | Result |
|---|---|---|---|
| 38 | Swatches and tiles: chosen one marked, new choice reported, unavailable and disabled values blocked | `tests/components/product/LivePickers.test.tsx` | ✅ |
| 39 | Product page and Quick View: default option, blocked combinations, price and stock follow, chosen option reaches the cart; server-sent options not refetched; retry on failure | same file | ✅ |
| 40 | Image grid: handles, empty text, upload limit, delete after confirming; bulk wizard: combinations, failure kept open | `tests/components/admin/VisualImageGrid.test.tsx`, `BulkVariantWizard.test.tsx` | ✅ |
| 41 | Order changes, saving, stopping on refusal, invalid places; edit screen shows, saves and restores; cache cleared | `tests/unit/product-image-order.test.tsx`, `cache-invalidation.test.ts` | ✅ |
| 42 | Drag with a mouse (1440px) and by touch (375px): saved, kept after reload, shop's main picture changes; original order restored | browser | ✅ |
| 43 | Choosing a colour and adding to the cart on the product page and Quick View, 375px and 1440px | browser | ✅ |
| 44 | The 40-screen journey after the deletion | browser | ✅ only local data and relative times differ |

## 6. Bulk variant generator (2026-12-04)
All checks passed afterwards: lint (0), format, typecheck, 74 files / 835 tests, build.

| # | Case | How | Result |
|---|---|---|---|
| 45 | SKUs carry the product SKU and full values; look-alike colours differ; taken SKU gets a number | `tests/components/admin/BulkVariantWizard.test.tsx` | ✅ |
| 46 | Existing combinations left out; nothing new or unreadable list → Generate held | same file | ✅ |
| 47 | Value added once; page count whole and sent as a number; price above 0; 50 limit; empty again after success; error keeps it open | same file | ✅ |
| 48 | Variant list reads again after creating | `tests/unit/bulk-variants-screen.test.tsx` | ✅ |
| 49 | Before the fix: the four errors and the stale list reproduced | browser, 1440px | ✅ reproduced |
| 50 | After: same colours on two products, Green/Grey, light colours, page count, price 0, adding one colour, nothing new, product with old short SKUs | browser, 375px and 1440px; stored SKUs and attributes read from the local database | ✅ |
| 51 | Neither variant form asks for or sends an original price, also for a variant that has one stored | `tests/components/admin/VariantForm.test.tsx`, `BulkVariantWizard.test.tsx` | ✅ |
| 52 | Both forms without the field | browser, 375px and 1440px | ✅ |

## 7. End-to-end flows on the finished branch (2026-12-04)
Production build against a local backend with request signing `enforce`, on a throwaway copy of the local database.
Backend checks the same day: 118 suites / 2174 tests. One run failed on the 3 s `/health/db` timing test (5.8 s under
load); it passed three times alone and in a second full run.

| # | Flow | Widths | Result |
|---|---|---|---|
| 53 | Guest cash order for a colour variant, correct totals and stored variant; track it | 375, 1440 | ✅ |
| 54 | Admin bulk-creates colours; shopper buys a new one | 1440, 375 | ✅ |
| 55 | Admin: courier details, Processing → Shipped → Delivered; shopper sees status and a safe parcel link | 1440, 375 | ✅ |
| 56 | Signed-in cash order, listed in the account, account cart emptied | 375, 1440 | ✅ |
| 57 | Manual cash order | 375 | ✅ |
| 58 | Register, wrong password, forgot password, delete account | 375 | ✅ |
| 59 | Second browser still holding a line already bought in the first, then adds another and orders | 375 | 🔧 fixed, §8 |

## 8. Cart sync and delete (2026-12-04)
Checks: lint (0), format, typecheck, 76 files / 854 tests, build. Browser: production build, signing `enforce`.

| # | Case | How | Result |
|---|---|---|---|
| 60 | Two quick clicks on delete: button held, one removal message | browser, unit | 🔧 ✅ |
| 61 | Delete while the add is saving: stays deleted, also in the account; quantity changed meanwhile is saved | browser, unit | 🔧 ✅ |
| 62 | Delete while the database is paused: line stays, message shown | browser, unit | 🔧 ✅ |
| 63 | Delete while the cart re-syncs on tab focus; kit deleted while being sent | browser (line), unit (both) | 🔧 ✅ |
| 64 | Guest adds, signs in, deletes: gone from the account; gift wrap arrives; refused wrap is dropped with a message | browser, unit | 🔧 ✅ |
| 65 | Reload while an add is saving: one line | browser, unit | 🔧 ✅ |
| 66 | Valid promo code survives a signed-in reload | browser (after), unit (before and after) | 🔧 ✅ |
| 67 | Case 59 repeated: the second browser's bought line is gone and its order goes through | browser, unit | 🔧 ✅ |

All in `tests/unit/cart-races.test.tsx`.

## 9. Not covered
- XPay card and wallet payment, bank-transfer receipt upload and saved-checkout resume were not run in the browser.
  Phase 4 changed only comments there; existing unit tests pass.
- Receipt re-upload and saving the profile form were not run in the browser (re-upload has a unit test).
- A real upload after reordering was not run (Cloudinary off); the upload order has a backend unit test.
- Nothing was tested against production or a deployed preview.
