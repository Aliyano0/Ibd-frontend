# 051 — Test cases: manual orders (admin screen)

Spec: [051-manual-orders.md](./051-manual-orders.md) · Progress: [051-Progress.md](./051-Progress.md) · Backend: `ibd-backend/specs/054-manual-orders-TEST-CASES.md`

Legend: **automated** = covered by `npm test` in this repo · **manual** = needs a browser with the backend running.

## Access and navigation
| # | Case | Expect | Status |
|---|---|---|---|
| TC-01 | **New order** on Orders | opens `/admin/orders/new` | manual |
| TC-02 | Moderator opens `/admin/orders/new` | allowed (`MODERATOR_PAGES`) | automated (`tests/unit/adminAccess.test.ts`) |
| TC-03 | Customer / visitor opens `/admin/orders/new` | redirected to login / staff home | manual (proxy) |
| TC-04 | Look-alike path `/admin/ordersx` | refused for a moderator | automated |

## Order form — required fields
| # | Case | Expect | Status |
|---|---|---|---|
| TC-05 | Empty submit | errors beside channel, name, phone, address, city, province, items, delivery method; nothing sent | automated (`validateManualOrderForm`) |
| TC-06 | Phone written as `03001234567`, `3001234567`, `+92 300 1234567`, `923001234567` | accepted (normalised to `+92…`) | automated |
| TC-07 | Bad phone `12345` | error | automated |
| TC-08 | Email empty | accepted; no customer email will be sent (note on the field) | automated + copy |
| TC-09 | Email malformed | error | automated |
| TC-10 | Province pre-filled | `Sindh` on a fresh form | manual |
| TC-11 | Postal code empty | accepted | automated (backend schema) |

## Items
| # | Case | Expect | Status |
|---|---|---|---|
| TC-12 | Search the staff catalogue | hidden products appear with a **HIDDEN** marker (`includeInactive`) | manual |
| TC-13 | Product with options | a size/colour must be chosen; error otherwise | automated |
| TC-14 | Quantity | 1 ≤ qty ≤ stock; out-of-stock is refused; stock shown | automated |
| TC-15 | Price | catalogue price filled; moderator sees no price control | manual |
| TC-16 | Admin toggles "override price for this order" | input appears; **Reset** restores the catalogue price and the note shows it | manual |
| TC-17 | Admin overrides a line price | the payload sends `unitPrice`; the list shows the catalogue price struck through | automated (payload type) + manual |
| TC-18 | Gift wrap on | one fee per wrapped line, added to the summary; hidden when the feature is off | automated |
| TC-19 | Hidden product sold | accepted by the backend (stock still checked) | automated (backend TC-33) |

## Money and totals
| # | Case | Expect | Status |
|---|---|---|---|
| TC-20 | Summary | goods + gift wrap + delivery − discount = total, using the shared formatter | automated |
| TC-21 | Delivery cost | free at/above the threshold, conditional below it, base otherwise (same rule as checkout) | automated |
| TC-22 | Admin fee override | the new fee is used for the summary and sent as `shippingCost`; moderators cannot | automated (checks) + manual |
| TC-23 | Discount above the goods total | refused beside the field | automated |
| TC-24 | Discount without a reason | refused beside the field | automated |
| TC-25 | Zero final total | allowed | automated |
| TC-26 | `expectedTotal` mismatch (prices changed while open) | 409 shown, prices reloaded, nothing saved; retry with the new total | manual |

## Payment
| # | Case | Expect | Status |
|---|---|---|---|
| TC-27 | COD | no account fields; server marks it unpaid | automated (payload type) + manual |
| TC-28 | Bank transfer **received** without an account | error beside the account | automated |
| TC-29 | Bank transfer **received** with an account | order confirmed + paid by the server; success screen says "Bank transfer — received" | manual |
| TC-30 | Bank transfer **not yet** | accepted without an account; success screen says "awaiting payment"; settle later in Payment verification | manual |

## Idempotency and errors
| # | Case | Expect | Status |
|---|---|---|---|
| TC-31 | One key per filled-in order | retrying the same payload reuses the key (a replay, no second stock take) | manual |
| TC-32 | Payload changed after a failure | a fresh key is generated | manual |
| TC-33 | Save in progress | the button is disabled and reads "Saving order…" | manual |
| TC-34 | Server error | message shown above the button; every typed value kept | manual |
| TC-35 | Leave with entries | `beforeunload` warning; "Back to orders" asks first | manual |
| TC-36 | Success | order number + copy, total, channel, payment state, customer; links to Orders and a fresh form | manual |
| TC-37 | A create clears the cached catalogue | `POST /admin/orders` maps to the catalog tag (background) | automated (`cache-invalidation`) |
| TC-38 | Moderator sends a price/fee/discount | 403 from the backend (UI never sends them) | automated (backend TC-8) |

## Order list and details
| # | Case | Expect | Status |
|---|---|---|---|
| TC-39 | Manual order in the list | **Manual · channel** badge; "Manual order — no email on file" when no email | manual |
| TC-40 | Details | channel + entered-by name; "Manual order — no account" instead of the guest note | manual |
| TC-41 | Changed line price | catalogue price struck through with "Price changed for this order" | manual |
| TC-42 | Changed delivery fee | fee shown, with "method price was …" from `listShippingCost` | manual |
| TC-43 | Discount | amount and reason shown | manual |
| TC-44 | Customer answers | never include these fields (backend TC-27/28) | automated (backend) |

## Payment verification
| # | Case | Expect | Status |
|---|---|---|---|
| TC-45 | Manual transfer awaiting payment | **MANUAL** chip; button reads **Review Payment** | manual |
| TC-46 | Receipt viewer | "Manual order — … no receipt", heading "Payment Review"; approve/reject still work | manual |
| TC-47 | Reject a manual transfer | reason recorded; copy does not promise a receipt re-upload | manual + copy |

## Responsive
| # | Case | Expect | Status |
|---|---|---|---|
| TC-48 | 375px | one column, item lines as cards, full-width buttons, no sideways scroll | manual |
| TC-49 | 768px | two-column fields where it helps, summary below the form | manual |
| TC-50 | 1280px+ | form + summary side by side, summary sticky | manual |

## Regression run (2026-12-01)
- Frontend: **39 files / 497 tests pass**; `typecheck`, `format:check`, `build` pass; `lint:ci` 0 errors / 440 warnings
  (limit 440, not raised).
- Backend partner: **85 suites / 1517 tests pass**; `typecheck`, `format:check`, `build` pass; `lint:ci` 0 errors /
  285 warnings (limit 288).
- Not run: a live browser pass (no browser tool in this session); the manual cases above are the checklist for it.
