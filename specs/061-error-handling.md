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
- The admin screens other than the order list have the same gap (about 50 calls: deals, categories, brands, products,
  payment verification, reviews).
- When placing an order gets no answer, the message shown is the browser's own ("Failed to fetch"). It is handled and
  safe to retry; the wording could be friendlier.
- A link to another page with the connection down still ends on the browser's own error page.

A new call to a server action from the browser needs a `catch`.
