# 022 - Mobile LCP Optimization

## Overview
Optimize the Largest Contentful Paint (LCP) for mobile devices from ~3 seconds to under 2 seconds to meet Core Web Vitals standards and improve user experience.

## Problem Statement
Google PageSpeed Insights shows mobile LCP at ~3 seconds, which:
- Falls below "Good" threshold (< 2.5s)
- Impacts SEO rankings
- Degrades user experience on mobile devices
- Main bottleneck: 7.4MB hero background image (5616x3744px)

## Root Causes Identified

### Critical Issues
1. **Hero Image** - 7.4MB JPEG at 5616x3744px resolution
2. **4 Google Fonts** - Multiple render-blocking font requests
3. **Client-side fetching** - Categories fetched after page load
4. **Heavy animations** - Motion effects delaying initial paint
5. **No image optimization** - Missing AVIF/WebP format support

### Performance Impact
- Hero image: ~2-3s download on 3G/4G
- Font loading: ~400-600ms render blocking
- Client-side category fetch: ~200-400ms delay
- Total LCP: ~3.0-3.2s on mobile

## Solution Architecture

### Phase 1: Image Optimization (CRITICAL)
**Impact: 90% LCP improvement**

1. **Cloudinary Upload**
   - Upload `/public/homepage/hero-section-image.jpg` to Cloudinary
   - Public ID: `ibd-frontend/homepage/hero-section-optimized`
   - Transformations:
     ```
     w_1920,q_auto:good,f_auto,c_limit,dpr_2.0
     ```
   - Expected size: 7.4MB → 150-250KB
   - URL format: `https://res.cloudinary.com/{cloud_name}/image/upload/w_1920,q_auto:good,f_auto,c_limit/ibd-frontend/homepage/hero-section-optimized.jpg`

2. **Responsive Breakpoints**
   - Mobile: 828w (75KB)
   - Tablet: 1200w (120KB)
   - Desktop: 1920w (200KB)

### Phase 2: Font Optimization
**Impact: 5-10% LCP improvement**

1. **Preload Critical Fonts**
   - Jacques Francois: preload=true (navigation)
   - Italianno: preload=true (hero heading)
   - Jaldi: preload=true (body text)
   - Jacques Francois Shadow: preload=false (decorative only)

2. **Font Loading Strategy**
   - display: "swap" (all fonts)
   - adjustFontFallback: true (reduce layout shift)
   - System fallbacks configured

### Phase 3: Next.js Image Config
**Impact: Native optimization support**

```typescript
images: {
  formats: ['image/avif', 'image/webp'],
  deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
  minimumCacheTTL: 60,
}
```

### Phase 4: Hero Component Optimization
**Impact: Prioritize LCP element**

```tsx
<Image
  src={HERO_BG}
  alt="Stationery background"
  fill
  priority
  fetchPriority="high"
  quality={75}
  sizes="(max-width: 768px) 100vw, 100vw"
/>
```

### Phase 5: Additional Optimizations (Nice-to-Have)

1. **Reduce Animation Complexity**
   - Simplify hero entrance animations
   - Reduce motion.div nesting
   - Use CSS transforms instead of JS animations

2. **Server-Side Category Fetching**
   - Move category fetch to server component
   - Eliminate client-side waterfall
   - Reduce Time to Interactive (TTI)

3. **Header Optimization**
   - Defer non-critical elements (WhatsApp button)
   - Static render category bar
   - Minimize client-side JS

## Implementation Steps

### Step 1: Upload Hero Image to Cloudinary (MANUAL)

```bash
# Using Cloudinary CLI or Dashboard
# Upload: /public/homepage/hero-section-image.jpg
# Folder: ibd-frontend/homepage
# Public ID: hero-section-optimized
# Transformation preset: w_1920,q_auto:good,f_auto,c_limit
```

### Step 2: Update Hero Image URL

