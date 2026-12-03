# 053 — Test case checkouts (reviews on the storefront)

Implemented 2026-12-02 on `feat/review-links`. Backend first: `ibd-backend/specs/056-*` (92 suites / 1575 tests green).

Automated files:
- `tests/components/review/ReviewPageClient.test.tsx` (3 cases — states, token never rendered, no approval copy, keyboard stars, submit)
- `tests/unit/sentry-privacy.test.ts` (token scrub for Sentry)
- `tests/unit/product-schema.test.tsx` (aggregateRating added only with real approved reviews)
- Existing suites re-run unchanged.

**Suite status:** `npx vitest run` — **43 files / 514 tests passed**. `typecheck`, `format:check`, `lint:ci` (440 warnings, limit unchanged at 440), `npm run build` pass. No push/merge/deploy.

## Phase 1 — admin moderation + product page

| # | Case | Expect | Status |
|---|---|---|---|
| TC-1 | Product Reviews tab | loads approved reviews via cached Server Action (`catalog` tag); loading/empty/error states; **Load more** | implemented |
| TC-2 | Real star breakdown | 1–5 counts from API, correct percentages; no placeholder zeros | implemented |
| TC-3 | No reviews | honest empty state; no hard-coded rating | implemented |
| TC-4 | `aggregateRating` | added only when totalReviews > 0 and averageRating set, matching shown numbers | automated |
| TC-5 | Admin `/admin/reviews` | admin only; tabs Waiting/Approved/Rejected with counts; card fields; Approve; Reject asks to confirm | implemented |
| TC-6 | Menu + dashboard | `/admin/reviews` menu entry with waiting count; dashboard "Reviews waiting" links here | implemented |
| TC-7 | Moderator | cannot see/open admin reviews; backend requireAdmin is authoritative | implemented (`adminAccess` + backend) |
| TC-8 | Cache | admin review writes clear `catalog`; `/admin/reviews` already in the catalogue write rule | implemented |
| TC-9 | No approval language | customer screens never say reviews are checked/pending | automated (tests) + verified |

## Phase 2 — review page `/review/[token]`

| # | Case | Expect | Status |
|---|---|---|---|
| TC-10 | Page state | signed out, not behind `/user`; lists only active order products; reviewed shown done | automated |
| TC-11 | Form rules | keyboard/screen-reader stars 1–5, optional title (≤100), comment (≤1000), display name 2–40; HTML rejected by API; one submit per product | automated (screen + backend) |
| TC-12 | Reviewed state | "Review submitted for this item."; **no "will appear after approval"/moderation wording** | automated |
| TC-13 | Invalid/expired link | kind message + back-to-shop link | automated |
| TC-14 | Token privacy | `noindex,nofollow`, `Referrer-Policy: no-referrer` header + metadata, `no-store`, robots disallow, not in sitemap, token never rendered | implemented + header + robots + Sentry scrub |
| TC-15 | Sentry | `scrubReviewToken` removes `/review/<token>` from request URL and transaction | automated |
| TC-16 | All API calls | only Server Actions (`lookupReviewInvite`, `submitInviteReview`); token in body, never cached | implemented |

## Phase 3 — responsive + verification

| # | Case | Expect | Status |
|---|---|---|---|
| TC-17 | 375px first | panels `flex-col → sm:flex-row`, `min-w-0`, `break-words`, `overflow-hidden`, long names don't scroll sideways | classes implemented; **real browser check pending** (no browser tooling reachable in this environment) |
| TC-18 | tablet + desktop | admin 1→2 cols, review page `max-w-2xl`, grids `lg:` | implemented; browser check pending |
| TC-19 | Approve → cached product | approve a review, see it on the cached product page | implemented (cache invalidation); verify live |

## Remaining before rollout
- Real-browser 375px/tablet/desktop pass, then approve a real invite review and see it appear on the cached product page.
- Backend phase 2 requires enabling `reviewInvites` and a real Brevo account; review the email copy first.
- Owner go-ahead to merge/deploy; backend ships first.
