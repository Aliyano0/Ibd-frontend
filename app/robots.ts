import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = "https://iqbalbookdepot.com";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/admin/",
          "/user",
          "/checkout",
          "/cart",
          "/login",
          "/register",
          "/verify-email",
          "/forgot-password",
          "/reset-password",
          "/cdn-cgi/",
          "/review/",
          // /_next/ removed - crawlers need these assets to render JavaScript-based pages
        ],
      },
      // Allow AI search bots for citation and search (but block training)
      {
        userAgent: ["OAI-SearchBot", "PerplexityBot", "YouBot"],
        allow: "/",
        disallow: ["/api/", "/admin/", "/user", "/checkout", "/cart"],
      },
      // Block AI training bots
      {
        userAgent: ["GPTBot", "CCBot", "anthropic-ai", "Claude-Web"],
        disallow: ["/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
