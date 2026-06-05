import type { NextConfig } from "next";
 
const nextConfig: NextConfig = {
  images: {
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
        hostname: "www.prisma.io",
      },
    ],
  },  
  allowedDevOrigins: ['192.168.0.106'],
};
 
export default nextConfig;
