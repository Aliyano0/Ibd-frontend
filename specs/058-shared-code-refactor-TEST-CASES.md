# 058 — Test cases (storefront): shared code instead of repeated code

Spec: [058-shared-code-refactor.md](./058-shared-code-refactor.md) · Progress: [058-Progress.md](./058-Progress.md)

Method for every step (spec §2, §5): screenshots of every affected page before and after at 375, 768 and 1440 px,
compared pixel by pixel (full page, animations off, `pixelmatch` threshold 0, after proving that two runs of the
unchanged code give identical images); the page facts (headings, links, overflow); the script weight of the route;
then typecheck, lint with 0 warnings, all unit tests and a production build. Servers: local backend on `ibd_local`
(jobs off), storefront production build on port 3100, Sentry blocked in the browser.

## F4 — Legal pages (2026-12-07)

| # | Case | Expected | Result |
|---|---|---|---|
| F4-1 | Two screenshot runs of the unchanged build, both pages at 375, 768, 1440 | identical, so a later difference is real | ✅ 6 of 6 identical |
| F4-2 | After the change: the same 6 screenshots against the first run | identical | ✅ 6 of 6 identical (375 × 14,603 and 19,776; 768 × 9,493 and 12,520; 1440 × 8,647 and 11,304) |
| F4-3 | Page facts before and after: `h1`, number of `h2` and `h3`, contents links, section ids, text length, sideways overflow | same | ✅ privacy 15 / 25 / 11 / 11, terms 18 / 48 / 14 / 14; text lengths equal; no overflow at any width |
| F4-4 | Click a contents link at 1440 px | the hash changes to the section and it scrolls into view | ✅ "3. How We Use Your Information" → `#how-we-use`; "7. Returns and Refunds" → `#returns` |
| F4-5 | Footer links | Privacy: "Return to Home" (large touch area) and "View Terms & Conditions" to `/terms-and-conditions`; Terms: "Return to Home" only | ✅ |
| F4-6 | First-load script weight of both routes | not larger | ✅ 1,040,377 bytes before and after. The page HTML is 108 bytes (privacy) and 157 bytes (terms) larger, about 0.1 %: list keys in the server payload, not browser code |
| F4-7 | `tests/components/legal/LegalPage.test.tsx` (7 cases): title and dates, contents links to section ids, sections and contact rows, footer link classes, the `footerGap` spacing, and both real pages (11 and 14 contents entries, every one leads to an existing section) | pass | ✅ |
| F4-8 | Gate: typecheck, `lint:ci` (0 warnings), prettier, `npm run build`, all unit tests | green | ✅ 92 files, 1,020 tests |

Console on both pages (3 errors each) is local-only noise: the Vercel speed-insights script answers 404 here, and the
Sentry request is blocked by the test on purpose. The same three appear before the change.
Not checked: the pages on a real phone, and the deployed site.

## F7 — Admin category trees (2026-12-07)

Page: `/admin/categories`, signed in as the local test admin, both views ("Edit" is the inline tree, "Reorder" the drag
tree), at 375, 768 and 1440 px. Four states per view and width: collapsed, everything expanded (8 parents, 48
categories), a rename started, and after Escape.

| # | Case | Expected | Result |
|---|---|---|---|
| F7-1 | Two runs of the unchanged build: 24 screenshots and the page facts | identical | ✅ 24 of 24, facts equal |
| F7-2 | After the change: the same 24 screenshots against the first run | identical | ✅ 24 of 24 identical |
| F7-3 | Facts before and after: expand buttons (8), categories shown (48), sideways overflow | same; no overflow | ✅ |
| F7-4 | Start a rename (both views, all widths) | the input holds the name, has focus, and the whole name is selected (0 to 19 for "Writing Instruments"); Save enabled | ✅ same before and after |
| F7-5 | Blank the name, then Escape | Save disabled while blank; Escape closes the editor | ✅ same before and after |
| F7-6 | `tests/components/admin/CategoryTrees.test.tsx`, 13 cases for each tree plus 2 on what differs: open and close, expand only for parents, item counts and the Inactive badge, rename focus and selection, Enter and the check button save the trimmed name, blank refused, Escape and the cross cancel, a failed save keeps the editor open with the typed text, no second save while one runs, delete of its own row, row buttons hidden while renaming, loading and empty states, drag handles only in the reorder tree, photo button only in the inline tree | pass **on the old code first**, then on the new | ✅ 26 of 26 on both |
| F7-7 | Gate: typecheck, `lint:ci` (0 warnings), prettier, `npm run build`, all unit tests | green | ✅ 93 files, 1,046 tests |

The browser run changed no data: it opened the rename field and cancelled it. Saving a rename and dragging a category
are covered by the unit tests only (the drag itself is not exercised in a browser). First-load JavaScript of the admin
route was not measured (behind the sign-in); the step removes code and adds no dependency.

