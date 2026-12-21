import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import { LIST_REWRITES } from "./lib/listRewrites";
import { securityHeaderRules } from "./lib/securityHeaders";

const nextConfig: NextConfig = {
  // Spec 059: do not advertise the framework in an `X-Powered-By` header.
  poweredByHeader: false,
  // cacheComponents: true,
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85, 90],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
    // Audit F1 (spec 041 §7.1): an SVG can carry inline script, so routing untrusted
    // SVG through the image optimizer is a stored-XSS-class risk. That matters far
    // more now that a payment element is embedded on /checkout — an XSS foothold on
    // the payment page is exactly what an attacker wants.
    // Product/category imagery is Cloudinary-hosted raster; inline icon SVGs live in
    // JSX and public/ files are served directly, so neither path uses the optimizer.
    dangerouslyAllowSVG: false,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.figma.com",
        pathname: "/api/mcp/asset/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "plus.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "oro-store.com",
      },
      {
        protocol: "https",
        hostname: "ui-avatars.com",
      },
      {
        protocol: "https",
        hostname: "www.prisma.io",
      },
      {
        protocol: "https",
        hostname: "example.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  allowedDevOrigins: ["192.168.0.106"],

  async headers() {
    return securityHeaderRules();
  },

  async rewrites() {
    return {
      // Before the file system, so no page route can answer for it. Why it is not `app/sitemap.ts`: see the route.
      beforeFiles: [
        { source: "/sitemap.xml", destination: "/api/sitemap" },
        // Product lists, served from the cache (spec 072 §4.2)
        ...LIST_REWRITES,
      ],
      afterFiles: [],
      fallback: [],
    };
  },

  async redirects() {
    return [
      // Internal addresses of the product lists (`LIST_REWRITES`): nobody should land on one
      { source: "/lists/:path*", destination: "/products", permanent: false },
      // Product addresses that changed after Google had ranked them (spec 065 S6)
      ...[
        ["white-board-size-6by4", "whiteboard"],
        ["mouse-book", "mouse-rat-trap-book"],
        ["eco-laser-toner", "ecotone-laser-toner"],
        ["counter-tasbi", "tasbih-counter"],
        ["hot-glue-stick-60qty", "hot-glue-sticks-60qty"],
      ].map(([from, to]) => ({
        source: `/product/${from}`,
        destination: `/product/${to}`,
        permanent: true,
      })),
      // Staff order emails sent before 2026-12 point at a page that never existed (spec 059)
      {
        source: "/admin/orders/:orderId((?!new$)[^/]+)",
        destination: "/admin/orders?order=:orderId",
        permanent: false,
      },
      // Old HTML files from the legacy site, each to its nearest page today (spec 065 §4.6)
      {
        source: "/eduiqbal.html",
        destination: "/category/textbooks",
        permanent: true,
      },
      {
        source: "/englishislamicbooks.html",
        destination: "/product/oxford-salam-islamiyat",
        permanent: true,
      },
      {
        source: "/index.html",
        destination: "/",
        permanent: true, // 301 redirect
      },
      // Handle www subdomain - redirect to non-www
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.iqbalbookdepot.com",
          },
        ],
        destination: "https://iqbalbookdepot.com/:path*",
        permanent: true, // 301 redirect
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://www.npmjs.com/package/@sentry/webpack-plugin#options

  org: "iqbal-book-depot",

  project: "ibd-frontend",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  webpack: {
    // Enables automatic instrumentation of Vercel Cron Monitors. (Does not yet work with App Router route handlers.)
    // See the following for more information:
    // https://docs.sentry.io/product/crons/
    // https://vercel.com/docs/cron-jobs
    automaticVercelMonitors: true,

    // Tree-shaking options for reducing bundle size
    treeshake: {
      // Automatically tree-shake Sentry logger statements to reduce bundle size
      removeDebugLogging: true,
    },
  },
});
