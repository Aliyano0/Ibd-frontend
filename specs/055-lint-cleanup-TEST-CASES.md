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

## 9. Feature flows run again (2026-12-04)
Production build, local backend on a throwaway copy of the local database, signing `enforce`, mail to a local catcher,
background jobs off (the cart-email and review-invite jobs were run by hand once each).

### Saved checkout
| # | Flow | Widths | Result |
|---|---|---|---|
| 68 | Signed-in shopper leaves at the payment step; resumes from the account; orders; the draft is removed | 375 | ✅ |
| 69 | Guest opens the emailed link in a clean browser and orders without typing anything again | 375, 1440 | 🔧 fixed, §10 |
| 70 | Signed-in shopper opens the emailed link directly and orders | 375 | 🔧 fixed, §10 |
| 71 | New storefront against the older API: opens on step 1 with the empty email field; order goes through | 375 | ✅ |
| 72 | Price changed since saving: the shopper is told and the new total is charged | 375 | ✅ |
| 73 | Expired link and made-up link: message and "Start Fresh Checkout" | 375 | ✅ |
| 74 | An account's emailed link on a signed-out device places a guest order under that email | 375 | ✅ see §11 |

### Review links
| # | Flow | Widths | Result |
|---|---|---|---|
| 75 | Delivering an order schedules one invite 3 days ahead; the job mails a link that expires in 7 days | 1440 | ✅ |
| 76 | Guest reviews from the link; it waits as pending; the link offers no second review; a changed link is refused | 375 | ✅ |
| 77 | Admin approves; the product page and its review list show it on the next visit | 375, 1440 | ✅ see note |

### Timed discounts
| # | Flow | Widths | Result |
|---|---|---|---|
| 78 | Admin creates a sale: 95% refused, create held until a preview; product page and shop card change at once | 375 | ✅ |
| 79 | Guest buys at the sale price; the order line keeps the sale price, the regular price and the sale's name | 375 | ✅ |
| 80 | Sale switched off while a shopper is on review: told the new total; the second press charges it | 375 | ✅ |
| 81 | Sale ends while the product page is open: the price goes back without a reload; the cart charges the regular price | 375 | ✅ |
| 82 | New campaign, a sale moved into it: the campaign page lists the product; an unknown address is 404 | 375 | ✅ |
| 83 | New quantity deal shows its tier on the product page; signed-in order with a quantity price and spend and save is stored at the shown total | 375 | ✅ |

### Kits
| # | Flow | Widths | Result |
|---|---|---|---|
| 84 | Admin builds a kit with a colour the shopper chooses; it is listed | 375 | ✅ |
| 85 | Guest: add held until a colour is chosen; quantity; delete stays deleted after reload; order; part lines add up to the kit price; stock goes down; tracking shows the kit | 375 | ✅ |
| 86 | Signed-in: saved to the account; quantity; double-click delete; delete while adding; order listed in the account | 375 | ✅ |
| 87 | A part sells out: the cart says which and holds the checkout button | 375 | ✅ |
| 88 | Admin switches the kit off: its page is 404 and it leaves the list | 375 | ✅ |

Note on cache checks: this machine's clock drifts from Node's monotonic clock, so a local production server that has
run for a while stops honouring cache clears (case 77 first looked like a fault; after a restart it passed). Run cache
checks on a freshly started server, or with a test-only preload that makes `Date.now` use the monotonic clock. The
preload makes signed calls fail after a few minutes.

## 10. A reopened checkout had no email (2026-12-04)
A saved address has no email, so a checkout reopened from the emailed link showed every step complete, and "Place
Order" answered only "Please fix the errors before submitting": the empty field was back on step 1. It also could not
save the guest's draft again. The same code is on `origin/main`.

Fix: the API now returns the shopper's email with a resumed draft (backend spec 058) and the form takes it. With an
older API the checkout opens on step 1 instead. Checks: lint (0), format, typecheck, 77 files / 857 tests, build.
Unit: `tests/unit/checkout-resume-email.test.tsx`. Browser: cases 69–71.

## 11. Seen, not changed
- An order placed between an admin price change and the next view of that page can leave the old page up for one more
  view; the view after it is right, and cart and checkout always use the server's price. Seen twice on the local server;
  not checked on Vercel.
