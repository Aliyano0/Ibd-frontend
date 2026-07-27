# 018 - Cloudflare DNS & WAF Setup (Frontend)

## Overview
This document outlines the setup of Cloudflare DNS, CDN, and Web Application Firewall (WAF) for the IBD frontend application. Cloudflare will provide DDoS protection, global CDN, automatic HTTPS, image optimization, and security features.

## Architecture

```
User → Cloudflare DNS/CDN/WAF → Frontend (Static Assets) → Backend API (via Cloudflare)
                ↓
        - DDoS Protection
        - Global CDN
        - WAF Rules
        - Image Optimization
        - Auto Minification
        - SSL/TLS
```

## Prerequisites

1. Domain name for frontend (e.g., `yourdomain.com` or `www.yourdomain.com`)
2. Cloudflare account (Free or paid tier)
3. Frontend deployed and accessible (Vercel, Netlify, or custom hosting)
4. Backend already configured with Cloudflare (see `009-cloudflare-dns-waf-setup.md` in backend specs)

## Cloudflare Setup

### 1. Add Site to Cloudflare

If you haven't already added your domain while setting up the backend:

1. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Click "Add a Site"
3. Enter your root domain name (e.g., `yourdomain.com`)
4. Select a plan (Free tier works for MVP)
5. Cloudflare will scan existing DNS records

### 2. DNS Configuration

Create DNS records for your frontend:

**For root domain:**
```
Type: A (or CNAME if using Vercel/Netlify)
Name: @ (root)
Content: <your-hosting-provider-IP-or-CNAME>
Proxy status: Proxied (orange cloud) ✓
TTL: Auto
```

**For www subdomain:**
```
Type: CNAME
Name: www
Content: @ (or your hosting provider CNAME)
Proxy status: Proxied (orange cloud) ✓
TTL: Auto
```

**If using Vercel/Netlify:**
```
Type: CNAME
Name: @ or www
Content: cname.vercel-dns.com (or similar from your provider)
Proxy status: Proxied (orange cloud) ✓
TTL: Auto
```

**Important**: Keep "Proxied" status enabled for CDN and WAF benefits.

### 3. SSL/TLS Configuration

Navigate to **SSL/TLS** → **Overview**:

**Recommended Setting**: `Full (strict)`
- Works with Vercel, Netlify, and other modern hosting providers
- Ensures end-to-end encryption

#### SSL/TLS Settings:
- **Always Use HTTPS**: ON
- **Minimum TLS Version**: TLS 1.2
- **Opportunistic Encryption**: ON
- **TLS 1.3**: ON
- **Automatic HTTPS Rewrites**: ON
- **HTTP Strict Transport Security (HSTS)**: Enable with these settings:
  - Max Age: 6 months (15768000 seconds)
  - Include subdomains: ON
  - Preload: ON (optional, but recommended)

### 4. Speed Optimization

#### Auto Minify
Navigate to **Speed** → **Optimization**:

Enable:
- ✓ **JavaScript**
- ✓ **CSS**
- ✓ **HTML**

#### Brotli Compression
- **Brotli**: ON (better compression than gzip)

#### Rocket Loader (Optional)
- **Rocket Loader**: OFF (can cause issues with React/Next.js)
- Only enable if you've tested thoroughly

#### Early Hints
- **Early Hints**: ON (improves page load time)

#### Image Optimization (Pro Plan)
If on Pro plan or higher:
- **Polish**: Lossless
- **Mirage**: ON (lazy loading)
- **WebP**: ON

### 5. Caching Configuration

Navigate to **Caching** → **Configuration**:

**Caching Level**: Standard

**Browser Cache TTL**: 4 hours (for development), 1 day (for production)

**Always Online**: ON (serves stale content if origin is down)

### 6. Page Rules

Navigate to **Rules** → **Page Rules**:

**Rule 1: Cache Static Assets**
```
URL: yourdomain.com/*.{js,css,jpg,jpeg,png,gif,ico,svg,woff,woff2,ttf,eot}
Settings:
  - Cache Level: Cache Everything
  - Edge Cache TTL: 1 month
  - Browser Cache TTL: 1 week
```

**Rule 2: Don't Cache API Calls from Frontend**
```
URL: yourdomain.com/api/*
Settings:
  - Cache Level: Bypass
```

**Rule 3: Cache Next.js Static Assets**
```
URL: yourdomain.com/_next/static/*
Settings:
  - Cache Level: Cache Everything
  - Edge Cache TTL: 1 year
  - Browser Cache TTL: 1 year
```

