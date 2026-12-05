# Spec 061 test cases

## §1 Admin order list

Local production build, local backend, temporary local database.

| # | Case | Result |
|---|---|---|
| 1 | Collect with the request failing: message shown, question stays open, nothing unhandled, nothing for Sentry | ✅ |
| 2 | Same dialog with the network back: collected, dialog closes | ✅ |
| 3 | Collect after the session ended: nothing unhandled | ✅ |
| 4 | Copy ID without a clipboard: message | ✅ unit |
| 5 | Site unreachable: return to tab, Refresh, Update Status, Save Note, Log out: nothing unhandled | ✅ |
| 6 | Case 1 at 375px | ✅ |

## §2 Failed refresh of the admin order list

| # | Case | Result |
|---|---|---|
| 7 | Back to the tab with no answer: all orders stay, warning with the list's time (375px) | ✅ |
| 8 | Refresh button with no answer: all orders stay | ✅ |
| 9 | Answered again: warning gone | ✅ |
| 10 | A refusal keeps the list too; with nothing loaded the page does not claim there are no orders | ✅ unit |

## §3 Customer flows with the request failing

Browser: local production build at 375px, server action requests cut; Sentry reports read locally, never sent. Cases
11–18 left an unhandled error before the fix. The quote form was switched on for this build.

| # | Case | Result |
|---|---|---|
| 11 | Add to cart: message, button works, nothing unhandled | ✅ |
| 12 | Guest opens checkout with no answer, network back: the order is placed | ✅ |
| 13 | Email check ends | ✅ |
| 14 | Restore link: "could not restore" with Try again | ✅ |
| 15 | Default address: message | ✅ |
| 16 | Sign out on the account page: message, button works | ✅ |
| 17 | Phone menu log out: message | ✅ |
| 18 | Copy order ID without a clipboard: message | ✅ |
| 19 | Bulk order form: message, can send again | ✅ |
| 20 | A page that throws while drawing: our error screen, nothing past the edge, reported | ✅ |
| 21 | Normal guest order, signed-in order and sign out still work | ✅ |
| 22 | Address save, receipt re-upload, "Show more", token and delivery retries | ✅ unit |

Automated: `tests/unit/customer-request-failures.test.tsx`, `tests/unit/admin-order-actions.test.tsx`.
Not tested: online payment (switched off) beyond its existing tests; the live site.

## §4 Place Order with a lost connection

| # | Case | Result |
|---|---|---|
| 23 | The request never leaves: "Connection lost", no technical words, no order; Try Again places one (375px) | ✅ |
| 24 | The order is saved and the reply lost: same window; Try Again shows success; still exactly one order | ✅ |
| 25 | Storefront cannot reach the shop: same message; retry sends the same key | ✅ unit |

## §5 Admin screens

| # | Case | Result |
|---|---|---|
| 26 | 15 admin pages opened with their requests cut: nothing unhandled, nothing stuck loading, nothing past 375px | ✅ |
| 27 | Payment verification back to the tab with no answer: cards stay, message and Retry | ✅ |
| 28 | Delete a product, delete and upload a product image, flip a feature switch with no answer: message | ✅ |
| 29 | Categories: "could not be loaded" with Try again | ✅ |
| 30 | Normally: 12 admin pages open without errors; approving a payment works | ✅ |

Not tested in the browser: category edit, reorder, delete and photo; bulk options; campaign picture (covered by the
shared helper's tests only). The live site was not tested.

## §6 The merged build (with spec 055 §24)

| # | Case | Result |
|---|---|---|
| 31 | "Continue as guest" with no answer: says so, button usable; with the network back, payment step (375px) | ✅ |
| 32 | "Sign out and continue" with no answer on another account: "We could not sign you out", cart kept | ✅ |
| 33 | An account's link opened with no answer: "could not restore" and Try again; then the sign-in screen | ✅ |
| 34 | A held checkout read again after signing in gets no answer: the same retry | ✅ unit |
| 35 | Saved checkout by guest, owner and other account; normal orders; admin sweep; admin list refresh | ✅ |

## §7 The restore message on the guest/login fork (gate on)

| # | Case | Result |
|---|---|---|
| 36 | Link opened with no answer: message and Try again above the fork; nothing past 320, 375, 768, 1440px | ✅ |
| 37 | "Login to Checkout" from there keeps the link; choosing guest keeps the message | ✅ |
| 38 | Try again with the network back: the account's sign-in screen, saved checkout untouched | ✅ |
| 39 | Saved checkout by guest, owner and other account with the gate on and off; normal orders | ✅ |
| 40 | No message on the fork when nothing failed | ✅ unit |