- An account's saved draft stays (until its 72 hours end) when the order is placed signed out from its link.
- A signed-in shopper who opens `/checkout` directly gets an empty form; after visiting the account page it is filled.
- The review confirmation does not say the review waits for approval.
- The sold-out kit message misses a full stop: "Only 0 available Change the quantity or remove it to continue."
- The footer still offers "Cards & JazzCash" while XPay is off.

## 12. Open follow-ups: not tested
Added 2026-12-04 at the owner's request. Close a row by running it and writing the date and result.

| ID | Not tested yet | What it needs | Status |
|---|---|---|---|
| F1 | XPay card and wallet payment | Live credentials (XPay is parked) | Open |
| F2 | Bank-transfer receipt upload, also on a resumed checkout | A test upload target (Cloudinary is off locally) | Open |
| F3 | Receipt re-upload in the browser (has a unit test) | Same as F2 | Open |
| F4 | Saving the profile form in the browser | A local run | Run 2026-12-04: faults, §13 B2, B3; fixed, §14 |
| F5 | The checkout gate's "email me my link" button | A local build with the checkout gate switched on | Run 2026-12-04: button works; §13 B1, B4, B5; fixed, §14 |
| F6 | Real email delivery: saved-checkout link, review invite (only a local catcher was used) | A test mailbox and mail settings that cannot reach customers | Open |
| F7 | A real Cloudinary upload, also after reordering pictures (upload order has a backend unit test) | A test Cloudinary cloud | Open |
| F8 | Tablet and desktop widths for the §9 flows that ran only at 375px | A local run | Closed 2026-12-04: passed at 768 and 1440; §13 B6, B7; fixed, §14 |
| F9 | The one old page view after an order follows an admin price change (§11), on Vercel | A Vercel deployment that is not tied to production | Open on Vercel. 2026-12-04: reproduced locally, also on the real app, and cause found, §15. 2026-12-05: fixed and run locally, §18 |
| F10 | Anything on production or a deployed preview | The owner's go-ahead; read-only checks on production | Open |

Phase 4 changed only comments in the payment code (F1–F3); the existing unit tests pass.

## 13. Follow-ups F4, F5 and F8 run locally (2026-12-04)
Production build, local backend on a new throwaway database, signing `enforce`, mail to a local catcher.

### Passed
| # | Case | Widths | Result |
|---|---|---|---|
| 89 | §9 cases 68, 70, 72–76 and 78–88 again; 69 and 77 also at 768 | 768, 1440 | ✅ no page wider than the screen |
| 90 | Checkout gate: a guest saves; "Email Me My Link" mails the link; an unknown address gets the same words and no mail; the fourth request in an hour is refused | 375 | ✅ |
| 91 | The emailed link with the gate on: gate first, "Continue as Guest" shows the restored checkout, order placed | 375 | ✅ |
| 92 | Gate layout | 375, 768, 1440 | ✅ |
| 93 | Profile: `+923001234567` saves and survives a reload; email is read-only | 375 | ✅ |

Case 71 (new storefront, older API) was not repeated: it is about compatibility, not width.

### Found (fixed later the same day: §14)
| ID | Fault | Detail | On the live branch? |
|---|---|---|---|
| B1 | Gate "Login to Checkout" ends on the home page after sign-in | `signIn` passes a full address and `safeCallbackPath` (spec 056) refuses it. The Google button on that page gets the same fallback (from the code; Google not run) | No: new on this branch, would ship with it |
| B2 | Profile cannot be saved for common phone numbers | The API accepts only `+923001234567` form. Registration accepts and stores `03001234567`, and such an account cannot even change its name. An account with no phone cannot either; the placeholder's spaced form is refused. The message is only "Validation failed" (also for a one-letter name) | Yes, same code on `origin/main` |
| B3 | Avatar URL says "Profile updated" and is never saved | The form sends only name and phone | The field is on `origin/main` too |
| B4 | "Email Me My Link" cannot be reached with an empty cart | `/checkout` goes to `/cart` first, as on a new device | Not checked |
| B5 | "Email Me My Link" finds only guest checkouts | An account holder's address gets the same "we've emailed you a link" and nothing arrives. Choosing Login after opening a reminder link keeps the cart but not the address | Not checked |
| B6 | Tablet layout | Admin order search is 70px wide at 768 and 62px at 1024. Signed-out header: "About us" and "Track order" wrap to two lines at 768–1024 | Likely: same markup on `origin/main` |
| B7 | A saved checkout's price notice repeats its label | "Price updated: Price updated: Osaka Tape is now Rs. 550." | Not checked |

