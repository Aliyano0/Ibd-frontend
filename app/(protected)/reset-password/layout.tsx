import type { Metadata } from "next";

// The page itself is a client component and cannot export metadata, so its tab title lives here
// (spec 045 Phase 1). The site-wide template adds " | Iqbal Book Depot".
export const metadata: Metadata = {
  title: "Choose a new password",
  description: "Choose a new password for your Iqbal Book Depot account.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
