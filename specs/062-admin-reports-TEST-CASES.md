# 062: Test cases — admin reports and order filters

Spec: [062-admin-reports.md](./062-admin-reports.md). Automated in `tests/unit/reports.test.tsx`, `tests/unit/report-csv-action.test.ts` and `tests/unit/admin-order-actions.test.tsx`; the browser pass ran on a local production build with 3,000 test orders.

| # | Do | Expect | Result 2026-12-14 |
|---|---|---|---|
| D1 | Dashboard, no filter | Latest orders as before, with Collected or Not collected | ✅ browser |
| D2 | Payment not collected + Delivered + Cash on delivery | Only those orders; count and sum equal the database | ✅ browser |
| D3 | "See all of these" | Order list with the same filters and the same count | ✅ browser |
| D4 | Change the filter before the first answer arrives | The older answer is never shown | ✅ unit |
| D5 | Clear filters | Latest orders again | ✅ unit |
| O1 | Order list with more than 100 orders, choose a status | Older orders of that status are found | ✅ both |
| O2 | Nonsense in the address | Ignored | ✅ unit |
| S1 | Each period, also at New Year and in February | The right Karachi days | ✅ unit |
| S2 | Custom dates the wrong way round | A message, no request | ✅ both |
| S3 | Period without orders | "No orders in this period." | ✅ both |
| S4 | Backend error | Message and Try again | ✅ unit |
| S5 | A year of orders | 25 a page, under a second | ✅ browser |
| S6 | Download CSV with a filter | Every filtered row, one header, guest names | ✅ browser |
| S7 | CSV fails | A message, no file | ✅ unit |
| C1 | Customers: switch off "Only customers with orders" | Everyone; the CSV follows the switch | ✅ unit |
| I1 | Inventory, CSV | Products, stock value, file | ✅ browser |
| M1 | Moderator | No Reports link, sent away from the page, dashboard filters work | ✅ browser |
| W1 | 375, 768, 1440 px, all screens | No sideways scroll; tables are cards on phones | ✅ browser |
