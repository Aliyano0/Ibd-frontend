# Post-Deployment SEO Checklist

Complete guide for actions to take after deploying iqbalbookdepot.com to production.

---

## 🚀 Day 1 - Immediate Actions

### 1. Google Search Console Setup (Critical)

**Priority:** ⭐⭐⭐ Must do first

1. Go to: https://search.google.com/search-console
2. Click **"Add Property"**
3. Enter: `https://iqbalbookdepot.com`
4. Choose **"HTML tag"** verification method
5. Copy the verification code (format: `google1234567890abcdef`)
6. Add to `app/layout.tsx`:

```typescript
export const metadata: Metadata = {
  // ... existing metadata
  verification: {
    google: 'your-verification-code-here',
  },
};
```

7. Deploy this change
8. Return to Search Console and click **"Verify"**

**Expected Result:** "Ownership verified" message

---

### 2. Submit Sitemap

**Priority:** ⭐⭐⭐ Required

1. In Google Search Console, go to **"Sitemaps"** (left sidebar)
2. Enter sitemap URL: `sitemap.xml`
3. Click **"Submit"**
4. Wait 24-48 hours for initial indexing

**Monitor:** Check back after 24 hours to see indexing status

---

### 3. Test SEO Implementation

**Priority:** ⭐⭐ Validation

#### Rich Results Test
Visit: https://search.google.com/test/rich-results

Test these URLs:
- [ X ] `https://iqbalbookdepot.com` → Should detect Organization + WebSite schemas
- [ X ] `https://iqbalbookdepot.com/about` → Should detect LocalBusiness schema
- [ X ] Any product page → Should detect Product schema

**Expected:** "Page is eligible for rich results"

#### Mobile-Friendly Test
Visit: https://search.google.com/test/mobile-friendly

- [ ] Test homepage
- [ ] Test products page
- [ ] Test product detail page

**Expected:** "Page is mobile-friendly"

#### Open Graph Preview
Share any page URL and verify the preview image shows:
- [ ] Twitter/X
- [ ] Facebook
- [ ] LinkedIn
- [ ] WhatsApp

**Expected:** Image shows "Trusted Since 1975 • 51 Years of Quality" badge

---

### 4. PageSpeed Insights

**Priority:** ⭐⭐ Performance validation

Visit: https://pagespeed.web.dev/

Test:
- [ X ] Homepage: `https://iqbalbookdepot.com`
- [ X ] Products page
- [ X ] Product detail page

**Targets:**
- Performance score: 90+ (mobile and desktop)
- LCP (Largest Contentful Paint): < 2.5s
- INP (Interaction to Next Paint): < 200ms
- CLS (Cumulative Layout Shift): < 0.1

**If scores are low:**
- Check image optimization
- Verify Next.js Image component is used
- Review JavaScript bundle size

---

## 📊 Week 1 - Monitoring

### 5. Check Indexing Status

**When:** Daily for first week

**Where:** Google Search Console → **"Pages"** (left sidebar)

**Monitor:**
- **Indexed pages:** Should increase daily
- **Why pages aren't indexed:** Check for errors
- **Discovered - currently not indexed:** Normal for new pages, should decrease over time

**Action if issues:**
- "Crawl anomaly" → Verify robots.txt isn't blocking pages
- "Server error (5xx)" → Check hosting/deployment
- "Redirect error" → Check for redirect loops

---

### 6. Bing Webmaster Tools (Optional but Recommended)

**Priority:** ⭐ Nice to have

1. Go to: https://www.bing.com/webmasters
2. Click **"Add a site"**
3. Enter: `https://iqbalbookdepot.com`
4. Choose **"Import from Google Search Console"** (saves time)
5. Submit sitemap: `sitemap.xml`

**Why:** 
- Bing powers DuckDuckGo and Yahoo search
- ~7% of Pakistan's search market
- Takes 5 minutes to set up

---

### 7. Verify Structured Data

**When:** After 3-5 days (Google needs time to process)

**Where:** Google Search Console → **"Enhancements"** (left sidebar)

**Check for:**
- [ ] **Products:** Should show product page count
- [ ] **Breadcrumbs:** Should show pages with breadcrumbs
- [ ] ~~Organization~~ (shows in search, not in enhancements)

**Action if "0 items detected":**
- Wait longer (can take up to 2 weeks)
- Re-test with Rich Results Test tool
- Check JSON-LD syntax in page source

---

## 📈 Month 1 - Performance Tracking

### 8. Monitor Search Performance

**When:** Weekly

**Where:** Google Search Console → **"Performance"** (left sidebar)

**Track these metrics:**

| Metric | What it means | Expected Month 1 |
|--------|---------------|------------------|
| **Impressions** | How often you appear in search | 100-500 |
| **Clicks** | How many people click | 10-50 |
| **Average Position** | Your ranking position | 5-20 for brand terms |
| **CTR** | Click-through rate | 5-10% |