**Rule 4: Don't Cache Next.js Data**
```
URL: yourdomain.com/_next/data/*
Settings:
  - Cache Level: Bypass
```

**Rule 5: Redirect www to non-www (or vice versa)**
```
URL: www.yourdomain.com/*
Settings:
  - Forwarding URL: 301 Permanent Redirect
  - Destination: https://yourdomain.com/$1
```

**Note**: Free plan allows 3 page rules. Prioritize based on your needs.

### 7. WAF Configuration

Navigate to **Security** → **WAF**:

#### Managed Rules
Enable these rulesets:
1. **Cloudflare Managed Ruleset** - Basic protection
2. **Cloudflare OWASP Core Ruleset** - OWASP Top 10 protection

#### Custom WAF Rules

**Rule 1: Block Bad Bots**
```
(cf.bot_management.score lt 30)
Action: Managed Challenge
```

**Rule 2: Rate Limit Login Page**
```
(http.request.uri.path eq "/login" and http.request.method eq "POST")
Action: Rate Limit (5 requests per minute)
```

**Rule 3: Challenge XSS Attempts**
```
(http.request.uri.query contains "<script" or http.request.uri.query contains "javascript:")
Action: Block
```

**Rule 4: Protect Admin Routes**
```
(http.request.uri.path contains "/admin" or http.request.uri.path contains "/dashboard")
Action: JS Challenge
```

**Rule 5: Block Countries (Optional)**
```
(ip.geoip.country in {"XX" "YY"})
Action: Block or Challenge
```
*Only if your business is region-specific*

### 8. Security Settings

Navigate to **Security** → **Settings**:

- **Security Level**: Medium (or High for production)
- **Challenge Passage**: 30 minutes
- **Browser Integrity Check**: ON
- **Privacy Pass Support**: ON
- **Hotlink Protection**: OFF (unless you want to prevent image hotlinking)

### 9. Scrape Shield

Navigate to **Scrape Shield**:

- **Email Address Obfuscation**: ON
- **Server-side Excludes**: ON
- **Hotlink Protection**: ON (if you want to prevent bandwidth theft)

### 10. Network Settings

Navigate to **Network**:

- **HTTP/2**: ON
- **HTTP/3 (with QUIC)**: ON
- **0-RTT Connection Resumption**: ON
- **IPv6 Compatibility**: ON
- **WebSockets**: ON (required for Next.js dev mode and real-time features)
- **Onion Routing**: ON (optional, for Tor users)
- **Pseudo IPv4**: Add header (compatibility for IPv6-only origins)

## Frontend Code Changes

### 1. Environment Variables

Update your `.env.local` or `.env.production`:

```env
# API Configuration
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
NEXT_PUBLIC_API_TIMEOUT=30000

# Cloudflare Settings
NEXT_PUBLIC_CLOUDFLARE_ENABLED=true
NEXT_PUBLIC_SITE_URL=https://yourdomain.com

# Turnstile (Cloudflare's CAPTCHA - if using)
NEXT_PUBLIC_TURNSTILE_SITE_KEY=your_turnstile_site_key
```

### 2. Update API Base URL

Ensure your API client uses the Cloudflare-proxied backend URL:

**File**: `ibd-frontend/src/lib/api.ts` (or wherever API client is configured)

```typescript
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.yourdomain.com';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to handle Cloudflare-specific scenarios
api.interceptors.request.use(
  (config) => {
    // Add cache-busting for specific endpoints if needed
    if (config.method === 'get' && config.url?.includes('/api/products')) {
      config.params = {
        ...config.params,
        _t: Date.now(), // Cache buster
      };
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add response interceptor to handle Cloudflare errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 403) {
      // Cloudflare WAF block
      console.error('Request blocked by Cloudflare WAF');
    } else if (error.response?.status === 429) {
      // Rate limit hit
      console.error('Rate limit exceeded');
    } else if (error.response?.status === 520) {
      // Cloudflare 520 error (origin returned invalid response)
      console.error('Origin server error');
    }
    return Promise.reject(error);
  }
);
```

### 3. Add Cloudflare Turnstile (Optional CAPTCHA Replacement)

If you want to replace reCAPTCHA with Cloudflare Turnstile:

```bash
npm install @marsidev/react-turnstile
```

**File**: `ibd-frontend/src/components/auth/TurnstileWidget.tsx`

