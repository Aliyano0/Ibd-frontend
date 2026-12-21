# 057 — Test cases: API host move (storefront half)

Run after the Vercel switch (spec §1). ⬜ not run yet.

| # | Case | Result |
|---|---|---|
| HM-1 | Home, category, product page and search load with no console errors | ⬜ |
| HM-2 | No request goes to the old `hf.space` address (Network tab, whole journey) | ⬜ |
| HM-3 | The page's Content-Security-Policy `connect-src` names `https://api.<domain>` | ⬜ |
| HM-4 | Guest order at 375 px reaches the thank-you page | ⬜ |
| HM-5 | Google sign-in goes to the new API host and returns signed in | ⬜ |
| HM-6 | Admin dashboard and orders list load | ⬜ |
| HM-7 | Vercel deployment summary lists the functions in `sin1` only | ⬜ |
| HM-8 | Uncached page (search, cart) is not slower than before the switch; note both times | ⬜ |
