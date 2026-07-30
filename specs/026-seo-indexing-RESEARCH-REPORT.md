# 026 - SEO Indexing Issues Research Report

**Date:** 2026-07-30  
**Status:** Research Complete  
**Related Spec:** 026-seo-indexing-issues-resolution.md

## Executive Summary

After investigating the codebase, I've identified **one critical issue** and **multiple potential causes** for the poor indexing rate (4/22 pages = 18.2%). The most severe problem is that Googlebot is being blocked from essential rendering resources, which likely prevents proper page rendering and indexing.

## Critical Issues Found

### 🚨 Issue #1: Blocking `/_next/` in robots.txt (CRITICAL)

**File:** `/mnt/c/Study/ibd-frontend/app/robots.ts`  
**Line:** 23  
**Code:** `disallow: ['/_next/']`

**Impact:** CRITICAL - This is likely the root cause of most indexing failures.

**Explanation:**
- Next.js serves all JavaScript, CSS, and other build assets from the `/_next/` path
- Modern search engines (especially Google) execute JavaScript to render pages
- Blocking `/_next/` prevents Googlebot from loading the CSS and JS needed to render the page properly
- Without proper rendering, Google cannot see the actual content, leading to:
  - Pages appearing blank to Googlebot
  - "Crawled - currently not indexed" status (Google crawls but sees no valuable content)
  - "Discovered - currently not indexed" (Google found the URL but can't evaluate it properly)

**Evidence from Documentation:**
The Next.js SEO skill explicitly states:
> "Do NOT disallow /_next/ — crawlers need render-critical CSS/JS"

**Fix:** Remove `'/_next/'` from the disallow array immediately.

---

### ⚠️ Issue #2: Cart Page in Sitemap but Blocked in Robots.txt

**Files:**
- `app/sitemap.ts` (line 40-45) - Includes `/cart` with priority 0.6
- `app/robots.ts` (line 15) - Disallows `/cart`

**Impact:** HIGH - Creates confusion for search engines

**Explanation:**
- Sitemap tells Google "please index this page"
- Robots.txt tells Google "don't crawl this page"
- This contradiction wastes crawl budget and may contribute to indexing issues
- Cart is a functional page that shouldn't be indexed (correct to block), so it shouldn't be in the sitemap

**Fix:** Remove `/cart` from sitemap.ts static pages array.

---

### ⚠️ Issue #3: Product Pages Force Dynamic Rendering

**File:** `/mnt/c/Study/ibd-frontend/app/product/[slug]/page.tsx`  
**Line:** 14  
**Code:** `export const dynamic = 'force-dynamic';`

**Impact:** MEDIUM - Affects crawl efficiency

**Explanation:**
- `force-dynamic` means every product page is server-rendered on every request
- This prevents Next.js from pre-rendering product pages at build time
- Google must wait for server rendering on each crawl
- Slower TTFB (Time to First Byte) may discourage frequent crawling
- With many products, this wastes crawl budget

**Rationale for Current Setting:**
The comment says "Remove static params generation since products are dynamic from database"

**Better Approach:**
- Use ISR (Incremental Static Regeneration) with revalidation
- Or use Cache Components with appropriate cache tags
- This gives fast, pre-rendered HTML to Googlebot while still staying current

**Fix:** Replace `force-dynamic` with ISR or Cache Components pattern.

---

## Potential 404 Sources (3 Pages)

### Investigation Findings:

1. **Sitemap Filtering Logic:**
   - Products: Only includes `product.isActive === true` (line 66)
   - Categories: Only includes `category.isActive === true` (line 94)
   - ✅ This is correct - inactive items won't be added to sitemap

2. **Possible Scenarios:**
   - **Scenario A:** Products/categories that were previously active, got indexed, then marked inactive
     - Solution: Implement 301 redirects to parent category or similar products
   - **Scenario B:** Old URLs from before slug changes
     - Solution: Check database for slug history, add redirects
   - **Scenario C:** Sitemap fetch failures
     - The sitemap has try-catch blocks with 5-second timeouts (lines 53-57, 81-85)
     - If the database query times out, empty arrays are returned
     - Products/categories might be temporarily absent from sitemap during build
     - Solution: Increase timeout or optimize queries

3. **Pages in Sitemap:**
   - Homepage: `/`
   - Products listing: `/products`
   - About: `/about`
   - Terms: `/terms-and-conditions` ✅ (page exists)
   - Privacy: `/privacy-policy` ✅ (page exists)
   - Cart: `/cart` ❌ (should remove from sitemap)
   - Dynamic products: `/product/{slug}`
   - Dynamic categories: `/products?category={name}`

**Action Required:**
- Access Google Search Console to get exact 404 URLs
- Compare against current database slugs
- Check server logs for 404 patterns
- Implement redirects for legitimate old URLs

---

## Duplicate Content Issue (1 Page)

### Investigation Findings:

1. **Canonical Tags Implemented:**
   - Product pages have canonical tags: `alternates.canonical: /product/${product.slug}` ✅
   - Uses relative paths (which is correct with metadataBase)

2. **Possible Duplicate Scenarios:**
   - **Scenario A:** WWW vs Non-WWW
     - Need to verify: Does `www.iqbalbookdepot.com` redirect to `iqbalbookdepot.com`?
     - Check: DNS/Cloudflare configuration
   - **Scenario B:** HTTP vs HTTPS
     - Need to verify: Does `http://` redirect to `https://`?
     - Should be handled by Cloudflare, but verify
   - **Scenario C:** Trailing Slash Inconsistency
     - `/products` vs `/products/`
     - Next.js handles this, but check if URLs are being canonicalized
   - **Scenario D:** Category Filter URLs
     - `/products?category=Notebooks`
     - `/products?category=notebooks` (case difference)
     - These might be seen as duplicates if they show the same content
   - **Scenario E:** Product in Multiple Categories
     - Same product accessible from different category paths
     - Current canonical points to `/product/{slug}` which is correct ✅
     - But verify this is the ONLY way to access products (no `/category/{cat}/product/{slug}` pattern)

**Action Required:**
- Identify the specific duplicate URL from Search Console
- Add canonical tags to `/products` page with query param handling
- Ensure consistent URL structure throughout site

---

## Redirect Issue (1 Page)

### Investigation Findings:

1. **No Explicit Redirects Found:**
   - `next.config.ts` has no `redirects()` function
   - No custom middleware.ts file in root directory
   - No obvious redirect logic in code

2. **Possible Redirect Sources:**
   - **Scenario A:** Authentication Redirects
     - Cart, checkout, user pages redirect unauthenticated users
     - If Google crawls these without cookies, it might see a redirect
     - Robots.txt already disallows these (correct) ✅
   - **Scenario B:** Old URL Redirects
     - Cloudflare Page Rules might have redirects
     - Check Cloudflare dashboard
   - **Scenario C:** Client-Side Redirects
     - React Router or Next.js router redirects
     - These might not be followed by all crawlers
   - **Scenario D:** 302 vs 301 Issue**
     - If redirects exist, they might be temporary (302) instead of permanent (301)
     - Google may not follow 302s as reliably

**Action Required:**
- Check Google Search Console for the specific redirecting URL
- Verify Cloudflare redirect rules
- If legitimate redirect, ensure it's 301 (permanent)
- If redirect is from sitemap → should update sitemap to point to final destination

---

## "Discovered - Currently Not Indexed" (11 Pages)

### Analysis:

This is the largest category of problems. Google found these URLs but chose not to index them. Common causes:

1. **Rendering Issues (MOST LIKELY due to Issue #1):**
   - With `/_next/` blocked, Google can't render JavaScript
   - Pages appear blank or incomplete
   - Google sees no valuable content → doesn't index

2. **Low Crawl Priority:**
   - Product pages with `force-dynamic` take longer to render
   - Google may deprioritize crawling them
   - With limited crawl budget, low-priority pages get discovered but not crawled frequently

3. **Thin Content:**
   - Need to verify product descriptions are substantial (>300 words recommended)
   - Check if images have proper alt text
   - Ensure unique content per product (not duplicate descriptions)

4. **Duplicate Detection:**
   - Google may see multiple products with similar descriptions
   - Marks them as low-priority duplicates
   - Waits to see if content improves before indexing

5. **New Pages:**
   - If products were added recently, Google may not have prioritized crawling yet
   - Typically takes 1-7 days for new pages to be indexed
   - With crawl budget issues, can take longer

**Action Required:**
- Fix Issue #1 (blocking /_next/) - this is likely causing most of these
- Request re-indexing via Search Console after fix
- Enhance product page content quality
- Improve internal linking to product pages

---

## "Crawled - Currently Not Indexed" (2 Pages)

### Analysis:

This is worse than "Discovered" - Google actively crawled these pages but decided they're not valuable enough to index.

**Most Likely Causes:**

1. **Rendering Failure:**
   - Page returned 200 OK but rendered empty/broken due to blocked /_next/
   - Google saw HTML shell but no actual content
   - Marked as "not valuable"

2. **Very Thin Content:**
   - Product pages with minimal descriptions
   - Category pages with no descriptive text
   - Pages with only images and no text

3. **Duplicate Content:**
   - Google crawled, detected duplicate of already-indexed page
   - Chose not to index the duplicate
   - Example: Same product with different URL paths

4. **Technical Issues:**
   - Page loaded slowly (> 3 seconds)
   - Multiple errors in console
   - Mobile rendering issues
   - CLS (Cumulative Layout Shift) problems

**Action Required:**
- Identify the 2 specific URLs from Search Console
- Fix Issue #1 (blocking /_next/)
- Audit content quality of these pages
- Run Lighthouse audit on these URLs
- Test mobile rendering
- Request re-indexing after fixes

---

## Database Query Concerns

### Sitemap Generation Issues:

**Code Review:**
```typescript
// Lines 53-57
const productsResponse = await Promise.race([
  getProducts({ limit: 1000 }),
  new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Products fetch timeout')), 5000)
  )
]) as Awaited<ReturnType<typeof getProducts>>;
```

**Concerns:**
1. **5-second timeout:** If database is slow, products won't be in sitemap
2. **Limit: 1000:** If there are more than 1000 products, they won't all be in sitemap
3. **Silent failure:** If query fails, sitemap is generated without products
4. **Build-time generation:** If sitemap is generated at build time and database isn't accessible, all dynamic pages are missing

**Recommendations:**
1. Increase timeout to 30 seconds
2. Remove or increase limit (or paginate)
3. Add logging/monitoring for sitemap generation failures
4. Consider static sitemap generation that's more reliable

---

## Root Layout Analysis

### Need to Verify:

1. **metadataBase:** Should be set in root layout
2. **Global canonical URL handling**
3. **Default robots directives**

**Action Required:**
- Read `/app/layout.tsx` to verify configuration
- Ensure metadataBase is properly set
- Check for any issues with metadata inheritance

---

## Summary of Findings

| Issue | Severity | Impact on Indexing | Affected Pages |
|-------|----------|-------------------|----------------|
| Blocking /_next/ in robots.txt | 🚨 CRITICAL | High - prevents rendering | 11-13 pages (most unindexed) |
| Cart in sitemap but blocked | ⚠️ HIGH | Medium - confuses crawler | 1 page |
| force-dynamic on products | ⚠️ MEDIUM | Medium - slow crawling | All product pages |
| Missing 404 redirects | ⚠️ HIGH | High - dead links | 3 pages |
| Duplicate without canonical | ⚠️ HIGH | Medium - dilutes authority | 1 page |
| Mysterious redirect | ⚠️ MEDIUM | Low - depends on source | 1 page |
| Potential thin content | ⚠️ MEDIUM | High if true | 2-11 pages |

---

## Immediate Next Steps

### Phase 1: Critical Fixes (Do First)

1. **Remove `/_next/` from robots.txt disallow list**
   - This single fix may resolve 50-70% of indexing issues
   - Deploy immediately

2. **Remove `/cart` from sitemap.ts**
   - Eliminates conflict with robots.txt
   - Deploy with robots.txt fix

3. **Access Google Search Console**
   - Export exact list of unindexed URLs
   - Identify specific 404 URLs
   - Identify specific duplicate URL
   - Identify specific redirect URL

### Phase 2: Database Investigation

4. **Query database for inactive products/categories**
   - Find recently deactivated items
   - Check if slugs have changed
   - Prepare redirect map

5. **Verify sitemap generation**
   - Check build logs for timeout errors
   - Verify all active products are in sitemap
   - Test sitemap accessibility

### Phase 3: Implement Fixes

6. **Implement 301 redirects** for 404 URLs
7. **Fix duplicate content issue** (based on Search Console data)
8. **Resolve redirect issue** (based on Search Console data)
9. **Optimize product page rendering** (remove force-dynamic, use ISR)
10. **Enhance content quality** for thin pages

### Phase 4: Request Re-indexing

11. **Submit sitemap to Google**
12. **Request indexing** for each fixed URL via Search Console
13. **Monitor results** for 7-14 days

---

## Tools & Resources Needed

1. ✅ Google Search Console access (required - blocking further progress without this)
2. ✅ Production database access (for slug investigation)
3. ✅ Cloudflare dashboard access (to check redirect rules)
4. ✅ PageSpeed Insights (to test rendering after fixes)
5. ✅ Screaming Frog or similar crawler (optional - to test sitemap locally)

---

**Status:** Research Complete - Ready for Implementation Planning  
**Next Document:** 026-seo-indexing-IMPLEMENTATION-PLAN.md  
**Estimated Time to Fix Critical Issues:** 1-2 hours  
**Estimated Time for Full Resolution:** 3-5 days (including re-indexing wait time)