```typescript
'use client';

import { Turnstile } from '@marsidev/react-turnstile';

interface TurnstileWidgetProps {
  onVerify: (token: string) => void;
  onError?: () => void;
}

export function TurnstileWidget({ onVerify, onError }: TurnstileWidgetProps) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  if (!siteKey) {
    console.error('Turnstile site key not configured');
    return null;
  }

  return (
    <Turnstile
      siteKey={siteKey}
      onSuccess={onVerify}
      onError={onError}
      options={{
        theme: 'light', // or 'dark', 'auto'
        size: 'normal', // or 'compact', 'invisible'
      }}
    />
  );
}
```

**Usage in login form:**

```typescript
import { TurnstileWidget } from '@/components/auth/TurnstileWidget';

export function LoginForm() {
  const [turnstileToken, setTurnstileToken] = useState('');

  const handleLogin = async () => {
    if (!turnstileToken) {
      toast.error('Please complete the verification');
      return;
    }

    // Send turnstileToken with login request
    const response = await api.post('/api/auth/login', {
      email,
      password,
      turnstileToken,
    });
  };

  return (
    <form>
      {/* email and password fields */}
      <TurnstileWidget onVerify={setTurnstileToken} />
      <button onClick={handleLogin}>Login</button>
    </form>
  );
}
```

### 4. Cache Control Headers

For Next.js App Router, set cache headers in your routes:

**File**: `ibd-frontend/src/app/api/*/route.ts`

```typescript
export async function GET(request: Request) {
  // ... your logic

  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=30',
      // s-maxage: Cloudflare edge cache duration
      // stale-while-revalidate: Serve stale content while revalidating
    },
  });
}
```

**For static pages** (e.g., product pages):

```typescript
// app/products/[id]/page.tsx
export const revalidate = 300; // Revalidate every 5 minutes

export async function generateStaticParams() {
  // ... fetch product IDs
}
```

### 5. Handle Cloudflare Errors

Create a custom error page for Cloudflare-specific errors:

**File**: `ibd-frontend/src/app/error.tsx`

```typescript
'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // Check if it's a Cloudflare error
  const isCloudflareError = error.message?.includes('Cloudflare') || 
                            error.message?.includes('520') ||
                            error.message?.includes('524');

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-4">
          {isCloudflareError ? 'Service Temporarily Unavailable' : 'Something went wrong!'}
        </h2>
        <p className="text-gray-600 mb-4">
          {isCloudflareError 
            ? 'Our servers are experiencing issues. Please try again in a moment.'
            : error.message || 'An unexpected error occurred.'}
        </p>
        <button
          onClick={reset}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
```

### 6. Service Worker for Offline Support (Optional)

With Cloudflare's "Always Online" feature, you can enhance it with a service worker:

**File**: `ibd-frontend/public/sw.js`

```javascript
const CACHE_NAME = 'ibd-v1';
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll([
        OFFLINE_URL,
        '/',
        '/manifest.json',
        // Add critical assets
      ]);
    })
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => {
        return caches.match(OFFLINE_URL);
      })
    );
  }
});
```

### 7. Analytics Integration

Track Cloudflare-specific data in your analytics:

**File**: `ibd-frontend/src/lib/analytics.ts`

```typescript
export function trackCloudflareMetrics() {
  // Cloudflare injects performance data
  const cfData = (window as any).__cfData;
  
  if (cfData) {
    // Send to your analytics service
    console.log('Cloudflare metrics:', {
      country: cfData.country,
      colo: cfData.colo, // Cloudflare data center
      ray: cfData.ray, // Cloudflare Ray ID for debugging
    });
  }
}
```

## Next.js Specific Configuration

### 1. next.config.js Updates

