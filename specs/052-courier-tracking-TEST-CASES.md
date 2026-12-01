# 052 — Test case checkouts (courier tracking storefront)

Implemented 2026-12-01 on `feat/courier-tracking` (cut from `feat/manual-orders`; backend 055 first).

Automated files:
- `tests/unit/courier.test.ts` (6 cases — form rules mirror backend 055 §5)
- `tests/components/order/ShipmentDetails.test.tsx` (4 cases — every display state)
- Existing suites re-run unchanged alongside them.

**Suite status:** `npm test` — **41 files / 507 tests passed**. `npm run typecheck`, `format:check`,
`lint:ci` (440 warnings, limit unchanged at 440) and `npm run build` all pass. No storefront was deployed;
no push or merge was made.

## Admin panel (§1)

| # | Case | Expect | Status |
|---|---|---|---|
| TC-1 | Courier panel in order details | shows current courier/name/number/link, or "No courier details recorded yet" | implemented |
| TC-2 | Save details | `saveOrderShipment` PUT without `newShipment`; list state refreshed from the returned admin order | implemented |
| TC-3 | Sent again | PUT with `?newShipment=true`, inserts a re-send row | implemented |
| TC-4 | Courier name suggestions | `getCourierNames` Server Action populates a datalist; free text still allowed | implemented |
| TC-5 | Invalid form (empty/long name, unsafe number, http/javascript link) | inline field error, no request sent | automated (`courier.test.ts`) |
| TC-6 | Valid form | trimmed values, absent link omitted from the body | automated (`courier.test.ts`) |
| TC-7 | Choosing Shipped | the same three fields appear in the status step | implemented |
| TC-8 | Ship without tracking | leave all three blank → no `shipment` in the status body | automated (`hasAnyCourierField`) |
| TC-9 | Shipped with details | identical validation, single status PUT with `shipment`; `shipment`/`trackingNumber` mirrored from the response | implemented |
| TC-10 | Roles | only staff reach the admin panel/actions; backend `requireStaff` is authoritative | covered by backend route-access suite |
| TC-11 | Cancelled/refunded order | backend refuses; the panel surfaces the error via toast | implemented (backend 055 TC-7) |

## Customer views (§2–§3)

| # | Case | Expect | Status |
|---|---|---|---|
| TC-12 | No shipment | nothing rendered in track-order or account views | automated |
| TC-13 | Shipment without link | courier name + number + copy button, no Track parcel link | automated |
| TC-14 | https link | new tab, `rel="noopener noreferrer"`, exact `href` | automated |
| TC-15 | javascript:/http: link | no link rendered | automated |
| TC-16 | Copy button | writes the tracking number to the clipboard, shows "Copied" | automated |
| TC-17 | Long tracking number | `min-w-0` / `break-all` / `overflow-hidden`; no sideways scroll at 375px | automated (class assertions); real-device browser check pending |
| TC-18 | All API calls | only Server Actions (`getCourierNames`, `saveOrderShipment`, `updateOrderStatus`, `trackGuestOrder`) | implemented |
| TC-19 | Responsive | panels use mobile-first `flex-col → sm:flex-row`; 375px first, then tablet/desktop | classes implemented; browser check pending |

## Remaining before rollout
- Browser pass at 375px, then tablet and desktop, on a running storefront with a real shipment.
- Owner go-ahead to merge/deploy (merging storefront `main` deploys it); backend ships first.
