# 060: Progress, delivery prices by province and region (storefront)

Spec: [060-delivery-prices-by-region.md](./060-delivery-prices-by-region.md)

| Phase (backend 063 §4) | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 0. Plan | Screens, wording, checks | ✅ decisions complete | 2026-12-05 | Cart: charges calculated at checkout. Checkout: select a province first. Dashboard edits charge, time and optional free-delivery threshold per region. Waiting for "start" |
| 3. Admin | Rates screen and switch | ✅ built | 2026-12-14 | `app/admin/shipping-methods/RegionPrices.tsx` |
| 4. Shoppers | Checkout, cart, saved checkout, addresses, manual orders | ✅ built | 2026-12-14 | `lib/deliveryRegions.ts`, `components/address/RegionSelect.tsx` |
| 5. Wording | Banner, FAQ, shipping page, product pages | ✅ built | 2026-12-14 | Region table on the shipping page |
| 6. Rollout | Backend first, prices entered, switch on | 🟡 released, switch off | 2026-12-14 | Storefront c2feec6. Waits for the owner's charges and times; steps in backend 063-Progress |

2026-12-14: the site already says "all over Pakistan" (065-Progress, "Delivery wording"), ahead of phase 5. Region prices, times and the Karachi-only free-delivery wording are still to do. Until then every province pays the standard charge.

2026-12-14, later: phases 3-5 built; test cases in `060-delivery-prices-by-region-TEST-CASES.md`. Released the same day with the switch off.
