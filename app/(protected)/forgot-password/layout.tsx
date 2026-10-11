import type { Metadata } from "next";

// The page itself is a client component and cannot export metadata, so its tab title lives here
// (spec 045 Phase 1). The site-wide template adds " | Iqbal Book Depot".
export const metadata: Metadata = {
  title: "Reset your password",
  description: "Request a link to reset your Iqbal Book Depot password.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
