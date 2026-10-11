# 043 — Test cases: homepage upgrade & rebrand

How to run: backend `JOBS_ENABLED=false SENTRY_DSN= PORT=5000 npm run dev` (in `ibd-backend`, dev DB — **never** the hosted Hugging Face backend, which is production), frontend `NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1 npm run build && npx next start`. Last full run: 2026-10-11, production build, widths 1440 / 1024 / 768 / 375 / 320. ✅ = passed, 🔎 = needs a person.

## Automated
| # | Check | Result |
|---|---|---|
| A1 | `npx tsc --noEmit` | ✅ clean |
| A2 | `npx vitest run` | ✅ 224 pass; 11 fail in 3 files that predate this work and import nothing changed (`Buttons.test`, `user-flows.test`, `VariantManagement.test`) — same as the baseline taken before any change |
| A3 | `npm run build` | ✅ all routes (incl. `/faq`, `/shipping-and-returns`, `/bulk-order`) |
| A4 | Backend: 5 suites, 48 tests (inquiries, validators, controller, email escaping, product-list cache key) | ✅ — see backend `045-…-TEST-CASES.md` |
| A5 | ESLint | ⚠ cannot run in this repo (`eslint-plugin-react` crashes under ESLint 10) — pre-existing |

## Homepage (`/`)
| # | Case | Expected | Result |
|---|---|---|---|
| H1 | Section order at 1440 / 768 / 375 | hero → categories → trust bar → popular → bulk & school → heritage → testimonials → visit | ✅ identical at all three |
| H2 | View page source | product names, "Shop by category", "Cash on delivery" present without JavaScript | ✅ |
| H3 | Quick category row | ≤ 9 tiles + "All products", `displayOrder`, tap height ≥ 44, scrolls below `xl`, no overflow at 768 | ✅ |
| H4 | Popular tabs | Featured / New arrivals / Locally made switch; arrow keys move and select; "View all" follows the tab | ✅ |
| H5 | Card layout | every card in a row the same height at 1440 / 768 / 375; narrow cards stack price over button | ✅ |
| H6 | Trust bar | free-delivery amount equals the `standard` shipping method (Rs. 1,200 on dev) | ✅ |
| H7 | Bulk band | two WhatsApp links with the generic messages; **no** "Request a quote" while the flag is off | ✅ |
| H8 | Testimonials | 4 review images load, alt text verbatim, rating 4.6 · 95, link to the Google Maps listing | ✅ |
| H9 | Visit the store | address, phone `tel:` link, hours, Google Maps link | ✅ |
| H9b | Embedded map (CSP enforcing) | right column at 1440/1024 at the card's height, stacked below at 768/375, loads `google.com/maps/embed`, pin + rating visible, no CSP errors, no overflow | ✅ |
| H9c | CSP | `frame-src` has `https://www.google.com/maps/` only (not the bare host, no wildcard); `script-src`/`connect-src` unchanged | ✅ unit test |
| H10 | Backend down during page generation | popular lists retry in the browser, page never empty | ✅ by design (retry code path) · 🔎 not simulated |
| H11 | Hero | 3 slides, one `<h1>`, pause/play, reduced-motion = no autoplay, swipe, inactive slides inert | ✅ (Phase 3) |
| H12 | LCP / CLS on production build (throttled mobile) | LCP < 2.5 s, CLS < 0.1 | ✅ 1.2 s / 0.056 (local network — re-measure when deployed) |

## Collections
| # | Case | Result |
|---|---|---|
| C1 | `/products?collection=featured` / `new-arrivals` / `locally-made` | ✅ titles "Featured Products" / "New Arrivals" / "Locally Made", locally made shows 4 |
| C2 | `/products?collection=bogus` | ✅ falls back to "All Products" |
| C3 | Plain `/products` after a locally-made request | ✅ full list (was 4 — backend cache bug, fixed) |

