# SEO Indexing Issues Resolution - August 2026

**Spec ID:** 036  
**Date:** 2026-08-31  
**Status:** Completed  
**Priority:** Critical  

## Overview

Fixed critical SEO indexing issues affecting 33 pages identified in Google Search Console coverage report. Issues included canonical URL mismatches, missing URL normalization, inadequate noindex directives, and missing 404 handling.

## Problem Analysis

### Coverage Report Summary (2026-08-31)

**Critical Issues (33 pages):**
- 8 pages: Alternate page with proper canonical tag (validation failed)
- 6 pages: Page with redirect (validation failed)
- 5 pages: Not found (404) - broken URLs
- 2 pages: Blocked by robots.txt (validation not started)
- 1 page: Redirect error (validation started)
- 7 pages: Discovered - currently not indexed
- 4 pages: Crawled - currently not indexed

**Non-Critical Issues:**
- 1 page: Indexed though blocked by robots.txt

### Root Causes Identified

#### 1. Canonical URL Case-Sensitivity Mismatch
**Problem:** Sitemap generated category URLs with original case (`/products?category=Notebooks`) while page metadata normalized to lowercase (`/products?category=notebooks`). This created duplicate URLs with conflicting canonical tags.

**Files affected:**
- `app/sitemap.ts` - Generated mixed-case category URLs
- `app/products/page.tsx` - Normalized canonicals to lowercase

**Impact:** Google saw two versions of the same page with different canonicals, causing "Alternate page with proper canonical tag" errors.

#### 2. Missing URL Normalization Middleware
**Problem:** No middleware to handle:
- Case-sensitivity variations in query parameters
- Trailing slash redirects
- URL normalization

**Impact:** Multiple URL variations (with/without trailing slash, different case) treated as separate pages, diluting SEO value and creating duplicate content issues.

#### 3. Inadequate Noindex Directives
**Problem:** Protected pages blocked in `robots.txt` lacked explicit `noindex` meta tags.

**Pages affected:**
- `/cart`
- `/checkout`
- `/login`
- `/register`
- `/user`
- `/forgot-password`
- `/reset-password`
- `/verify-email`

**Impact:** Google may still index pages blocked only via robots.txt, especially if linked from external sites. Best practice is robots.txt + meta robots for belt-and-suspenders protection.

#### 4. Missing Custom 404 Page
**Problem:** No custom `not-found.tsx` with proper SEO metadata and user-friendly error handling.

**Impact:** Poor UX for broken links and no explicit `noindex` on 404 pages.

## Implementation

### 1. Sitemap Normalization

**File:** `app/sitemap.ts`

**Changes:**
```typescript
// Before:
url: `${baseUrl}/products?category=${encodeURIComponent(category.name)}`

// After:
url: `${baseUrl}/products?category=${encodeURIComponent(category.name.toLowerCase())}`
```

**Result:** Sitemap URLs now match canonical URLs defined in page metadata, eliminating conflicts.

---

### 2. URL Normalization Middleware

**File:** `middleware.ts` (new)

**Features:**
1. **Category parameter normalization:**
   - Detects mixed-case category parameters
   - 301 redirects to lowercase version
   - Example: `/products?category=Notebooks` → `/products?category=notebooks`

2. **Trailing slash removal:**
   - Removes trailing slashes from all paths except root
   - 301 redirect to canonical version
   - Example: `/products/` → `/products`

3. **Security headers:**
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: DENY`
   - `X-XSS-Protection: 1; mode=block`
   - `Referrer-Policy: strict-origin-when-cross-origin`

**Matcher configuration:**
- Excludes: `_next/static`, `_next/image`, static assets (images, xml, txt)
- Applies to: All dynamic routes and pages

---

### 3. Noindex Meta Tags for Protected Pages

**Approach:** Used Next.js route groups for clean organization with shared metadata.

**Route Group Structure:**
```
app/
  (protected)/              ← Route group (parentheses = not in URL)
    layout.tsx              ← Shared layout with noindex for all children
    cart/
      page.tsx
    checkout/
      page.tsx
    login/
      page.tsx
    register/
      page.tsx
    user/
      page.tsx
    forgot-password/
      page.tsx
    reset-password/
      page.tsx
    verify-email/
      page.tsx
