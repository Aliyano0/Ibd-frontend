import type { Metadata } from "next";

// The page itself is a client component and cannot export metadata, so its tab title lives here
// (spec 045 Phase 1). The site-wide template adds " | Iqbal Book Depot".
export const metadata: Metadata = {
  title: "Create an account",
  description: "Create an Iqbal Book Depot account to track orders and save your addresses.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
