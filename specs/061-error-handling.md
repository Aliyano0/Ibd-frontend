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
