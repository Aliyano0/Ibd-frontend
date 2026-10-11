import type { Metadata } from "next";

// The page itself is a client component and cannot export metadata, so its tab title lives here
// (spec 045 Phase 1). The site-wide template adds " | Iqbal Book Depot".
export const metadata: Metadata = {
  title: "Track your order",
  description: "Enter your email and order number to see where your Iqbal Book Depot order is.",
  // Utility page: customers reach it from emails and the footer, it should not appear in search results.
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