**File**: `ibd-frontend/next.config.js`

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Image optimization works well with Cloudflare
  images: {
    domains: [
      'yourdomain.com',
      'api.yourdomain.com',
      // Add any CDN domains
    ],
    formats: ['image/webp', 'image/avif'],
  },

  // Enable compression (Cloudflare will also compress)
  compress: true,

  // Headers for security and caching
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
      // Cache static assets aggressively
      {
        source: '/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },

  // Redirects (you can also do this in Cloudflare Page Rules)
  async redirects() {
    return [
      {
        source: '/old-path',
        destination: '/new-path',
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
```

### 2. Middleware for Cloudflare Headers

**File**: `ibd-frontend/src/middleware.ts`

```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const response = NextResponse.next();

  // Get Cloudflare headers
  const cfCountry = request.headers.get('cf-ipcountry');
  const cfConnectingIP = request.headers.get('cf-connecting-ip');
  const cfRay = request.headers.get('cf-ray');

  // Log for debugging (remove in production)
  console.log('Cloudflare data:', { cfCountry, cfConnectingIP, cfRay });

  // You can use this data for:
  // - Geo-targeting
  // - Personalization
  // - Security decisions

  // Example: Redirect based on country
  // if (cfCountry === 'PK' && !request.nextUrl.pathname.startsWith('/pk')) {
  //   return NextResponse.redirect(new URL('/pk', request.url));
  // }

  // Add custom headers to response
  response.headers.set('x-cloudflare-ray', cfRay || 'unknown');

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
```

## Testing

### 1. DNS Propagation Check

```bash
# Check if domain resolves to Cloudflare IPs
dig yourdomain.com

# Check CNAME records
dig www.yourdomain.com

# Should return Cloudflare IP ranges (104.x.x.x, 172.x.x.x, etc.)
```

### 2. SSL Certificate Verification

```bash
# Check SSL certificate
curl -vI https://yourdomain.com

# Should show Cloudflare certificate
# Look for: issuer: C=US; O=Cloudflare, Inc.
```

### 3. Cache Testing

```bash
# Check if static assets are cached
curl -I https://yourdomain.com/logo.png

# Look for headers:
# cf-cache-status: HIT (cached) or MISS (not cached yet)
# cf-ray: <ray-id>
```

### 4. Compression Testing

```bash
# Check if Brotli compression is working
curl -H "Accept-Encoding: br" -I https://yourdomain.com

# Look for: content-encoding: br
```

### 5. WAF Testing

Open browser console and try:
```javascript
// This should be blocked by WAF
fetch('https://yourdomain.com?test=<script>alert(1)</script>')
```

### 6. Performance Testing

Use these tools:
- [WebPageTest](https://www.webpagetest.org/) - Test from multiple locations
- [GTmetrix](https://gtmetrix.com/) - Performance analysis
- [Cloudflare's Observatory](https://observatory.cloudflare.com/) - Security scan

### 7. Mobile Testing

Test on real devices to ensure:
- Page loads quickly
- Images are optimized
- No CORS errors
- Offline mode works (if implemented)

## Monitoring

### 1. Cloudflare Analytics

Navigate to **Analytics & Logs**:
- **Traffic**: Monitor requests, bandwidth, cached requests
- **Performance**: View response times, cache hit ratio
- **Security**: Track threats blocked, challenges served
- **DNS**: Monitor DNS queries

### 2. Set Up Notifications

Navigate to **Notifications**:

Enable notifications for:
- **DOS Attack**: When under DDoS attack
- **SSL/TLS**: Certificate expiration warnings
- **Security Events**: WAF blocks or challenges
- **Origin Monitoring**: When origin goes down

### 3. Real User Monitoring (RUM)

If on Pro plan or higher:
- Enable **Web Analytics** (privacy-friendly, no cookies)
- Track Core Web Vitals
- Monitor real user performance

### 4. Log Shipping (Enterprise)

For enterprise needs:
- Ship logs to external SIEM
- Analyze traffic patterns
- Detect anomalies

## Rollback Plan

If issues occur after Cloudflare deployment:

### Quick Rollback (Temporary)
1. Go to Cloudflare DNS
2. Click on the problematic record
3. Change "Proxied" (orange cloud) to "DNS only" (grey cloud)
4. Wait 5-10 minutes for changes to propagate
5. This bypasses Cloudflare but keeps DNS

### Full Rollback (Permanent)
1. Log in to domain registrar
2. Change nameservers back to original provider
3. Wait 24-48 hours for full propagation
4. Delete site from Cloudflare

### Partial Rollback (Selective)
1. Keep Cloudflare for DNS and SSL
2. Disable specific features causing issues:
   - Turn off Auto Minify
   - Disable specific WAF rules
   - Change caching level to "No Query String"
   - Disable Rocket Loader

## Troubleshooting

### Issue: Infinite Redirect Loop
**Symptoms**: Browser shows "ERR_TOO_MANY_REDIRECTS"
**Solution**: 
- Check SSL/TLS mode (should be "Full" or "Full (strict)")
- Ensure origin server isn't redirecting HTTPS to HTTP
- Disable "Always Use HTTPS" temporarily to test

### Issue: Static Assets Not Loading
**Symptoms**: 404 errors for JS/CSS files
**Solution**:
- Check Page Rules aren't blocking assets
- Verify build output is deployed correctly
- Clear Cloudflare cache: **Caching** → **Purge Everything**

### Issue: CORS Errors
**Symptoms**: "blocked by CORS policy" in console
**Solution**:
- Ensure backend CORS allows your frontend domain
- Check if WAF is blocking OPTIONS requests
- Add CORS headers in Cloudflare Page Rules if needed

### Issue: Slow First Load
**Symptoms**: First visit is slow, subsequent loads are fast
**Solution**:
- Expected behavior (cache miss on first load)
- Enable "Early Hints" in Speed settings
- Use `<link rel="preconnect">` for API domain
- Implement service worker for offline caching

### Issue: 520 or 524 Errors
**Symptoms**: "Web server returned an unknown error" (520) or "Timeout" (524)
**Solution**:
- Check origin server is responding
- Increase timeout on origin
- Verify firewall allows Cloudflare IPs
- Check origin server logs

### Issue: Images Not Optimized
**Symptoms**: Large image file sizes
**Solution**:
- Use Next.js Image component with proper sizing
- Enable WebP/AVIF in next.config.js
- Upgrade to Pro plan for Polish (image optimization)
- Use `srcset` for responsive images

### Issue: Cache Not Working
**Symptoms**: cf-cache-status always shows MISS
**Solution**:
- Check Cache Level is not set to "Bypass"
- Verify no "Cache-Control: no-cache" headers from origin
- Add Page Rules to cache specific paths
- Check if query strings are preventing caching

## Performance Optimization Checklist

- [ ] DNS records use "Proxied" status (orange cloud)
- [ ] SSL/TLS set to "Full (strict)"
- [ ] Always Use HTTPS enabled
- [ ] HTTP/3 (QUIC) enabled
- [ ] Auto Minify enabled for JS, CSS, HTML
- [ ] Brotli compression enabled
- [ ] Early Hints enabled
- [ ] Page Rules configured for static assets
- [ ] Browser Cache TTL set appropriately
- [ ] WebSockets enabled (for Next.js)
- [ ] IPv6 enabled
- [ ] 0-RTT enabled

## Security Hardening Checklist

- [ ] WAF Managed Rulesets enabled
- [ ] Custom WAF rules configured
- [ ] Security Level set to Medium or High
- [ ] Rate limiting configured
- [ ] Bot Fight Mode enabled (if on Pro plan)
- [ ] HSTS enabled with long max-age
- [ ] Content Security Policy headers set
- [ ] Hotlink protection configured (if needed)
- [ ] Email obfuscation enabled
- [ ] Challenge passage set appropriately

## Cost Optimization

**Free Plan Features Used:**
- DNS management
- Global CDN
- Unlimited DDoS protection
- Shared SSL certificate
- 3 Page Rules
- Basic WAF rules

**When to Upgrade to Pro ($20/month):**
- Need more than 3 Page Rules
- Want image optimization (Polish)
- Need mobile optimization
- Want Web Analytics
- Need better WAF rules

**Business Plan Benefits ($200/month):**
- Custom SSL certificates
- 50 Page Rules
- Advanced DDoS protection
- Prioritized support
- Argo Smart Routing

**Recommendation**: Free plan is sufficient for MVP. Upgrade when:
- Traffic exceeds 10M requests/month
- Need advanced features
- Require priority support

## Related Specifications

- `009-cloudflare-dns-waf-setup.md` (backend) - Backend Cloudflare configuration
- `017-recaptcha-integration.md` - Can be replaced with Cloudflare Turnstile
- `001-nextauth-integration.md` - Authentication works with Cloudflare
- `008-error-handling-system.md` - Handle Cloudflare-specific errors

## References

- [Cloudflare Documentation](https://developers.cloudflare.com/)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [Cloudflare for SaaS](https://developers.cloudflare.com/cloudflare-for-platforms/)
- [Cloudflare Cache](https://developers.cloudflare.com/cache/)
- [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/)

## Status

- **Status**: Pending Implementation
- **Last Updated**: 2026-07-18
- **Dependencies**: Backend Cloudflare setup (spec 009)
- **Next Steps**: 
  1. Configure Cloudflare DNS for frontend domain
  2. Update environment variables
  3. Test all functionality behind Cloudflare
  4. Monitor performance and security events
