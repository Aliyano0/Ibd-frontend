# 065: Test cases — better SEO

Spec: [065-seo-catalogue-discovery.md](./065-seo-catalogue-discovery.md). Covers what is built so far; extended with each phase.

## Pages of the shop (`tests/unit/shop-paging.test.tsx` and browser)

| # | Do | Expect | Result 2026-12-14 |
|---|---|---|---|
| P1 | Open `/products` | 24 products, one request | ✅ |
| P2 | Open `/products?category=pens&page=2` | Page 2 of Pens, one request | ✅ |
| P3 | Press Next | Address `?page=2`, next products, top of the page | ✅ |
| P4 | Press Back | The page before, same products | ✅ |
| P5 | Reload on page 2 | Still page 2 | ✅ |
| P6 | Open a product from page 2, press Back | Page 2 | ✅ |
| P7 | On page 2, tick a category, tick "in stock", change the sort, or type a search | Page 1 of the new list, no page number in the address | ✅ |
| P8 | Search, page 2, Back | Search text kept | ✅ |
| P9 | Open `?page=99` | Last page | ✅ |
| P10 | `?page=0`, `-1`, `abc` | Page 1 | ✅ unit |
| P11 | Canonical of page 2 (all, category, collection) | Its own address; title ends "– Page 2" | ✅ unit |
| P12 | All pages together, four sort orders, local database | Every product once | ✅ 43 of 43 |
| P13 | 375, 768, 1440 px | No sideways scroll, no page errors | ✅ |

## Delivery wording

| # | Do | Expect | Result 2026-12-14 |
|---|---|---|---|
| D1 | Home, shop, product, FAQ, shipping, terms at three widths | "All over Pakistan"; no "coming soon" or "Karachi only" | ✅ |
| D2 | Product page with no free-delivery amount | "Delivery all over Pakistan" | ✅ |
