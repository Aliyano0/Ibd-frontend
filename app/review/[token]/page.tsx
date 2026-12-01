import type { Metadata } from "next";
import ReviewPageClient from "./ReviewPageClient";

// Spec 053 §3 — a review link is private; never cache or index it.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Write a review | Iqbal Book Depot",
  robots: { index: false, follow: false, noarchive: true, nosnippet: true },
  referrer: "no-referrer",
};

export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ReviewPageClient token={token} />;
}
