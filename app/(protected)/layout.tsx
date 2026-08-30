import type { Metadata } from 'next';

/**
 * Shared layout for all protected/authentication pages.
 *
 * Route group: (protected)
 * This folder name won't appear in URLs - it's purely organizational.
 *
 * All pages in this group are blocked from search engines via:
 * - robots.txt disallow rules
 * - noindex meta tags (belt-and-suspenders approach)
 *
 * Individual pages can still define their own title and description
 * without overriding the robots directives (as long as they don't
 * explicitly set robots in their metadata).
 */
export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    noarchive: true,
    nosnippet: true,
  },
};

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
