# Spec 061: Failed requests must not go unhandled

Started 2026-12-05 from a production Sentry report. Storefront only: no backend change, no migration, no new setting.
(Number 060 is the delivery-prices-by-region spec.)

## §1 The report

`TypeError: Failed to fetch (iqbalbookdepot.com)` while on `/admin/orders`; on some event Chrome showed its
"temporarily down" page, and a reload worked. The Sentry event's breadcrumbs and Chrome's `ERR_…` code were not
available.

A server action is a `fetch` to the storefront itself. When that request gets no answer (or an answer that is not an
action result, as after the session ends), the call **rejects** in the browser, whatever the action returns on the
server. A caller without a `catch` leaves the rejection unhandled.

## §2 Admin order list

- "Mark Payment Collected" had no error handling and threw exactly the reported error. It now shows a message, and the
  question stays open for another try.
- "Copy ID" without a clipboard threw as well; it now shows a message.

With the whole site unreachable, a product link inside an order falls back to a full page load, which gives Chrome's
error page. That is the connection, not this code.

## §3 A failed refresh keeps the admin order list (owner)

A refresh that gets no answer, or is refused, no longer empties the list: the orders stay, with "Could not refresh the
orders" and the time of the list shown. The next good answer clears it. The same holds for the Refresh button. With
nothing loaded yet the page says the orders could not be loaded, not that there are none.

## §4 Audit of customer flows (owner)

Every browser-side server action call, sign-out, `fetch`, clipboard and share call was listed for a missing `catch`,
then read with its callers. The backend needed nothing: Express 5 catches a rejected route handler, and the
`no-floating-promises` lint rule passes.

| Where | Before, with no answer | Now |
|---|---|---|
| Add to cart (no option chosen) | Button stuck on "Adding..." | Message; button works again |
| Checkout: guest's security token | Never fetched again; the order could not be placed | Retried (5s, doubling to 60s) and when back online |
| Checkout: delivery options | Never fetched again; the order failed with "Validation failed" | Retried every 10s and when back online |
| Checkout: email check | Spinner stayed | Stops |
| Checkout: saving a new address | Unhandled | Step continues |
| Checkout: restoring a saved checkout | Empty checkout, nothing said | "We could not restore your checkout", Try again |
| Checkout: saving the draft | Unhandled | Logged; the next change tries again |
| Receipt re-upload | Stuck submitting; the window could not be closed | Message |
| Bulk order / school list form | Unhandled, nothing said | Message with WhatsApp |
| Account: default address, receipt picture, copy order ID | Unhandled or stuck | Message, or the loader ends |
| Sign out (account page, phone menu, ended session) | Unhandled; account page stuck on "Signing Out..." | Message; still signed in |
| Offer page "Show more" | A rejection inside a transition reaches the error screen | The page's own retry |
| Online payment (switched off today) | Panel stuck | Counted as "unknown", never as failed |
| A page that throws while drawing | Bare "Application error" | `app/error.tsx`: Try again, header and footer kept, reported to Sentry |

Not changed:
- A link to another page with the connection down still ends on the browser's own error page.
- (Other admin screens and the Place Order wording: done afterwards, §5 and §6.)

A new call to a server action from the browser needs a `catch`.

`lib/noAnswer.ts` has `answered(call)`, which turns the rejection into the failure answer actions already give.

## §5 Place Order with a lost connection (owner)

Both losses are covered: browser to storefront (the call rejects) and storefront to shop (`NETWORK_ERROR`). The
shopper sees "Connection lost" with: "We lost the connection while placing your order. Check your internet, then press
Try Again without changing anything. Your order will not be placed twice." The window's steps no longer suggest
clearing the cart, which would have made a different order.

The promise rests on spec 050 §3: an unchanged order is sent again with the same idempotency key (kept for the
browser tab, 24 hours on the backend), and the backend returns the order it already made. Changing the order, or
closing the tab, starts a new attempt.

## §6 The other admin screens (owner)

Of about 50 admin calls first listed as having no `catch`, **24 were real**; the rest were already caught one level up
(brands, deal switches, copies and previews, manual orders, reviews).

| Screen | Before, with no answer | Now |
|---|---|---|
| Payment verification, both tabs | Unhandled; spinner stayed | Message and Retry; a refresh keeps the list (not a list for other filters). Approve and Reject say so |
| Categories | Spinner stayed; edit, delete, photo and reorder unhandled | Message; "could not be loaded" with Try again, never "No categories found" |
| Deals | A list reload after saving could go unhandled | Each list answers for itself and keeps what it showed |
| Features, campaign picture, courier suggestions, chosen product names | Unhandled or stuck | Message, or asked again |
| Products: delete, images, bulk options | Unhandled | Message |
| Orders, products, users lists | Showed "Failed to fetch" | "No answer from the server…" |

Also fixed on the way: a **refused** image upload or delete threw into a component that does not catch it, and the
payment list's Retry did nothing on page 1.

## §7 A restore with no answer, with the guest/login fork on (owner)

With `NEXT_PUBLIC_ENABLE_CHECKOUT_GATE=true`, a signed-out shopper opening a saved checkout link saw the fork first;
"We could not restore your checkout" appeared only after choosing guest. The fork now shows that message and its
**Try again** above the two choices (`CheckoutGate` takes a `notice`). Both choices stay, and logging in keeps the
link. Unchanged: the "expired" and "nothing left to restore" messages still come after the choice.
