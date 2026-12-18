# 070: Hero slides — "Handmade Notebooks" slide removed, its photo moved to School lists

**Date:** 2026-12-18 · **Area:** homepage hero carousel · **Asked by:** owner

## What changed
1. The first hero slide (the "brand" slide: "New Arrivals 2026 — Handmade Notebooks & Every Tool You Need to Bring
   Ideas to Life.") is no longer shown. It is switched off in `components/hero/slides.ts` (`enabled: false`), not
   deleted, so it can come back with a one-line change. `HeroBrandSlide.tsx` is kept for that reason.
2. That slide's photo (school supplies flat-lay, Cloudinary `ibd-frontend/homepage/hero-section-optimized`) is now the
   photo of the last slide, **School lists**, which used to show a drawn placeholder panel.
   - Mirrored with Cloudinary `a_hflip`, as the brand slide showed it, so the supplies sit on the right and the empty
     white corner falls under the navy fade. Focus point `object-[70%_30%]`.
   - Alt text: "Notebooks, coloured pencils, markers and a calculator for school".
3. The hero now has 3 slides: **IBD Quality** (shop front) → **Bulk orders** → **School lists**.
4. Page speed: the brand slide's photo was the page's largest paint and loaded first. That job now moves to whichever
   promo slide is first (`first` prop on `HeroPromoSlide`, set by `HeroSection` for slide 0): `loading="eager"` and
   `fetchPriority="high"`.

## Files
`components/hero/slides.ts`, `components/hero/HeroPromoSlide.tsx`, `components/HeroSection.tsx`.

## Not changed
- The "Handmade Notebooks" wording in page metadata, the Open Graph image and the About page (not part of the hero).
- `SchoolArtwork` in `HeroPromoSlide.tsx` stays as the fallback for any future slide without a photo.