B1, B4 and B5 matter in production only if the checkout gate is switched on there (not checked).

Cache note: a test-only preload `performance.now = () => Date.now() - performance.timeOrigin` kept cache clears and
signed calls both working for the whole run.

## 14. Faults B1–B7 fixed, and B8 (2026-12-04)
Owner: fix all, and remove the avatar field.

| ID | Fix |
|---|---|
| B1 | The gate sends the shopper to `/login` with a path to come back to; from an emailed link, back to that link |
| B2 | The settings form accepts the usual ways of writing a number, sends the API's form, leaves out an empty phone for an account without one, and names the wrong field. A saved number cannot be erased |
| B3 | The avatar URL field is removed. The picture is still shown |
| B4 | While the gate is on, a signed-out shopper's empty cart offers "Email Me My Link" |
| B5 | The backend also finds an account holder's saved checkout (backend spec 058); signing in returns to it (B1) |
| B6 | Header: labels stay on one line; at tablet widths "Home" is left to the logo and search is an icon below 1280px. Admin order search has its own row below 1280px |
| B7 | The price notice no longer repeats its label |
| B8 | Found while retesting: a signed-in shopper restoring a checkout got "Price mismatch" at Place Order whenever the account cart differed from it, because only the browser's cart was rebuilt. The account cart is now made to match, and the banner names anything taken out. The sign-in merge and the restore take turns. Same rebuild code on `origin/main` (read, not tried there) |

### Cases (local production build, gate on, local backend and mail catcher)
| # | Case | Widths | Result |
|---|---|---|---|
| 94 | Gate "Login to Checkout", sign in: back at the checkout | 375 | ✅ |
| 95 | Empty cart on a new device: an account holder asks for the link, it arrives; link, Login: saved checkout with address, order placed | 375 | ✅ |
| 96 | Empty cart with the link form | 375, 768, 1440 | ✅ |
| 97 | Profile: an account registered with `03001234567` changes its name; the spaced form saves; a short number, a one-letter name and an erased number are named under their field and nothing changes; an account with no phone changes its name | 375; error layout also 768, 1440 | ✅ |
| 98 | No avatar field | 375 | ✅ |
| 99 | Header, signed out and in: every label on one line, nothing past the edge | 768, 834, 1024, 1100, 1280, 1440 | ✅ |
| 100 | Admin order search width: 325, 686, 678, 318, 438px | 375, 768, 1024, 1280, 1440 | ✅ |
| 101 | Price notice appears once: guest, and signed in with the line in the cart | 375 | ✅ |
| 102 | Restore with other items in the account cart: from the account page, and from the link after Login; order placed | 375 | ✅ |
| 103 | Restore from the link while signed in with other items: account cart matched, removal named, still matched after a reload | 768, 1440 | ✅ |
| 104 | A checkout with a kit restored while signed in, account cart empty and different; order placed | 375 | ✅ |

Unit tests: `profile-form.test.ts`, `saved-checkout-link.test.tsx`, `resume-account-cart.test.tsx`,
`checkout-resume-email.test.tsx`.

### Not covered
- Google sign-in from the gate (B1): the path it is given is now accepted (from the code); Google was not run.
- Seen, not changed: after a restore, once the checkout has saved itself again on the payment step, reloading the
  same link says "This checkout link has expired". The cart stays. The save issues a new link (from the code).

## 15. F9: the old page after an order follows a price change (2026-12-04)
Run on a throwaway app with the storefront's `lib/cache.ts` unchanged and the same Next version (16.4.6), as a local
production build, once with a tagged `fetch` and once with a tagged cached value: same results. Each case 3 times.

