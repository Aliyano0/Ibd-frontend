# 062 — Admin reports screen (storefront)

**Status:** built 2026-12-14, not released. Backend half: `ibd-backend/specs/064-report-exports.md`. Progress: [062-Progress.md](./062-Progress.md). Tests: [062-admin-reports-TEST-CASES.md](./062-admin-reports-TEST-CASES.md).

## 1. Why

Three admin actions in `app/actions/admin.ts` are called by no page: `getDashboardStats`, `generateSalesReport`, `generateCustomerReport` (and `generateInventoryReport` is unused too). The backend serves all of them. The owner has no screen that answers "what did we sell last month and how did people pay", "who are our best customers" and "what stock do we hold and what is it worth". The dashboard (`/admin/dashboard`, `getDashboardOverview`) already covers what needs doing now, today against yesterday, the daily trend and stock alerts.

## 2. Decisions (2026-12-07)

- One page, `/admin/reports`, with three tabs: **Sales**, **Customers**, **Inventory**. A link to it in the admin menu.
- **`getDashboardStats` is removed** (with its `DashboardStats` and `TopSellingProduct` types if nothing else uses them): the dashboard overview already shows the same figures. The backend endpoint stays.
- The Inventory tab is included (its action is unused today).
- The CSV is built by the backend (spec 064), so the file always holds the whole list while the screen pages.
- Customer CSV: includes e-mail and phone number (admin only). Easy to drop later; see §6.

## 3. What the screen shows

A period bar shared by the three tabs (Inventory has no period, it is today's stock): **Today, Last 7 days, This month, Last month, This year, Custom dates**. The backend knows only `daily`, `weekly`, `monthly` and `custom`, so "Last month" and "This year" are sent as custom plain dates. Dates are Karachi days (backend spec 061 §8).

| Tab | Action | Tiles | Table |
|---|---|---|---|
| Sales | `generateSalesReport` | Orders, revenue, average order; counts by status; counts by payment method | Order number (short, `humanOrderNumber`), date, customer, status, payment, items, total. Row opens the admin order. |
| Customers | `generateCustomerReport` | Customers, active, with orders in the period, revenue | Name, e-mail, orders in the period, total orders, spent, average order, joined. Sorted by spent. |
| Inventory | `generateInventoryReport` | Products, stock value, low stock, out of stock | Product, SKU, category, price, stock, value, status. Filter by status. |

Each tab: loading skeleton, an empty state ("No orders in this period"), an error state with Retry, a **Download CSV** button. On phones the tiles stack and the tables become cards (project rule: all pages responsive, 375 px first). The table shows 25 rows a page, paged on the screen.

## 4. Code changes

- `app/admin/reports/page.tsx` (+ `components/admin/reports/`: `PeriodBar`, `ReportTiles`, `SalesTab`, `CustomersTab`, `InventoryTab`, `ReportTable`); `lib/reportPeriods.ts` (period to dates, Karachi days, unit-tested).
- `app/actions/admin.ts`: add a `downloadReportCsv(type, period, startDate, endDate)` action; remove `getDashboardStats`.
- `types/api.ts`: the `SalesReport.orders` type says `Order[]`, but the backend sends `{ id, orderNumber, displayNumber, status, paymentMethod, totalAmount, customer, itemCount, createdAt }`. Fix the type to match, then remove the unused dashboard types.
- Admin menu entry; reuse the existing admin tile, skeleton and table styles (no new design).

## 5. Phases

1. Backend spec 064 (CSV, revenue rule).
2. Period helper and actions, types fixed, `getDashboardStats` removed.
3. Sales tab and the page frame.
4. Customers tab.
5. Inventory tab.
6. Browser pass at 375, 768 and 1440 px, test-cases file, docs.

## 5a. Owner decisions and additions (2026-12-14)

- §6: yes to all three. Revenue follows the dashboard's rule (Confirmed, Processing, Shipped, Delivered), so Pending, Refunded and Payment Rejected orders are left out as well as Cancelled ones.
- **Filters on the dashboard:** "Latest orders" can be filtered by payment (collected, not collected), status and payment method, and then shows how many orders match and their sum. "See all of these" opens the order list with the same filters.
- The order list has the payment and method filters too, and asks the server for the chosen status when there are more than 100 orders, so older ones are found.
- The Sales tab has the same filters, and tiles for collected and not collected.
- The Customers tab says what guests spent, since they are not in its list.
- Built a little differently from §4: the shared parts are in `components/admin/reports/ReportParts.tsx`, the period bar is in the page, loading is `hooks/useReport.ts`, the filters are `lib/orderFilters.ts` and `components/admin/OrderFilterSelects.tsx`.

## 6. Questions (answered 2026-12-14)

1. **Does revenue include cancelled orders?** Today the backend adds up every order in the range, cancelled ones too, in the sales and customer reports. The dashboard may count differently. Recommendation: exclude cancelled orders from revenue, average and "spent" and show the cancelled count on its own tile, so the report agrees with the dashboard. Backend spec 064 §3.
2. Customer CSV with e-mail and phone: keep, or leave them out?
3. Customers tab lists every customer account, also those with no order in the period. Recommendation: a "Only with orders" switch, on by default.
