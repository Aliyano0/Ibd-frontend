# 026 - SEO Indexing Issues Implementation Plan

**Date:** 2026-07-30  
**Status:** Ready for Implementation  
**Related Docs:** 
- 026-seo-indexing-issues-resolution.md
- 026-seo-indexing-RESEARCH-REPORT.md

## Implementation Overview

This plan addresses the critical SEO indexing issues preventing Google from properly indexing iqbalbookdepot.com. Current status: 4/22 pages indexed (18.2%). Target: 95%+ indexing rate within 30 days.

---

## Phase 1: Critical Fixes (Deploy Immediately)

### Task 1.1: Remove `/_next/` from robots.txt ⚠️ CRITICAL

**Priority:** P0 - Deploy immediately  
**Impact:** Fixes ~70% of indexing issues  
**Time Estimate:** 5 minutes  

**Current Code:** `/mnt/c/Study/ibd-frontend/app/robots.ts`

```typescript
// Line 23 - REMOVE THIS
disallow: [
  '/api/',
  '/admin/',
  '/user',
  '/checkout',
  '/cart',
  '/login',
  '/register',
  '/verify-email',
  '/forgot-password',
  '/reset-password',
  '/cdn-cgi/',
  '/_next/',  // ❌ REMOVE THIS LINE
],
```

**Fixed Code:**

```typescript
disallow: [
  '/api/',
  '/admin/',
  '/user',
  '/checkout',
  '/cart',
  '/login',
  '/register',
  '/verify-email',
  '/forgot-password',
  '/reset-password',
  '/cdn-cgi/',
  // /_next/ removed - crawlers need these assets to render the page
],
```

**Why This Matters:**
- Next.js serves all JavaScript and CSS from `/_next/`
- Googlebot needs these files to render JavaScript-based pages
- Without them, Google sees blank pages with no content
- This causes "Crawled - currently not indexed" and "Discovered - currently not indexed" statuses

**Testing:**
```bash
# After deployment, verify robots.txt
curl https://iqbalbookdepot.com/robots.txt | grep "_next"
# Should NOT appear in any disallow directive
```

---

### Task 1.2: Remove `/cart` from Sitemap

**Priority:** P0 - Deploy with Task 1.1  
**Impact:** Eliminates crawler confusion  
**Time Estimate:** 3 minutes  

**Current Code:** `/mnt/c/Study/ibd-frontend/app/sitemap.ts` (lines 40-45)

```typescript
// ❌ REMOVE THIS ENTIRE BLOCK
{
  url: `${baseUrl}/cart`,
  lastModified: new Date(),
  changeFrequency: 'weekly',
  priority: 0.6,
},
```