```

**Key Benefits:**
- **DRY principle**: One layout instead of 8 duplicate files
- **Follows Next.js best practices**: Route groups explicitly recommended for organizing sections
- **URLs unchanged**: `(protected)` is organizational only, doesn't appear in URLs
- **Maintainable**: Future changes to robots metadata happen in one place

**Shared Layout:** `app/(protected)/layout.tsx`
```typescript
export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    noarchive: true,
    nosnippet: true,
  },
};

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
```

**How metadata inheritance works:**
- Layout defines `robots` directives (noindex)
- Individual pages can still define `title` and `description`
- Child `robots` metadata would override parent (but we don't define it in pages)
- Result: All protected pages inherit noindex automatically

**Robots directives:**
- `index: false` - Don't index this page
- `follow: false` - Don't follow links on this page
- `noarchive: true` - Don't show cached version
- `nosnippet: true` - Don't show snippet in search results

---

### 4. Custom 404 Page

**File:** `app/not-found.tsx` (updated)

**Features:**
- Clean, branded 404 design with IBD styling
- Animated entrance with framer-motion
- Clear error messaging
- CTA buttons:
  - Primary: "Go Home" → `/`
  - Secondary: "Browse Products" → `/products`
- Help link to contact/about page
- Proper SEO metadata with `noindex`

**Metadata:**
```typescript
export const metadata: Metadata = {
  title: '404 - Page Not Found',
  description: 'The page you are looking for does not exist.',
  robots: {
    index: false,
    follow: true,  // Still follow links (help, home, products)
  },
};
```

---

## Technical Details

### URL Normalization Flow

1. **Request arrives** → Middleware intercepts
2. **Check category param** → If mixed-case, create lowercase URL and 301 redirect
3. **Check trailing slash** → If present (except root), remove and 301 redirect
4. **Add security headers** → Set on all responses
5. **Continue** → Pass to Next.js router

### SEO Best Practices Applied

1. **301 Redirects:** Permanent redirects pass ~90-99% of link equity to target URL
2. **Canonical URLs:** Single source of truth for each page prevents duplicate content
3. **Noindex + Robots.txt:** Double protection for private pages
4. **Custom 404s:** Better UX and explicit noindex for broken links
5. **Security Headers:** Defense-in-depth approach to XSS/clickjacking

### Next.js Metadata API

- Used layout-level metadata for route groups (cart, checkout, auth pages)
- Ensures metadata applies to all pages in that section
- Prevents duplication in page components
- Follows Next.js 15+ best practices

---

## Expected Results

### Immediate Impact (1-2 weeks)
- Canonical mismatch errors resolved (8 pages)
- URL normalization eliminates duplicate content signals
- Protected pages explicitly marked noindex

### Medium Term (2-4 weeks)
- Google re-crawls normalized URLs
- "Discovered - not indexed" issues resolve as duplicate signals clear
- 404 pages properly handled with custom page

### Long Term (1-3 months)
- Improved crawl budget efficiency
- Better URL consolidation in search results
- Reduced indexing errors in Search Console
- Cleaner site architecture for future SEO growth

---

## Monitoring & Validation

### Google Search Console
1. **Coverage Report:** Monitor "Excluded" section for reduction in canonical/redirect errors
2. **URL Inspection:** Verify normalized URLs show correct canonical tags
3. **Index Coverage:** Track indexed vs. excluded page counts
4. **Core Web Vitals:** Ensure middleware doesn't impact performance

### Testing
1. **Manual URL tests:**
   - `/products?category=Notebooks` → should 301 to `/products?category=notebooks`
   - `/products/` → should 301 to `/products`
   - `/cart`, `/checkout`, `/login` → should have noindex in HTML

2. **Sitemap validation:**
   - `curl https://iqbalbookdepot.com/sitemap.xml`
   - Verify all category URLs are lowercase

3. **Robots.txt check:**
   - `curl https://iqbalbookdepot.com/robots.txt`
   - Confirm disallow rules intact

4. **404 page:**
   - Visit non-existent URL
   - Verify custom 404 renders with proper metadata

---

## Files Modified

### Core Changes
- `app/sitemap.ts` - Normalize category URLs to lowercase
- `middleware.ts` (new) - URL normalization and security headers
- `app/not-found.tsx` - Custom 404 page
- `app/checkout/page.tsx` - Moved metadata to layout

### Route Group Structure (New)
- `app/(protected)/layout.tsx` (new) - Shared noindex metadata for all protected pages
- `app/(protected)/cart/` - Moved from `app/cart/`
- `app/(protected)/checkout/` - Moved from `app/checkout/`
- `app/(protected)/login/` - Moved from `app/login/`
- `app/(protected)/register/` - Moved from `app/register/`
- `app/(protected)/user/` - Moved from `app/user/`
- `app/(protected)/forgot-password/` - Moved from `app/forgot-password/`
- `app/(protected)/reset-password/` - Moved from `app/reset-password/`
- `app/(protected)/verify-email/` - Moved from `app/verify-email/`

**Note:** Route groups use parentheses `(protected)` to indicate organizational folders that don't affect URLs. All pages remain accessible at their original paths (`/cart`, `/checkout`, etc.).

---

## Compliance & Standards

- ✅ Next.js 15+ App Router conventions
- ✅ Google SEO best practices (canonicals, redirects, noindex)
- ✅ WCAG 2.1 AA compliance (custom 404 page)
- ✅ Security headers (OWASP recommendations)
- ✅ Performance (middleware edge execution)

---

## Dependencies

**Runtime:**
- Next.js 15+
- framer-motion (404 page animations)

**No new packages added** - uses built-in Next.js middleware and metadata APIs.

---

## Notes

1. **Middleware execution:** Runs on Edge Runtime for low latency
2. **Matcher pattern:** Carefully excludes static assets to avoid unnecessary processing
3. **Backward compatibility:** 301 redirects ensure old URLs continue to work
4. **Robots.txt intact:** Kept existing disallow rules + added sitemap reference

---

## References

- [Next.js Middleware Docs](https://nextjs.org/docs/app/building-your-application/routing/middleware)
- [Next.js Metadata API](https://nextjs.org/docs/app/building-your-application/optimizing/metadata)
- [Google Search Central - Canonicalization](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)
- [Google Search Central - Noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing)
- [OWASP Secure Headers](https://owasp.org/www-project-secure-headers/)

---

**Implementation completed:** 2026-08-31  
**Next steps:** Monitor Search Console for 2-4 weeks, create test cases document
