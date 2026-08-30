# Test Cases: SEO Indexing Fixes (Spec 036)

**Spec ID:** 036  
**Date:** 2026-08-31  
**Feature:** SEO Indexing Issues Resolution  
**Test Environment:** Production & Staging  

---

## Test Suite Overview

This document provides comprehensive test cases for verifying the SEO indexing fixes implemented in spec 036. Tests cover URL normalization, canonical tags, noindex directives, 404 handling, and middleware functionality.

---

## 1. URL Normalization Tests

### TC-036-001: Category Parameter Case Normalization
**Priority:** Critical  
**Type:** Functional

**Preconditions:**
- Site is deployed and accessible
- Middleware is active

**Test Steps:**
1. Navigate to `/products?category=Notebooks` (uppercase N)
2. Observe browser URL bar after page load

**Expected Result:**
- Browser redirects to `/products?category=notebooks` (lowercase)
- HTTP status: 301 (Permanent Redirect)
- Page content displays correctly
- No JavaScript errors in console

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

### TC-036-002: Multiple Category Cases
**Priority:** High  
**Type:** Functional

**Test Data:**
- `/products?category=Art Supplies` → `/products?category=art supplies`
- `/products?category=PENS` → `/products?category=pens`
- `/products?category=School Supplies` → `/products?category=school supplies`

**Test Steps:**
1. For each test URL, navigate in browser
2. Check final URL in address bar
3. Verify 301 redirect in Network tab

**Expected Result:**
- All URLs redirect to lowercase versions
- Each redirect returns 301 status
- Content loads correctly after redirect

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

### TC-036-003: Trailing Slash Removal
**Priority:** High  
**Type:** Functional

**Test Data:**
- `/products/` → `/products`
- `/about/` → `/about`
- `/product/notebook-a4/` → `/product/notebook-a4`
- `/` → `/` (root unchanged)

**Test Steps:**
1. For each URL with trailing slash, navigate in browser
2. Check final URL
3. Verify redirect status in DevTools Network tab

**Expected Result:**
- All non-root URLs redirect to versions without trailing slash
- Root URL (`/`) remains unchanged
- All redirects return 301 status

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

### TC-036-004: Combined Normalization
**Priority:** High  
**Type:** Functional

**Test Steps:**
1. Navigate to `/products/?category=Notebooks` (trailing slash + uppercase)
2. Observe redirect behavior

**Expected Result:**
- URL normalizes to `/products?category=notebooks`
- May redirect once or twice (middleware handles both issues)
- Final URL is fully normalized
- HTTP 301 redirect(s)

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

## 2. Canonical URL Tests

### TC-036-005: Sitemap Category URLs
**Priority:** Critical  
**Type:** Functional

**Test Steps:**
1. Navigate to `https://iqbalbookdepot.com/sitemap.xml`
2. Search for category URLs (Ctrl+F "category=")
3. Examine case of all category parameter values

**Expected Result:**
- All category URLs use lowercase parameters
- Example: `<loc>https://iqbalbookdepot.com/products?category=notebooks</loc>`
- No mixed-case or uppercase category names

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

### TC-036-006: Page Canonical Tag Matches Sitemap
**Priority:** Critical  
**Type:** Functional

**Test Steps:**
1. Open sitemap.xml and note a category URL
2. Navigate to that exact URL
3. View page source (Ctrl+U)
4. Find canonical tag: `<link rel="canonical" href="..." />`
5. Compare canonical href with sitemap URL

**Expected Result:**
- Canonical href matches sitemap URL exactly
- Both use lowercase category parameters
- No protocol/domain mismatch

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

### TC-036-007: Product Page Canonicals
**Priority:** High  
**Type:** Functional

**Test Steps:**
1. Navigate to any product page (e.g., `/product/notebook-a4`)
2. View page source
3. Find canonical tag

**Expected Result:**
- Canonical tag present: `<link rel="canonical" href="https://iqbalbookdepot.com/product/notebook-a4" />`
- Uses absolute URL with correct domain
- No trailing slash

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

## 3. Noindex Meta Tag Tests

### TC-036-008: Cart Page Noindex
**Priority:** Critical  
**Type:** Functional

**Test Steps:**
1. Navigate to `/cart`
2. View page source (Ctrl+U or right-click → View Page Source)
3. Search for `<meta name="robots"`

**Expected Result:**
```html
<meta name="robots" content="noindex, nofollow, noarchive, nosnippet" />
```

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

### TC-036-009: All Protected Pages Noindex
**Priority:** Critical  
**Type:** Functional

**Test Data (all must have noindex):**
- `/cart` → `app/(protected)/cart/page.tsx`
- `/checkout` → `app/(protected)/checkout/page.tsx`
- `/login` → `app/(protected)/login/page.tsx`
- `/register` → `app/(protected)/register/page.tsx`
- `/user` → `app/(protected)/user/page.tsx`
- `/forgot-password` → `app/(protected)/forgot-password/page.tsx`
- `/reset-password` → `app/(protected)/reset-password/page.tsx`
- `/verify-email` → `app/(protected)/verify-email/page.tsx`

