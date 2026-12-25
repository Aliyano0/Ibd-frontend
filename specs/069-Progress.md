# 069: Progress, local search and thin categories

Spec: [069-local-search-and-thin-categories.md](./069-local-search-and-thin-categories.md)

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 0. Plan | Live check of all page types, Search Console data, options | ✅ | 2026-12-17 | The owner chose four parts on 2026-12-24: title, location, contact page, small categories |
| Owner | Google Business Profile (spec §5); four registers also in Notebooks & Registers | ⬜ | | No release needed |
| 1. Location and homepage title | P2, P4 | ✅ built | 2026-12-24 | P5 and P8 not built, see below |
| 2. Small categories | P1 option C | ✅ built | 2026-12-24 | P7, P9, P10 not built |
| 3. Contact page | P3 option B | ✅ built | 2026-12-24 | With the shop-front photo of the first homepage slide; a photo of the inside can follow |
| 4. Category texts | P6, first eight drafts | 🟡 drafted | 2026-12-24 | [069-category-texts.md](./069-category-texts.md); the owner corrects and pastes after the release |
| 5. Tests | Test-cases file, build, browser pass | ✅ | 2026-12-24 | [Test cases](./069-local-search-and-thin-categories-TEST-CASES.md) |
| 6. Release | Commit, push, live check | ⬜ | | Waiting for the owner |

## Built 2026-12-24 (branch `feat/local-search-contact`, both repositories, committed locally, not released)

| Part | Where |
|---|---|
| Location, address, one `@id` for the shop | `lib/business.ts`, `LocalBusinessSchema`, `OrganizationSchema`; the shop's data is on `/`, `/contact` and `/about` |
| Homepage title and description | `app/page.tsx` |
| Contact page | `app/contact/page.tsx`; linked from the footer, the FAQ and the 404 page; in the sitemap |
| Rule for small categories | `isCategoryListed` in `lib/categoryListing.ts`, used by the category page and the sitemap |
| Category text on phones | `components/product/CategoryDescription.tsx`: three lines and "Read more" |
| Search description of a category | `categoryAbout` in `lib/seo.ts`: the first sentence of the text, without saying the name twice |
| Backend | `contact` added to `RESERVED_SLUGS` |

`#contact` on `/about` stays: e-mails already sent link to it.

**Not built:** P5 (`/products` title), P7 (collections), P9 (brand links), P10 (`/kits`).

**Cities (2026-12-24):** the owner asked for other large cities, as delivery is now all over Pakistan. `DELIVERY_CITIES` in `lib/business.ts` feeds the keywords, the delivery page, the FAQ and `/contact`; the descriptions of `/products` (P5, description only) and the delivery page name four. Google ignores the keywords tag, so the readable text is what counts. No page per city (doorway pages). The homepage title names Karachi, where the shop is, and "Pakistan" after it (owner; 62 characters, about 564 px, so Google should not cut it).

**P8, hours part (2026-12-24):** "Mon – Sun" contradicted the Friday line. Now "Sat – Thu: 10am – 10pm" and "Friday: 10am – 1pm, 4pm – 8pm", with a break for prayers between (confirmed by the owner the same day). One text for the site (`STORE.hours`), the search data (`STORE.openingHours`) and the e-mails (backend `email-theme.json`, copied to `tests/fixtures/email-theme.json`). The address wording on `/about` is not changed.

**After the release:** paste the texts, tick Notebooks & Registers on the four registers, then request indexing for `/contact`, Notebooks & Registers, Spiral Notebooks, A4 Paper and Pens.

**Category form (2026-12-25, branch `fix/stay-signed-in`, not released):** the texts could not be pasted, because only a new category had a description field; an existing one could only be renamed. The pencil in Admin → Categories now opens name and description (`components/admin/CategoryEditDialog.tsx`) with a word count and the 40-word rule. The tree stays open after a save. The backend already accepted the text.
