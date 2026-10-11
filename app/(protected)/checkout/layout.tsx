import type { Metadata } from "next";

// Checkout is a client page, so its tab title lives here (spec 045 Phase 1).
export const metadata: Metadata = {
  title: "Checkout",
  description: "Enter your delivery details and choose how to pay.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