**Why This Matters:**
- Cart is blocked in robots.txt (correct - shouldn't be indexed)
- But sitemap tells Google "please index this"
- This contradiction wastes crawl budget and confuses the crawler

**Testing:**
```bash
# After deployment
curl https://iqbalbookdepot.com/sitemap.xml | grep "/cart"
# Should return nothing
```

---

### Task 1.3: Verify and Deploy

**Steps:**
1. Make both changes above
2. Test locally:
   ```bash
   npm run build
   npm run start
   curl http://localhost:3000/robots.txt
   curl http://localhost:3000/sitemap.xml
   ```
3. Deploy to production
4. Verify live:
   ```bash
   curl https://iqbalbookdepot.com/robots.txt
   curl https://iqbalbookdepot.com/sitemap.xml
   ```
5. Ping Google to re-crawl:
   ```
   Visit: https://www.google.com/ping?sitemap=https://iqbalbookdepot.com/sitemap.xml
   ```

**Expected Impact:**
- Within 1-3 days, Google should re-crawl and start indexing previously blocked pages
- Monitor Search Console coverage report daily

---

## Phase 2: Access Google Search Console Data

### Task 2.1: Export Unindexed URLs

**Priority:** P1 - Required before proceeding  
**Time Estimate:** 15 minutes  

**Steps:**
1. Log into Google Search Console
2. Navigate to: Indexing → Pages
3. Filter by "Not indexed"
4. For each issue type, click and export:
   - Not found (404) - 3 pages
   - Duplicate without user-selected canonical - 1 page
   - Page with redirect - 1 page
   - Discovered - currently not indexed - 11 pages
   - Crawled - currently not indexed - 2 pages

5. Create a spreadsheet with:
   - URL
   - Issue Type
   - Last Crawl Date
   - Screenshot of error details

**Deliverable:** Export file saved to:
`/mnt/c/Study/ibd-frontend/iqbalbookdepot.com-Coverage-2026-07-27/unindexed-urls-detailed.csv`

---

## Phase 3: Fix 404 Errors (3 Pages)

### Task 3.1: Identify 404 URLs

**Priority:** P1  
**Time Estimate:** 30 minutes  

**Investigation Steps:**

1. **Check database for inactive products:**
```sql
-- Run against production database
SELECT id, name, slug, isActive, deletedAt, updatedAt
FROM Product
WHERE isActive = false OR deletedAt IS NOT NULL
ORDER BY updatedAt DESC
LIMIT 50;
```

2. **Check for slug changes:**
```sql
-- If you have a slug history table
SELECT oldSlug, newSlug, changedAt
FROM ProductSlugHistory
ORDER BY changedAt DESC;
```

3. **Cross-reference with Search Console 404 URLs**

4. **Common scenarios to check:**
   - `/product/old-product-name` → product was deleted
   - `/products?category=Old-Category` → category was renamed
   - `/privacy` → should be `/privacy-policy`
   - `/terms` → should be `/terms-and-conditions`

---

### Task 3.2: Implement Redirects

**Priority:** P1  
**Time Estimate:** 1 hour  

**Implementation:** Add redirects to `next.config.ts`

```typescript
// /mnt/c/Study/ibd-frontend/next.config.ts

const nextConfig: NextConfig = {
  // ... existing config ...
  
  async redirects() {
    return [
      // Example: Old product URL → New product URL
      {
        source: '/product/old-notebook-slug',
        destination: '/product/new-notebook-slug',
        permanent: true, // 301 redirect
      },
      // Example: Deleted product → Category page
      {
        source: '/product/deleted-product',
        destination: '/products?category=Notebooks',
        permanent: true,
      },
      // Example: Old category name
      {
        source: '/products?category=Old%20Name',
        destination: '/products?category=New%20Name',
        permanent: true,
      },
      // Add more based on actual 404s from Search Console
    ];
  },
};
```

**Alternative: Dynamic 404 Handling**

If 404s are for legitimately deleted products, consider a smart 404 page:

```typescript
// app/product/[slug]/not-found.tsx
export default function ProductNotFound() {
  return (
    <div>
      <h1>Product Not Found</h1>
      <p>This product may have been discontinued.</p>
      {/* Show related products or search */}
      <Link href="/products">Browse All Products</Link>
    </div>
  );
}
```

**Testing:**
```bash
# Test each redirect
curl -I https://iqbalbookdepot.com/product/old-slug
# Should return: HTTP/2 301
# Location: https://iqbalbookdepot.com/product/new-slug
```

---

## Phase 4: Fix Duplicate Content (1 Page)

### Task 4.1: Identify Duplicate URL

**Priority:** P1  
**Time Estimate:** 20 minutes  

**Check these common scenarios:**

1. **WWW vs Non-WWW:**
```bash
curl -I https://www.iqbalbookdepot.com
curl -I https://iqbalbookdepot.com
# One should redirect to the other (301)
```

2. **HTTP vs HTTPS:**
```bash
curl -I http://iqbalbookdepot.com
# Should redirect to https:// (301)
```

3. **Trailing slashes:**
```bash
curl -I https://iqbalbookdepot.com/products/
curl -I https://iqbalbookdepot.com/products
# Should be consistent
```

4. **Category filter case sensitivity:**
```bash
curl -I "https://iqbalbookdepot.com/products?category=Notebooks"
curl -I "https://iqbalbookdepot.com/products?category=notebooks"
# Should canonicalize to one version
```

---

### Task 4.2: Implement Canonical Tags for Products Page

**Priority:** P1  
**Time Estimate:** 15 minutes  

**File:** `/mnt/c/Study/ibd-frontend/app/products/page.tsx`

**Current:** Likely missing generateMetadata

**Add:**
```typescript
import type { Metadata } from 'next';

type Props = {
  searchParams: Promise<{ category?: string; search?: string }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  
  // Build canonical URL - always lowercase category names
  let canonicalPath = '/products';
  if (params.category) {
    const normalizedCategory = params.category.toLowerCase();
    canonicalPath = `/products?category=${encodeURIComponent(normalizedCategory)}`;
  }
  
  return {
    title: params.category 
      ? `${params.category} - Stationery Products` 
      : 'All Products - Iqbal Book Depot',
    description: params.category
      ? `Browse our ${params.category} collection. Quality stationery and office supplies in Pakistan.`
      : 'Browse all stationery products at Iqbal Book Depot. Notebooks, pens, office supplies and more.',
    alternates: {
      canonical: canonicalPath,
    },
  };
}
```

---

### Task 4.3: Check DNS/Cloudflare Redirects

**Priority:** P1  
**Time Estimate:** 10 minutes  

**Steps:**
1. Log into Cloudflare dashboard
2. Check Page Rules for redirects
3. Verify DNS records:
   - `iqbalbookdepot.com` (root)
   - `www.iqbalbookdepot.com` (should redirect or be separate)
4. Ensure HTTPS is forced (should be default with Cloudflare)

**Recommendation:**
- Canonical domain: `https://iqbalbookdepot.com` (no www)
- Redirect: `www.iqbalbookdepot.com` → `iqbalbookdepot.com` (301)
- Force HTTPS: Yes

---

## Phase 5: Fix Redirect Issue (1 Page)

### Task 5.1: Identify Redirecting Page

**Priority:** P2  
**Time Estimate:** 20 minutes  

**Steps:**
1. Get URL from Search Console
2. Test with curl:
```bash
curl -I -L https://iqbalbookdepot.com/[url-from-console]
# Check status codes (look for 301, 302, 307, 308)
```

3. Check if it's an auth-protected page:
```bash
# Pages that redirect when not authenticated:
/checkout → /login
/user → /login
```

**If it's an auth page:**
- Already blocked in robots.txt ✅
- Remove from sitemap if present
- This is expected behavior

**If it's a content page:**
- Determine if redirect is necessary
- If yes: Change to 301 (permanent)
- If no: Fix the underlying issue causing redirect

---

### Task 5.2: Fix Based on Scenario

**Scenario A: Unnecessary Redirect**
```typescript
// Remove redirect logic from page or middleware
// Serve content directly
```

**Scenario B: Legitimate Redirect**
```typescript
// Update sitemap to point to final destination
// Ensure redirect is 301, not 302

// In next.config.ts
async redirects() {
  return [
    {
      source: '/old-path',
      destination: '/new-path',
      permanent: true, // 301 - important!
    },
  ];
}
```

---

## Phase 6: Optimize Product Page Rendering

### Task 6.1: Remove force-dynamic

**Priority:** P2  
**Impact:** Improves crawl efficiency  
**Time Estimate:** 30 minutes  

**Current Code:** `/mnt/c/Study/ibd-frontend/app/product/[slug]/page.tsx`

```typescript
// Line 14 - REMOVE THIS
export const dynamic = 'force-dynamic';
```

**Replace with ISR (Incremental Static Regeneration):**

```typescript
// Use Cache Components pattern (Next.js 16+)
import { cacheLife, cacheTag } from 'next/cache';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  "use cache";
  cacheLife("hours"); // Revalidate every hour
  cacheTag("product-metadata");
  
  const { slug } = await params;
  // ... rest of generateMetadata
}

export default async function ProductPage({ params }: Props) {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  
  const { slug } = await params;
  // ... rest of page component
}
```

**Why This Matters:**
- Pages pre-render at build time or first request
- Googlebot gets instant HTML (no server rendering wait)
- Pages stay fresh with periodic revalidation
- Better crawl efficiency

**Testing:**
```bash
# Build and check
npm run build
# Should see: ● /product/[slug] (ISR) or (SSG with Cache)

# Test in production
curl -I https://iqbalbookdepot.com/product/some-product
# Check X-Next-Cache header
# First request: MISS
# Second request: HIT (cached)
```

---

## Phase 7: Enhance Content Quality

### Task 7.1: Audit Content Length

**Priority:** P2  
**Time Estimate:** 2 hours  

**Query database for thin content:**
```sql
SELECT 
  id, 
  name, 
  slug, 
  LENGTH(description) as desc_length,
  isActive
FROM Product
WHERE isActive = true
  AND LENGTH(description) < 300
ORDER BY desc_length ASC;
```

**Standards:**
- Product pages: Minimum 300 words
- Category pages: Minimum 500 words
- Static pages: Minimum 800 words

---

### Task 7.2: Enhance Product Descriptions

**Priority:** P2  
**Time Estimate:** 4-8 hours (depends on product count)  

**Template for Rich Descriptions:**

```markdown
# [Product Name]

[Opening paragraph - 50 words describing what it is and who it's for]

## Features
- Feature 1 with details
- Feature 2 with details
- Feature 3 with details

## Specifications
- Size/Dimensions
- Material
- Color options
- Page count (for notebooks)

## Why Choose This Product?
[2-3 paragraphs explaining benefits, use cases, quality]

## Perfect For:
- Students
- Office professionals
- Artists
- [Other user types]

## Care Instructions
[If applicable]

## About Iqbal Book Depot
[Brief brand message and trust signals]
```

**Implementation:**
1. Identify products with <300 word descriptions
2. Research each product
3. Write enhanced descriptions using template
4. Update database via admin panel or direct SQL
5. Deploy changes
6. Request re-indexing in Search Console

---

### Task 7.3: Add Alt Text to Images

**Priority:** P2  
**Time Estimate:** 2 hours  

**Check current image implementation:**
```typescript
// Product images should have descriptive alt text
<Image
  src={product.images[0].url}
  alt={`${product.name} - ${product.categories[0]?.name || 'Stationery'}`}
  width={800}
  height={600}
/>
```

**Database schema check:**
```sql
-- If images have alt field in database
SELECT id, url, alt FROM ProductImage WHERE alt IS NULL OR alt = '';
```

**If missing, add:**
- Product name
- Product category
- Key feature or color
- Example: "Blue spiral notebook with 200 ruled pages"

---

## Phase 8: Sitemap Optimization

### Task 8.1: Improve Sitemap Reliability

**Priority:** P2  
**Time Estimate:** 30 minutes  

**Current Issues:**
- 5-second timeout (too short)
- Limit of 1000 products (may truncate)
- Silent failures

**Improved Code:** `/mnt/c/Study/ibd-frontend/app/sitemap.ts`

```typescript
// Increase timeout to 30 seconds
const productsResponse = await Promise.race([
  getProducts({ limit: 5000 }), // Increase limit
  new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Products fetch timeout')), 30000) // 30s
  )
]) as Awaited<ReturnType<typeof getProducts>>;
```

**Better: Add Error Logging**

```typescript
try {
  const productsResponse = await Promise.race([
    getProducts({ limit: 5000 }),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Products fetch timeout')), 30000)
    )
  ]) as Awaited<ReturnType<typeof getProducts>>;
  
  // ... existing code ...
  
  console.log(`Sitemap generated with ${products.length} products, ${categories.length} categories`);
} catch (error) {
  console.error('[SITEMAP ERROR] Failed to fetch products:', error);
  // Consider: Send alert to monitoring service
}
```

---

### Task 8.2: Verify Sitemap Completeness

**Priority:** P2  
**Time Estimate:** 15 minutes  

**Steps:**
1. Count active products in database:
```sql
SELECT COUNT(*) FROM Product WHERE isActive = true;
```

2. Count URLs in sitemap:
```bash
curl https://iqbalbookdepot.com/sitemap.xml | grep -o "<url>" | wc -l
```

3. Compare counts:
   - Expected: Static pages (5) + Active products + Active categories
   - Actual: Count from sitemap

4. If mismatch: Investigate timeout issues or database query problems

---

## Phase 9: Request Re-indexing

### Task 9.1: Submit Updated Sitemap

**Priority:** P1 - After Phase 1 deployment  
**Time Estimate:** 5 minutes  

**Steps:**
1. Verify sitemap is live:
```bash
curl https://iqbalbookdepot.com/sitemap.xml
```

2. Ping Google:
```
https://www.google.com/ping?sitemap=https://iqbalbookdepot.com/sitemap.xml
```

3. In Google Search Console:
   - Go to Sitemaps
   - Remove old sitemap if present
   - Add: `https://iqbalbookdepot.com/sitemap.xml`
   - Click Submit

---

### Task 9.2: Request Indexing for Fixed URLs

**Priority:** P1 - After fixes deployed  
**Time Estimate:** 30 minutes  

**Process for each fixed URL:**
1. Open Google Search Console
2. Use URL Inspection Tool at top
3. Enter URL: `https://iqbalbookdepot.com/product/...`
4. Wait for inspection to complete
5. Click "Request Indexing"
6. Wait for confirmation

**Prioritize:**
- Homepage
- /products
- /about
- Top 10 most important product pages

**Note:** Google limits indexing requests
- ~10-12 requests per day
- Spread requests over 2-3 days if needed

---

## Phase 10: Monitoring & Validation

### Task 10.1: Set Up Daily Monitoring

**Priority:** P1  
**Time Estimate:** 30 minutes  

**What to Monitor:**

1. **Google Search Console - Coverage Report**
   - Check daily for first week
   - Check weekly after that
   - Track: Indexed pages count (target: 21+)

2. **Google Search Console - Sitemaps**
   - Status: Success
   - Discovered URLs: Should match sitemap count
   - Date: Should update after changes

3. **Analytics - Organic Traffic**
   - Sessions from Google Organic
   - New pages receiving impressions
   - CTR improvements

4. **Search Console - Performance**
   - Total impressions
   - Total clicks
   - Average position
   - Top queries

**Create a Tracking Sheet:**
| Date | Indexed | Not Indexed | Impressions | Clicks | Top Position |
|------|---------|-------------|-------------|--------|--------------|
| 2026-07-30 | 4 | 18 | 24 | 2 | 45 |
| 2026-08-01 | ? | ? | ? | ? | ? |

---

### Task 10.2: Validation Checklist

**Run 7 days after deployment:**

- [ ] robots.txt does NOT block `/_next/`
- [ ] Sitemap does NOT include `/cart`
- [ ] All 404 URLs have redirects or are removed from sitemap
- [ ] Duplicate content issue resolved (canonical tags present)
- [ ] Redirect issue resolved
- [ ] Product pages cached (check X-Next-Cache header)
- [ ] At least 15 pages indexed (target: 70% = 15/22)
- [ ] No new critical errors in Search Console
- [ ] Impressions increased by at least 25%

**Run 30 days after deployment:**

- [ ] At least 21 pages indexed (target: 95% = 21/22)
- [ ] Zero critical indexing errors
- [ ] Impressions increased by 100%+
- [ ] At least 10 clicks per day from organic search
- [ ] Some pages ranking in top 20 for target keywords

---

## Testing Strategy

### Local Testing

**Before deployment, test:**

```bash
# 1. Build production build
npm run build

# 2. Start production server locally
npm run start

# 3. Test robots.txt
curl http://localhost:3000/robots.txt | grep "_next"
# Should NOT appear in disallow

# 4. Test sitemap
curl http://localhost:3000/sitemap.xml | grep "cart"
# Should NOT appear

# 5. Test redirects (if added)
curl -I http://localhost:3000/old-url
# Should return 301 with Location header

# 6. Test product page rendering
curl http://localhost:3000/product/some-slug | grep "<title>"
# Should contain proper title

# 7. Check for JavaScript errors
# Open in browser, check console
open http://localhost:3000

# 8. Test mobile rendering
# Use Chrome DevTools mobile emulation
```

---

### Production Verification

**After deployment:**

```bash
# 1. Verify robots.txt
curl https://iqbalbookdepot.com/robots.txt

# 2. Verify sitemap
curl https://iqbalbookdepot.com/sitemap.xml | head -100

# 3. Check sitemap count
curl https://iqbalbookdepot.com/sitemap.xml | grep -o "<url>" | wc -l

# 4. Test product page cache
curl -I https://iqbalbookdepot.com/product/some-slug
# Look for: X-Next-Cache: HIT (on second request)

# 5. Verify canonical tags
curl https://iqbalbookdepot.com/product/some-slug | grep "canonical"
# Should have: <link rel="canonical" href="..." />

# 6. Check page rendering
# Use Google's Rich Results Test
# URL: https://search.google.com/test/rich-results
# Enter: https://iqbalbookdepot.com/product/some-slug

# 7. Mobile-Friendly Test
# URL: https://search.google.com/test/mobile-friendly
```

---

## Rollback Plan

If issues arise after deployment:

### Immediate Rollback (if site breaks)

```bash
# Revert git commits
git log --oneline -5  # Find commit hash before changes
git revert <commit-hash>
git push origin main

# Or if using Vercel/similar
# Rollback to previous deployment in dashboard
```

### Partial Rollback (if specific fix causes issues)

**Scenario: Removing force-dynamic breaks product pages**
```typescript
// Temporarily add back
export const dynamic = 'force-dynamic';
// Investigate caching issue
// Fix properly with different caching strategy
```

**Scenario: Redirects cause redirect loops**
```typescript
// Comment out problematic redirects in next.config.ts
async redirects() {
  return [
    // {
    //   source: '/problematic-path',
    //   destination: '/destination',
    //   permanent: true,
    // },
  ];
}
```

---

## Success Criteria

### Week 1 Success Metrics
- ✅ robots.txt fixed (/_next/ not blocked)
- ✅ Sitemap fixed (cart removed)
- ✅ 404 redirects implemented
- ✅ At least 10 pages indexed (45% improvement)
- ✅ Zero new critical errors

### Week 2 Success Metrics
- ✅ Duplicate content issue resolved
- ✅ Redirect issue resolved
- ✅ Product pages using ISR/caching
- ✅ At least 15 pages indexed (70% of total)
- ✅ Impressions up 50%+

### Week 4 Success Metrics
- ✅ At least 21 pages indexed (95% of total)
- ✅ All critical issues resolved
- ✅ Impressions up 100%+
- ✅ Some pages ranking in top 20
- ✅ Consistent daily organic traffic

---

## Risk Assessment & Mitigation

### High Risk: Breaking Production Site

**Risk:** Code changes break critical functionality  
**Probability:** Low  
**Impact:** High  
**Mitigation:**
- Test thoroughly locally before deployment
- Deploy during low-traffic hours
- Monitor error logs immediately after deployment
- Have rollback plan ready
- Test key user flows after deployment

### Medium Risk: Indexing Doesn't Improve

**Risk:** Fixes don't result in better indexing  
**Probability:** Medium  
**Impact:** Medium  
**Mitigation:**
- Fix most critical issue first (/_next/ blocking)
- Wait 7 days before declaring failure (Google needs time)
- Have backup plan: Escalate to Google Search Console support
- Consider professional SEO audit if issues persist

### Low Risk: Temporary Traffic Drop

**Risk:** Changes cause brief traffic dip during re-indexing  
**Probability:** Medium  
**Impact:** Low  
**Mitigation:**
- Expect 2-3 days of fluctuation
- Monitor closely but don't panic
- Trust the process - proper fixes lead to long-term gains

---

## Timeline Summary

| Phase | Tasks | Time | When |
|-------|-------|------|------|
| Phase 1 | Critical fixes (robots.txt, sitemap) | 30 min | Day 1 |
| Phase 2 | Get Search Console data | 15 min | Day 1 |
| Phase 3 | Fix 404s | 1.5 hours | Day 1-2 |
| Phase 4 | Fix duplicates | 45 min | Day 2 |
| Phase 5 | Fix redirects | 30 min | Day 2 |
| Phase 6 | Optimize rendering | 30 min | Day 3 |
| Phase 7 | Content enhancement | 6-10 hours | Day 4-5 |
| Phase 8 | Sitemap optimization | 45 min | Day 5 |
| Phase 9 | Request re-indexing | 30 min | Day 5 |
| Phase 10 | Monitor | Ongoing | Days 6-30 |

**Total Estimated Time:** 12-16 hours of work + 30 days monitoring

---

## Next Steps

1. **Immediate (Today):**
   - Deploy Phase 1 fixes (robots.txt + sitemap)
   - Access Google Search Console
   - Export detailed unindexed URLs list

2. **Day 1-2:**
   - Implement 404 redirects
   - Fix duplicate content issue
   - Fix redirect issue

3. **Day 3-5:**
   - Optimize product page rendering
   - Enhance content quality
   - Improve sitemap reliability
   - Request re-indexing

4. **Week 2-4:**
   - Monitor daily
   - Adjust strategy based on results
   - Celebrate when indexing improves!

---

**Status:** Ready for Implementation  
**Owner:** Development Team  
**Estimated Completion:** 2026-08-05 (fixes) + 30 days (re-indexing)  
**Expected Outcome:** 95%+ pages indexed, 2x impressions, 5x clicks