| # | Events, then two views of the cached page | Result |
|---|---|---|
| 105 | Price change | new at once |
| 106 | Price change, then an order | ❌ old once, then new |
| 107 | Order, then price change | new at once |
| 108 | Price change, then an order that clears at once (fix A, tried only in the throwaway app) | new at once |
| 109 | Price change, then an order that refreshes a tag of its own, `stock` (fix B, likewise) | new at once |

**Cause** (Next's local tag record, `file-system-cache.js`): a tag holds one expiry time. The admin save sets it to
now; the order's `revalidateTag("catalog", "max")` then moves it far into the future, so a page cached before the
price change counts as only stale and is served once more.

**Reach (from the code, not run):** every order write in `RULES` that refreshes in the background, for any product;
each cached catalogue page not viewed in between; and a timed sale starting or ending, which clears the same tag.

### Real storefront and backend (same day, local Docker database)
Production build, signing `enforce`. The admin saves a price on the product screen; the order is a guest cash order for
**another** product. Then the changed product's page and the product list are viewed twice. 3 runs each.

| # | Events | Code | Result (page and list) |
|---|---|---|---|
| 110 | Price change | as it is | new at once |
| 111 | Price change, then an order | as it is | ❌ old once, then new |
| 112 | Order, then price change | as it is | new at once |
| 113 | Price change, then an order | fix B, tried and then removed | new at once |
| 114 | A price changed straight in the database, then an order | fix B | old once, then new: orders still refresh pages |
| 115 | The same change without an order | fix B | stays old, as expected |

Fix B as tried (`lib/cache.ts` only): a `stock` tag; `cachedFetch` adds it to every `catalog` read; the order rules
(`/orders`, cancel, admin order status and payment, manual order) clear `stock` in the background instead of `catalog`.

**Not fixed.** 2026-12-04: the owner had it recorded in backend spec 062 §8 (phase 0 of the email rework). **Vercel has its own cache, so these runs do not show what Vercel does.**

## 16. B9: "Cancel Order" on the account page cancelled nothing (found and fixed 2026-12-05)

The owner reported it on the live site. The button asked with the browser's `confirm` box, waited one second without
calling the server (a `TODO` left in July 2026) and then said "Order cancelled successfully" with `alert`.

Fix: new `app/(protected)/user/_tabs/CancelOrderDialogs.tsx` asks in the site's own dialog, calls the existing
`cancelOrder` server action with the reason "Cancelled by customer", shows what the backend answered and reloads the
order list. `ConfirmDialog` gained `hideCancel` for the one-button result. No backend change: the backend lets a
customer cancel their own `PENDING` or `CONFIRMED` order and puts the stock back. It lets them do so for a paid
`CONFIRMED` order too, and refunds stay a staff task.

Automated: `tests/unit/cancel-order-dialogs.test.tsx` (6). Browser: production build, local backend on a copy of the
local Docker database, signing enforce, signed-in customer, cash on delivery orders.

| # | Case | Result |
|---|---|---|
| 116 | Cancel Order asks first in a page dialog naming the order (375) | ✅ |
| 117 | "Keep order" changes nothing; Escape does the same (768, 1440) | ✅ |
| 118 | Confirming cancels: status `CANCELLED`, reason stored, stock put back | ✅ |
| 119 | The success dialog stays while the list reloads; the card then says Cancelled and has no cancel button, also after a page reload | ✅ |
| 120 | Staff moved the order to `PROCESSING` while the page was open: "Order not cancelled" with the backend's reason, nothing changed, list refreshed | ✅ |
| 121 | A double click on confirm cancels once | ✅ |
| 122 | No browser `alert`/`confirm` box and no page error in the whole run | ✅ |

Not tested: a paid bank-transfer or XPay order; the live site.

Seen, not changed: "Download Invoice" on the same screen only shows an `alert` saying it is not built yet, and
"Reorder" reports its result with `alert`.

## 17. "Reorder" on the account page: dialog, and B10 (2026-12-05)

**Dialog (owner request).** The result is now said in the site's own dialog instead of `alert`
(`user/_tabs/ReorderResultDialog.tsx`). `ConfirmDialog` now keeps line breaks and scrolls a long message.

**B10, found while testing it.** Reorder put the items in the browser's cart only. A signed-in shopper's order is built
from the account's cart, so going on to checkout without reloading the page ended in "Order Failed: Cart is empty".
The live site has the same code. Fix: `addToBothCarts` (`lib/accountCart.ts`) adds each line to the account's cart
first and shows it in the browser only if the account took it; a refused line is named in the dialog with the
server's reason.

Automated: `tests/unit/reorder-result-dialog.test.tsx` (8). Browser: production build, local backend on a copy of the
local Docker database, signed-in customer.

| # | Case | Result |
|---|---|---|
| 123 | Reorder before the B10 fix: account cart stays empty, Place Order fails "Cart is empty" | ❌ reproduced |
| 124 | Reorder answers "Added to your cart" in a page dialog; OK closes it (375) | ✅ |
| 125 | The item is in the account's cart at once | ✅ |
| 126 | Cart, then checkout without a reload: the order is placed | ✅ |
| 127 | Product with no stock left: "Nothing was added to your cart" with the reason, account cart unchanged | ✅ |
| 128 | The dialog fits at 768 and 1440; Escape closes it; no browser `alert` and no page error | ✅ |

Not tested in the browser: an order with several items, with a size or colour, or with a kit; the live site.

Seen, not changed (from the code, not tested): reordering an order that had a kit adds its items one by one at their
normal prices. "Download Invoice" still shows an `alert`; it is up for discussion in backend spec 062 §9.

## 18. F9 fixed: the old page after a price change and an order (2026-12-05)

Fix B of §15 (`lib/cache.ts`): new `stock` tag; `cachedFetch` adds it to every `catalog` read; the order rules
refresh `stock` in the background and no longer touch `catalog`. This also covers a timed sale starting or ending
(`/api/revalidate-catalog` expires `catalog`, which an order can no longer undo; from the code, not run).

Automated: `tests/unit/cache-invalidation.test.ts` (order rules, `cachedFetch` tags).
Browser: production build, local backend, temporary local database, signing `enforce`.

| # | Case | Result |
|---|---|---|
| 129 | Before the fix: admin saves a price, a guest orders another product, view the changed product | ❌ old once, then new (3 of 3) |
| 130 | The same after the fix | ✅ new on the first view (3 of 3) |
| 131 | A price changed straight in the database stays hidden until an order, then appears | ✅ orders still refresh pages |

Not tested: Vercel.

## 19. Footer payment list (2026-12-05)

`components/Footer.tsx` asks the backend (`/payments/xpay/config`) and lists online payment only while it is enabled
(`footerOnlineLabel`, `lib/securePayments.ts`). No answer means not listed. The answer is cached for a day, so pages
keep their lifetime; saving any switch in Admin → Features asks again at once. **So after XPay is switched on or off
on the backend, save a switch in Admin → Features, or wait up to a day.** The homepage "Pay online, safely" section
still follows `NEXT_PUBLIC_ENABLE_SECURE_PAYMENTS`. FAQ, shipping and terms pages still name cards and JazzCash.

Automated: `tests/unit/footer-payments.test.tsx` (7).

| # | Case | Widths | Result |
|---|---|---|---|
| 132 | XPay off: only cash on delivery and bank transfer, nothing past the edge | 375, 768, 1440 | ✅ |
| 133 | XPay on (made-up local credentials): unchanged until a switch is saved, then "Cards & JazzCash", also on `/faq` | 375, 768, 1440 | ✅ |

## 20. Reloading a restored checkout (2026-12-05)

Cause: the first automatic save after a restore issued a new token, ending the link in the address bar and the email.
Fix: a checkout opened from a link sends `resumeToken` with each save, and the backend keeps it when it is that
draft's current token (backend spec 058). A reminder email or "Continue your checkout" still issues a new link.

Automated: `tests/unit/resume-checkout-link.test.tsx` (saves with and without the token); backend
`draft-resume-token.db.test.ts`.

| # | Case | Widths | Result |
|---|---|---|---|
| 134 | Before the fix: restore, wait for the save, reload | 375 | ❌ "This checkout link has expired" |
| 135 | After: reload shows the payment step again | 375 | ✅ |
| 136 | The same link on a third device after the saves; order placed; saved checkout cleared | 768 | ✅ |

## 21. An account's checkout link opened signed out (2026-12-05)

The backend now says `draftOrder.accountCheckout`. For a signed-out shopper the checkout shows only "Sign in to finish
your checkout" (before the guest/login fork), restores nothing, saves nothing and leaves the cart alone. Signing in
returns to the same link. (No guest button at first; added the same day, §24.)

Automated: `tests/unit/resume-checkout-link.test.tsx` (sign-in state, restore after sign-in, guest checkouts, link).

| # | Case | Widths | Result |
|---|---|---|---|
| 137 | Before the fix: the link signed out reaches payment, and the order is saved without the account; the saved checkout stays | 375 | ❌ |
| 138 | After: the sign-in screen, nothing past the edge | 320, 375, 768, 1440 | ✅ |
| 139 | Sign in from it: back at the link on the payment step; the order belongs to the account; saved checkout cleared | 375 | ✅ |

Not tested: Google sign-in from that screen.

## 22. Signed-in shopper opening `/checkout` directly (2026-12-05)

The form read the profile only when first drawn, before sign-in had loaded. `useCheckoutForm` now fills empty delivery
fields when the profile arrives; it never writes over a field the shopper changed, and ignores a stored profile whose
email is not the session's.

Automated: `tests/unit/resume-checkout-link.test.tsx` (three cases).

| # | Case | Widths | Result |
|---|---|---|---|
| 140 | Before the fix: opened directly, name and email empty (filled when coming from the cart) | 375 | ❌ |
| 141 | After: name and email filled both ways | 375 | ✅ |

## 23. Sold-out kit warning (2026-12-05)

`kitProblem` (`lib/cartKits.ts`) adds the full stop when the server's reason has none.

| # | Case | Widths | Result |
|---|---|---|---|
| 142 | A kit part sold out: "…Only 0 available. Change the quantity or remove it to continue." | 375 | ✅ |

## 24. Guest option and other accounts on an account's saved checkout (2026-12-05, owner)

- **Continue as guest** on the sign-in screen, for someone who cannot sign in. The backend turns the saved checkout into
  a guest checkout under the account's email (backend spec 058): the link and reloads keep working, ordering clears it,
  and the account no longer shows it. The screen says so. A guest order is not listed in the account.
- **Signed in to a different account:** nothing is restored or saved. The screen offers "Sign out and continue" (back
  to the link; this device's cart is emptied so it cannot be merged into the other account, and the signed-out account
  keeps its own) or "Go to my own checkout". The owner's email is not shown. The match is by email, ignoring case.

Automated: `tests/unit/resume-checkout-link.test.tsx` (guest, failure, expiry, other account, sign-out).
Browser: production build, local backend, temporary local database, signing `enforce`, gate off and on.

| # | Case | Widths | Result |
|---|---|---|---|
| 143 | Sign-in screen with the guest button, nothing past the edge | 320, 375, 768, 1440 | ✅ |
| 144 | Continue as guest: payment step; one guest checkout, none on the account; reload works; order placed as a guest with the account's email; no saved checkout left | 375 | ✅ |
| 145 | Sign in from the screen still gives the account its order | 375 | ✅ |
| 146 | Another account opens the link: only the other-account screen; its cart and the saved checkout unchanged; owner's email not shown | 320, 375, 768, 1440 | ✅ |
| 147 | "Go to my own checkout": own item and email, not the other's | 375 | ✅ |
| 148 | "Sign out and continue": signed out at the same link; sign in as the owner; restored and ordered; the other account's cart kept | 375 | ✅ |
| 149 | 143, 144, 146–148 with the checkout gate on: no guest/login fork after choosing guest (after a reload the fork asks again, as for any guest) | 375 | ✅ |

Not tested: Google sign-in; the live site.

Added later on 2026-12-05 (unit): "Continue as guest" with no answer says so and can be pressed again; "Sign out and
continue" with no answer keeps the cart and says so. See spec 061 (branch `fix/customer-flow-errors`) for the audit.
