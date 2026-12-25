import type { Metadata } from "next";
import ReviewPageClient from "./ReviewPageClient";

// Spec 053 §3 — a review link is private; never cache or index it.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Write a review", // the layout adds the shop's name
  robots: { index: false, follow: false, noarchive: true, nosnippet: true },
  referrer: "no-referrer",
  // What WhatsApp draws under the link (spec 074 §6): the shop only, never a name or product
  openGraph: {
    type: "website",
    siteName: "Iqbal Book Depot",
    title: "Write a review",
    description: "Tell us what you think of your purchase from Iqbal Book Depot.",
    images: [{ url: "/ibd-logo-main.png", width: 1415, height: 367, alt: "Iqbal Book Depot" }],
  },
};

export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ReviewPageClient token={token} />;
}