## Quote form (`/bulk-order`, flag `NEXT_PUBLIC_ENABLE_QUOTE_FORM`)
| # | Case | Expected | Result |
|---|---|---|---|
| Q1 | Flag off (default) | page 404, not in sitemap, no "Request a quote" links | ✅ |
| Q2 | Flag on | page renders, in sitemap, links in hero + band | ✅ |
| Q3 | `?type=school-list` | "School list" preselected | ✅ |
| Q4 | Submit empty | 3 inline errors + summary, focus on name, **no request sent** | ✅ |
| Q5 | Valid submit | success screen + WhatsApp button; row stored: phone `923332359864`, trimmed text, email empty → null | ✅ |
| Q6 | Honeypot filled | success screen shown, **no row stored** | ✅ |
| Q7 | Server validation error | message shown under the matching field | ✅ by code · 🔎 (client rules mirror the server, so hard to trigger) |
| Q8 | 6th submission within an hour from one address | friendly "too many requests" message | ✅ backend 429 · 🔎 message wording in the form not clicked through |
| Q9 | Mobile 375 | no overflow, buttons stack | ✅ |
| Q10 | Owner email arrives | 🔎 needs production email credentials |

## Header, footer, banner
| # | Case | Result |
|---|---|---|
| N1 | Announcement bar shows Karachi, live free-delivery amount, "more cities coming soon"; the amount clause hides when no method offers free delivery | ✅ shown · 🔎 hide-case by code only |
| N2 | Desktop (lg+) visible "Search products…" field opens the search dialog; tablet shows the icon | ✅ |
| N3 | Wishlist icon with count → `/user/wishlist`; "Track order" for guests, "My orders" → `/user/orders` when signed in (desktop + mobile menu) | ✅ guest · 🔎 signed-in label needs a login |
| N4 | Category bar follows admin `displayOrder` | ✅ by code · 🔎 reorder in admin and reload |
| N5 | Header nav fits at 768 without wrapping; no overflow at 320 | ✅ |
| N6 | Header/footer tap targets ≥ 32 px (mobile icons 44 px) | ✅ none smaller |
| N7 | Footer: Help links go to `/shipping-and-returns`, `/faq`, `/track-order`, `/about#contact`; hours, WhatsApp, payment pills; no faded text | ✅ |
| N8 | Skip link first on Tab and moves focus to `#main-content` | ✅ (Phase 3) |

## Help pages
| # | Case | Result |
|---|---|---|
| P1 | `/shipping-and-returns`: Karachi-only, 2–5 days, threshold from backend, 3-day returns, non-returnable list, return-fee rule, 7–10 day refunds — wording matches Terms §6–7 | ✅ |
| P2 | `/faq`: 10 questions, one opens at a time by click/keyboard (`<details>`), `FAQPage` JSON-LD valid JSON | ✅ |
| P3 | Both pages: one `<h1>`, no overflow at 5 widths, in sitemap | ✅ |
| P4 | No "wholesale" or "retail" wording in new copy | ✅ |

## Admin category photo
| # | Case | Result |
|---|---|---|
| M1 | Create category with a Cloudinary URL → saved and returned by the API | ✅ (API-level, backend L7/L8) |
| M2 | Photo button on a row → modal with preview, save, remove (empty) | 🔎 needs an admin login — built and type-checked, **not clicked through** |
| M3 | Non-Cloudinary URL | ✅ rejected by the backend (unit tests) · 🔎 error toast not seen |
| M4 | Quick row shows the photo once set | 🔎 not verified with a real photo |

## Regression pages (production build, 5 widths)
`/`, `/faq`, `/shipping-and-returns`, `/about`, `/products`: ✅ no overflow, one `<h1>`, no console errors (apart from the Vercel Speed Insights script 404 that only happens outside Vercel). Earlier phases covered 11 pages × 2 widths (fonts, cards, hero).
🔎 **Not opened by me (login needed):** admin screens, checkout, account pages, order pages — they use the same fonts/header/footer; please look once.
