import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Review moderation | Iqbal Book Depot",
  robots: { index: false, follow: false },
};

export default function ReviewsAdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