**Implementation Note:**
All pages inherit noindex from shared route group layout: `app/(protected)/layout.tsx`

**Test Steps:**
1. For each URL, navigate and view page source
2. Verify robots meta tag presence and content

**Expected Result:**
- All pages include: `<meta name="robots" content="noindex, nofollow, noarchive, nosnippet" />`
- Tag appears in `<head>` section
- Inherited from route group layout (single source of truth)

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

### TC-036-010: Public Pages Indexable
**Priority:** High  
**Type:** Functional

**Test Data (must NOT have noindex):**
- `/`
- `/products`
- `/about`
- `/terms-and-conditions`
- `/privacy-policy`
- Any product page

**Test Steps:**
1. For each URL, view page source
2. Check robots meta tag

**Expected Result:**
- Either no robots meta tag, OR
- `<meta name="robots" content="index, follow" />` (explicit index)
- Never contains "noindex"

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

## 4. Custom 404 Page Tests

### TC-036-011: 404 Page Rendering
**Priority:** High  
**Type:** Functional

**Test Steps:**
1. Navigate to non-existent URL: `/this-page-does-not-exist`
2. Observe page content

**Expected Result:**
- Custom 404 page renders (not default browser 404)
- Shows IBD branding and "404" text
- Displays "Page Not Found" heading
- Shows "Go Home" and "Browse Products" buttons
- Page is styled consistently with site design

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

### TC-036-012: 404 Page Metadata
**Priority:** Critical  
**Type:** Functional

**Test Steps:**
1. Navigate to `/non-existent-page`
2. View page source
3. Check `<title>` tag and robots meta tag

**Expected Result:**
- Title: `404 - Page Not Found`
- Robots meta: `<meta name="robots" content="noindex, follow" />`
- HTTP status: 404

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

### TC-036-013: 404 Page CTAs
**Priority:** Medium  
**Type:** Functional

**Test Steps:**
1. Navigate to non-existent URL
2. Click "Go Home" button
3. Navigate back to 404 page
4. Click "Browse Products" button

**Expected Result:**
- "Go Home" navigates to `/`
- "Browse Products" navigates to `/products`
- Both links work without errors
- Navigation is smooth

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

## 5. Middleware Tests

### TC-036-014: Middleware Excludes Static Assets
**Priority:** High  
**Type:** Performance

**Test Steps:**
1. Open DevTools Network tab
2. Navigate to homepage
3. Filter by images (.png, .jpg, .svg)
4. Check response headers for any image

**Expected Result:**
- Static assets load directly (no middleware processing)
- No redirect chains for images
- Fast load times for assets

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

### TC-036-015: Security Headers Present
**Priority:** High  
**Type:** Security

**Test Steps:**
1. Navigate to any page (e.g., `/`)
2. Open DevTools → Network tab
3. Click on the document request
4. Check Response Headers

**Expected Result:**
Headers present:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

### TC-036-016: Middleware Performance
**Priority:** Medium  
**Type:** Performance

**Test Steps:**
1. Use Chrome DevTools Lighthouse
2. Run performance audit on `/products`
3. Check TTFB (Time to First Byte)

**Expected Result:**
- TTFB < 600ms (on fast connection)
- Middleware adds minimal overhead (<50ms)
- No performance degradation vs. baseline

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

## 6. Robots.txt Tests

### TC-036-017: Robots.txt Accessibility
**Priority:** High  
**Type:** Functional

**Test Steps:**
1. Navigate to `https://iqbalbookdepot.com/robots.txt`
2. View content

**Expected Result:**
- File loads successfully (HTTP 200)
- Contains `Disallow: /api/`
- Contains `Disallow: /admin/`
- Contains `Disallow: /user`
- Contains `Disallow: /checkout`
- Contains `Disallow: /cart`
- Contains `Sitemap: https://iqbalbookdepot.com/sitemap.xml`
- Does NOT contain `Disallow: /_next/` (crawlers need these assets)

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

## 7. Integration Tests

### TC-036-018: Google Search Console URL Inspection
**Priority:** Critical  
**Type:** Integration

**Preconditions:**
- Access to Google Search Console
- Wait 1-2 days after deployment for Google to re-crawl

**Test Steps:**
1. Log into Google Search Console
2. Use URL Inspection tool
3. Test URL: `https://iqbalbookdepot.com/products?category=notebooks`
4. Click "Test Live URL"

**Expected Result:**
- URL is indexable (no errors)
- Canonical URL matches tested URL
- No duplicate content warnings
- "Indexing allowed" status

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

### TC-036-019: Google Search Console Coverage
**Priority:** Critical  
**Type:** Integration

**Preconditions:**
- Wait 2-4 weeks after deployment
- Access to Google Search Console

**Test Steps:**
1. Log into Google Search Console
2. Navigate to Coverage report
3. Check "Excluded" section for errors:
   - "Alternate page with proper canonical tag"
   - "Page with redirect"
   - "Discovered - currently not indexed"