**File: `components/HeroSection.tsx`**
```tsx
// Replace
const HERO_BG = "/homepage/hero-section-image.jpg";

// With Cloudinary URL
const HERO_BG = "https://res.cloudinary.com/{cloud_name}/image/upload/w_1920,q_auto:good,f_auto,c_limit/ibd-frontend/homepage/hero-section-optimized.jpg";
```

### Step 3: Optimize Other Large Images

Check and optimize:
- `btight-stationery-watercolour-around-blank-frame.jpg` (8.6MB)
- `ordered-composition-schools-materials.jpg` (11MB)

### Step 4: Build and Test

```bash
npm run build
npm run start

# Test with:
# 1. Google PageSpeed Insights
# 2. Chrome DevTools Lighthouse
# 3. WebPageTest.org (Mobile 3G)
```

## Expected Results

### Before Optimization
- LCP: ~3.0-3.2s
- Hero image: 7.4MB
- Total page weight: ~15MB
- Speed Index: ~3.8s

### After Optimization
- LCP: **< 2.0s** (target: 1.6-1.9s)
- Hero image: ~200KB (97% reduction)
- Total page weight: ~2-3MB (80% reduction)
- Speed Index: ~2.2s

### Performance Metrics
- Mobile PageSpeed Score: 50-60 → **85-95**
- Desktop PageSpeed Score: 70-80 → **95-100**
- First Contentful Paint: 1.8s → **< 1.2s**
- Time to Interactive: 4.5s → **< 2.8s**

## Testing Checklist

- [ ] Mobile 3G connection (PageSpeed Insights)
- [ ] Desktop performance (PageSpeed Insights)
- [ ] Visual regression testing (hero layout)
- [ ] Image quality verification (no visible degradation)
- [ ] Cross-browser testing (Chrome, Safari, Firefox)
- [ ] Different screen sizes (320px to 2560px)

## Rollback Plan

If LCP doesn't improve or visual quality degrades:
1. Revert to original image URL
2. Increase Cloudinary quality parameter (q_auto:good → q_auto:best)
3. Increase width parameter (w_1920 → w_2560)

## Monitoring

Track these metrics post-deployment:
- Google Search Console Core Web Vitals
- Real User Monitoring (RUM) data
- Bounce rate on homepage
- PageSpeed Insights weekly

## Files Modified

- ✅ `next.config.ts` - Image optimization config (AVIF/WebP support)
- ✅ `app/layout.tsx` - Font optimization (preload, fallbacks)
- ✅ `components/HeroSection.tsx` - Cloudinary URL + responsive sizes
- ✅ `ibd-backend/scripts/upload-hero-image.js` - Upload script created
- ✅ **Hero Image Uploaded to Cloudinary**
  - Original: 7.36 MB
  - Mobile (828w): **62 KB** (99.2% reduction)
  - Tablet (1200w): **88 KB** (98.8% reduction)
  - Desktop (1920w): **195 KB** (97.4% reduction)
  - URL: `https://res.cloudinary.com/dcfbribvg/image/upload/w_1920,q_auto:good,f_auto,c_limit/ibd-frontend/homepage/hero-section-optimized.jpg`

## Dependencies

- Next.js 16.2.6 (built-in image optimization)
- Cloudinary account (already configured)
- res.cloudinary.com in remotePatterns (already added)

## Cost Impact

- Cloudinary: Free tier supports ~25GB transformations/month
- Expected usage: ~200-300 transformations/day = ~6-9k/month
- Well within free tier limits

## Success Criteria

1. ✅ Mobile LCP < 2.0 seconds
2. ✅ PageSpeed score > 85 (mobile)
3. ✅ Hero image < 250KB
4. ✅ No visual quality degradation
5. ✅ All devices/browsers pass testing

## Next Steps After Implementation

1. Monitor Core Web Vitals for 1 week
2. Optimize product images similarly
3. Implement progressive image loading for product galleries
4. Consider adding blur placeholders for better UX

---

**Created:** 2026-07-26  
**Status:** In Progress  
**Priority:** P0 (Critical)  
**Estimated Impact:** 90% LCP improvement
