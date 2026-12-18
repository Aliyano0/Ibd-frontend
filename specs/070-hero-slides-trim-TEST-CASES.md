# 070: Test cases — Hero slides trim

Ran on a local production build (`npm run build && npm start`, API pointed at localhost), headless Chromium,
widths 375, 768 and 1440.

| # | Do | Expect | Result 2026-12-18 |
|---|---|---|---|
| 1 | Open `/` | 3 hero slides; first is "Made in our workshop. Sold at our counter." | ✅ all widths |
| 2 | Look for the old slide | No "Handmade Notebooks &" text, no `.HeroSlideOne` | ✅ |
| 3 | First slide's photo | `loading="eager"`, `fetchpriority="high"` | ✅ |
| 4 | Go to slide 3 (School lists) | School supplies photo loads, mirrored (`a_hflip`), right alt text | ✅ |
| 5 | Look at slide 3 | Photo on top on phones, right half with navy fade from 768 up; text and button readable, nothing clipped | ✅ screenshots checked |
| 6 | Page width on phones | No sideways scroll | ✅ 375 |
| 7 | Slides 1 and 2 photos | Load, no failed image requests | ✅ |
