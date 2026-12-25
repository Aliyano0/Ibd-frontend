# 069: Test cases, local search and small categories

✅ pass · ⬜ not run yet. Production build with `next start` and a stand-in API holding the drafted texts, 2026-12-24.

| # | Case | Result |
|---|---|---|
| LO-1 | The shop's data gives 24.83198, 67.1719, the same place as the embedded map and the Google Maps listing | ✅ unit, and the listing's own address |
| LO-2 | `/`, `/contact` and `/about` have the shop's data, with one `@id` shared with the organisation; the old location is nowhere | ✅ real answers |
| TI-1 | Homepage title and description name Karachi, at most 62 (about 564 px) and 155 characters | ✅ unit and real answers |
| CO-1 | `/contact` answers 200, has its own canonical and is in the sitemap | ✅ |
| CO-2 | Address, hours, phone, WhatsApp, email, map and category links; one main heading | ✅ unit and browser |
| CO-2b | The shop-front photo shows sharp at 375, 768 and 1440 px and is in the shop's data | ✅ unit and browser |
| CO-3 | Footer, FAQ and 404 page lead to `/contact` | ✅ footer and 404 in the browser |
| CO-4 | No sideways scroll at 320, 375, 768 and 1440 px; the map loads on a phone | ✅ browser |
| CA-1 | 1 product: 39 words hidden, 40 words listed; 3 products always listed; 0 never | ✅ unit |
| CA-2 | A category may be indexed exactly when it is in the sitemap (8 categories) | ✅ real answers |
| CA-3 | A small category with a short text (Photocopy Paper) stays hidden | ✅ real answers |
| CA-4 | Phones: a long text shows three lines and "Read more"; from 640 px all of it | ✅ browser, 320 to 1440 px |
| CA-5 | Every drafted text has at least 40 words | ✅ unit |
| CI-1 | The large cities are in the keywords and in readable text on `/contact`, the delivery page and the FAQ; the descriptions of `/products` and the delivery page name four and fit | ✅ unit and browser, 320 to 1440 px |
| HO-1 | "Sat – Thu: 10am – 10pm" and "Friday: 10am – 1pm, 4pm – 8pm" on every page, in the search data (Friday twice, other days once) and in the e-mails | ✅ unit and real answers. Friday confirmed by the owner |
| BE-1 | A campaign cannot be named `contact` | ⬜ type check only; the database tests need Docker |
| CF-1 | Admin edits the description of a subcategory: old text shown, words counted, saved, still there after a reload, tree stays open; a failed save keeps the text; Escape closes | ✅ `CategoryEdit` and browser, 375 and 1440 px, 2026-12-25 |
| LV-1 | Live: `/contact`, homepage title, sitemap | ⬜ after the release |
| LV-2 | Google's Rich Results Test on `/` and `/contact` | ⬜ after the release |
| LV-3 | Live: Notebooks & Registers, Spiral Notebooks, A4 Paper and Pens are indexable after the texts are pasted | ⬜ after the release |