**Expected Result:**
- Reduction in excluded pages (33 → fewer)
- Canonical errors eliminated
- Redirect errors eliminated

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

## 8. Cross-Browser Tests

### TC-036-020: URL Normalization in Multiple Browsers
**Priority:** Medium  
**Type:** Compatibility

**Test Browsers:**
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

**Test Steps:**
1. In each browser, navigate to `/products?category=Notebooks`
2. Verify 301 redirect to lowercase version

**Expected Result:**
- All browsers handle redirect correctly
- Final URL is normalized in all browsers
- No browser-specific issues

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

## 9. Mobile Tests

### TC-036-021: Mobile URL Normalization
**Priority:** High  
**Type:** Mobile

**Test Steps:**
1. Open site on mobile device (or Chrome DevTools mobile emulation)
2. Navigate to `/products?category=Art Supplies`
3. Check URL in address bar

**Expected Result:**
- Mobile redirects work identically to desktop
- URL normalizes to lowercase
- Page displays correctly on mobile

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

## 10. Regression Tests

### TC-036-022: Existing Functionality Unaffected
**Priority:** Critical  
**Type:** Regression

**Test Steps:**
1. Add product to cart
2. Proceed to checkout
3. Navigate product pages
4. Use search functionality
5. Filter products by category

**Expected Result:**
- All existing functionality works as before
- No broken features
- No new console errors
- Cart, checkout, navigation all functional

**Actual Result:** ___________  
**Status:** [ ] Pass [ ] Fail  
**Notes:** ___________

---

## Test Execution Summary

**Date Executed:** ___________  
**Executed By:** ___________  
**Environment:** [ ] Production [ ] Staging  

**Results:**
- Total Test Cases: 22
- Passed: _____ / 22
- Failed: _____ / 22
- Blocked: _____ / 22
- Not Executed: _____ / 22

**Critical Issues Found:** ___________

**Recommendations:** ___________

---

## Automated Testing Script

### Quick Validation Script (Bash)

```bash
#!/bin/bash
# Quick SEO fixes validation script

BASE_URL="https://iqbalbookdepot.com"

echo "=== SEO Fixes Validation ==="
echo ""

# Test 1: URL Normalization
echo "Test 1: URL Normalization"
RESPONSE=$(curl -I -s "${BASE_URL}/products?category=Notebooks" | grep -i "location:")
if [[ $RESPONSE == *"category=notebooks"* ]]; then
  echo "✓ Pass: Category normalized to lowercase"
else
  echo "✗ Fail: Category not normalized"
fi
echo ""

# Test 2: Trailing Slash
echo "Test 2: Trailing Slash Removal"
RESPONSE=$(curl -I -s "${BASE_URL}/products/" | grep -i "location:")
if [[ $RESPONSE == *"/products"* ]] && [[ $RESPONSE != *"/products/"* ]]; then
  echo "✓ Pass: Trailing slash removed"
else
  echo "✗ Fail: Trailing slash not removed"
fi
echo ""

# Test 3: Sitemap Accessibility
echo "Test 3: Sitemap Accessible"
STATUS=$(curl -o /dev/null -s -w "%{http_code}" "${BASE_URL}/sitemap.xml")
if [ "$STATUS" -eq 200 ]; then
  echo "✓ Pass: Sitemap returns 200"
else
  echo "✗ Fail: Sitemap status: $STATUS"
fi
echo ""

# Test 4: Robots.txt
echo "Test 4: Robots.txt Accessible"
STATUS=$(curl -o /dev/null -s -w "%{http_code}" "${BASE_URL}/robots.txt")
if [ "$STATUS" -eq 200 ]; then
  echo "✓ Pass: Robots.txt returns 200"
else
  echo "✗ Fail: Robots.txt status: $STATUS"
fi
echo ""

# Test 5: 404 Page
echo "Test 5: Custom 404 Page"
STATUS=$(curl -o /dev/null -s -w "%{http_code}" "${BASE_URL}/this-does-not-exist-12345")
if [ "$STATUS" -eq 404 ]; then
  echo "✓ Pass: 404 status returned"
else
  echo "✗ Fail: 404 status: $STATUS"
fi
echo ""

# Test 6: Security Headers
echo "Test 6: Security Headers Present"
HEADERS=$(curl -I -s "${BASE_URL}" | grep -i "x-content-type-options\|x-frame-options\|x-xss-protection")
if [ ! -z "$HEADERS" ]; then
  echo "✓ Pass: Security headers found"
  echo "$HEADERS"
else
  echo "✗ Fail: Security headers missing"
fi

echo ""
echo "=== Validation Complete ==="
```

**Usage:**
```bash
chmod +x seo-validation.sh
./seo-validation.sh
```

---

## Notes

- Tests should be executed after each deployment
- Critical tests (TC-036-001, 005, 008, 018, 019) must pass before marking as complete
- Google Search Console tests require 1-4 weeks for full validation
- Re-run tests after any middleware or metadata changes

---

**Document Version:** 1.0  
**Last Updated:** 2026-08-31  
**Related Spec:** 036-seo-indexing-fixes.md
