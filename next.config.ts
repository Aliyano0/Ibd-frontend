import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents: true,
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [75, 85, 90],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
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
  allowedDevOrigins: ['192.168.0.106'],

  async redirects() {
    return [
      // Old HTML files from legacy site - redirect to homepage
      {
        source: '/eduiqbal.html',
        destination: '/',
        permanent: true, // 301 redirect
      },
      {
        source: '/index.html',
        destination: '/',
        permanent: true, // 301 redirect
      },
      // Handle www subdomain - redirect to non-www
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'www.iqbalbookdepot.com',
          },
        ],
        destination: 'https://iqbalbookdepot.com/:path*',
        permanent: true, // 301 redirect
      },
    ];
  },
};

export default nextConfig;
