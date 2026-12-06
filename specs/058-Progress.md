# 058 — Progress: shared code instead of repeated code (storefront)

Spec: [058-shared-code-refactor.md](./058-shared-code-refactor.md) · Backend: `ibd-backend/specs/061-Progress.md`

| Phase | Scope | Status | Date | Notes |
|---|---|---|---|---|
| 0. Plan | Audit, steps F1–F8, checks | ✅ done | 2026-12-03 | Owner decisions 2026-12-06 in spec §6 |
| 1. F4 Legal pages | `LegalPage` | ✅ done | 2026-12-07 | `components/legal/LegalPage.tsx` (frame, contents list, closing note, `Section`, `Subsection`, `ContactInfo`); privacy page 649 → 540 lines, terms 769 → 663; 6 screenshots pixel-identical; 7 new tests; gate green |
| 2. F7 Category trees | `useCategoryTree`, shared row parts | ✅ done | 2026-12-07 | `hooks/useCategoryTree.ts` and `components/admin/category-tree/CategoryTreeParts.tsx` (loading, empty, expand toggle, folder icon, name editor, children wrapper). **Plan changed:** no single `CategoryRow`: the two rows differ in layout (wrapping on phones, photo button, drag handle), so each keeps its row and shares the identical parts. The three files went 797 → 513 lines; the new files are 243 lines, so the net is −41 lines but the copies are gone. 24 screenshots pixel-identical; 26 new tests, which pass on the old code too; gate green |
| 3. F8 Deal forms | Shared deal fields and preview frame | ⬜ | | |
| 4. F6 Admin product form | Shared form sections | ⬜ | | |
| 5. F1 Product cards | `useProductCard` + parts | ⬜ | | Owner approval first |
| 6. F2 Auth pages | `PasswordField`, `AuthCard`, `FormError` | ⬜ | | Owner approval first |
| 7. F5 Order details | Shared order display parts | ⬜ | | Owner approval first |
| 8. F3 Product page and quick view | Variant picker, quantity, add to cart | ⬜ | | Owner approval first; highest risk |

State 2026-12-07: **F4 and F7 done**, committed on `refactor/shared-code`, not pushed. All backend steps are done (`ibd-backend/specs/061-Progress.md`). Next here: F8, F6 (admin, follow the plan), then F1, F2, F5, F3 (customer-facing: ask the owner before each).