**Top Queries to Monitor:**
- "Iqbal Book Depot" (should rank #1)
- "stationery Landhi 6"
- "notebooks Karachi"
- "office supplies Pakistan"

**If no impressions after 2 weeks:**
- Verify sitemap was submitted
- Check Coverage report for indexing issues
- Ensure robots.txt isn't blocking pages

---

### 9. Track Keyword Rankings

**Priority:** ⭐ Optional tracking

**Manual Method:**
1. Open incognito/private window
2. Google search: `"Iqbal Book Depot"`
3. Note your position

**Free Tools:**
- Google Search Console (free, most accurate)
- Rank Checker extensions (Chrome/Firefox)

**Target Keywords Month 1:**
- [x] "Iqbal Book Depot" → Should rank #1
- [X] "stationery Landhi" → Top 10
- [ ] "stationery shop Karachi" → Top 20

**Target Keywords Month 6:**
- [ ] "stationery Pakistan" → Top 10
- [ ] "notebooks Pakistan" → Top 10
- [ ] "office supplies Pakistan" → Top 10

---

### 10. Fix Any Issues

**When:** Weekly review

**Process:**
1. Open Google Search Console
2. Check **"Coverage"** report for errors
3. Check **"Mobile Usability"** for mobile issues
4. Check **"Core Web Vitals"** for performance issues

**Common Issues & Fixes:**

| Issue | Fix |
|-------|-----|
| Page not indexed | Request indexing via URL Inspection tool |
| Structured data error | Fix JSON-LD syntax, resubmit |
| Mobile usability issue | Test page, fix responsive design |
| Slow LCP | Optimize images, check hosting |
| High CLS | Add width/height to images |

---

## ✅ Quick Verification Checklist

After deploying, verify these URLs work correctly:

### Public Files
```bash
✅ https://iqbalbookdepot.com/sitemap.xml
   → Should show XML with all pages

✅ https://iqbalbookdepot.com/robots.txt
   → Should show crawl rules

✅ https://iqbalbookdepot.com/manifest.webmanifest
   → Should show JSON manifest

✅ https://iqbalbookdepot.com/icon-192.png
   → Should display 192x192 icon

✅ https://iqbalbookdepot.com/icon-512.png
   → Should display 512x512 icon

✅ https://iqbalbookdepot.com/apple-touch-icon.png
   → Should display 180x180 icon
```

### View Page Source
Right-click homepage → "View Page Source" → Verify:

```html
✅ <title>Iqbal Book Depot - Premium Stationery & Office Supplies in Pakistan</title>

✅ <meta name="description" content="...Trusted since 1975 with 51 years...">

✅ <script type="application/ld+json">
   {...Organization schema...}
   </script>

✅ <script type="application/ld+json">
   {...WebSite schema...}
   </script>

✅ <meta property="og:image" content="...opengraph-image.png">
```

---

## 📅 Timeline & Expectations

### Week 1-2: Initial Indexing
- ✅ Sitemap submitted
- ✅ Pages discovered by Google
- ✅ Rich snippets start appearing
- ⏳ Brand name searches start showing site

### Month 1: Brand Establishment
- ✅ "Iqbal Book Depot" ranks #1
- ✅ Product pages indexed
- ✅ 100-500 impressions/week
- ⏳ Local searches show site

### Month 2-3: Local Growth
- ✅ "stationery Landhi" Top 10
- ✅ "notebooks Karachi" Top 20
- ✅ 500-1000 impressions/week
- ⏳ Organic traffic growing

### Month 6+: Market Presence
- ✅ "stationery Pakistan" Top 10
- ✅ "office supplies Pakistan" Top 10
- ✅ 2000+ impressions/week
- ✅ Consistent organic traffic

**Reality Check:**
- SEO takes time (3-6 months for competitive keywords)
- Your 51-year brand story is a strong advantage
- Local keywords will rank faster than national ones
- Consistent content updates help rankings

---

## 🎯 Priority Actions Summary

### Must Do (Week 1)
1. ⭐⭐⭐ Google Search Console verification
2. ⭐⭐⭐ Submit sitemap
3. ⭐⭐ Test rich results
4. ⭐⭐ Run PageSpeed Insights

### Should Do (Week 2-4)
5. ⭐ Set up Bing Webmaster Tools
6. ⭐ Monitor indexing status
7. ⭐ Check search performance weekly

### Nice to Have (Ongoing)
8. Track keyword rankings manually
9. Set up Google Analytics (if not done)
10. Create Google Business Profile for local SEO

---

## 📞 Support Resources

### Official Documentation
- [Google Search Console Help](https://support.google.com/webmasters)
- [Google Search Central](https://developers.google.com/search)
- [Next.js SEO](https://nextjs.org/docs/app/building-your-application/optimizing/metadata)

### Testing Tools
- [Rich Results Test](https://search.google.com/test/rich-results)
- [Mobile-Friendly Test](https://search.google.com/test/mobile-friendly)
- [PageSpeed Insights](https://pagespeed.web.dev/)
- [OpenGraph Preview](https://www.opengraph.xyz/)

### Monitoring Tools
- [Google Search Console](https://search.google.com/search-console)
- [Bing Webmaster Tools](https://www.bing.com/webmasters)
- [Google Analytics](https://analytics.google.com/) (optional)

---

## 📝 Notes

- This checklist is specific to **iqbalbookdepot.com** deployment
- All SEO work completed on **2026-07-22**
- Implementation includes: metadata, structured data, sitemaps, robots.txt, PWA icons
- Brand story: 51-year-old shop (since 1975) in Landhi 6, Karachi
- Contact: info@iqbalbookdepot.com

**Document Version:** 1.0  
**Last Updated:** 2026-07-22  
**Status:** Ready for deployment
