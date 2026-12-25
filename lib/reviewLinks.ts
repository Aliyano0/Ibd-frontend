import type { NewReviewLink, Review, ReviewLinkState, ReviewLinkStatus } from "@/types/api";

/** Wording for review links made by staff (spec 074), shared by the order panel and the Links tab. */

/** "24 January", in Pakistan whatever the browser's own zone. */
export const reviewLinkDate = (value: string): string =>
  new Date(value).toLocaleDateString("en-GB", {
    timeZone: "Asia/Karachi",
    day: "numeric",
    month: "long",
  });

/** What the customer gets; staff can change it in WhatsApp before sending. */
export const reviewLinkMessage = (
  link: Pick<NewReviewLink, "url" | "expiresAt" | "customerName">,
  about: "order" | "purchase",
): string =>
  [
    `Assalam o Alaikum${link.customerName ? ` ${link.customerName}` : ""}, thank you for shopping at Iqbal Book Depot. We would love to know what you think of your ${about}.`,
    `You can leave a review here: ${link.url}`,
    `The link works until ${reviewLinkDate(link.expiresAt)}.`,
  ].join("\n");

export const reviewedCount = (link: Pick<ReviewLinkStatus, "reviewed" | "total">): string =>
  `${link.reviewed} of ${link.total} reviewed`;

export const REVIEW_LINK_BADGE: Record<ReviewLinkState, { label: string; cls: string }> = {
  NONE: { label: "No link", cls: "bg-gray-100 text-gray-600" },
  EMAIL_WAITING: { label: "Email planned", cls: "bg-amber-50 text-amber-800" },
  ACTIVE: { label: "Works", cls: "bg-green-50 text-green-700" },
  DONE: { label: "All reviewed", cls: "bg-ibd-navy/10 text-ibd-navy" },
  EXPIRED: { label: "Expired", cls: "bg-gray-100 text-gray-600" },
  CANCELLED: { label: "Cancelled", cls: "bg-gray-100 text-gray-600" },
};

/** Where a review came from, for the admin who approves it. Nothing while the backend does not say. */
export const reviewSourceLabel = (
  review: Pick<Review, "source" | "linkCreatedBy">,
): string | null => {
  const by = review.linkCreatedBy ? ` made by ${review.linkCreatedBy}` : "";
  switch (review.source) {
    case "ORDER":
      return "From a delivered order";
    case "EMAIL_LINK":
      return "From the review email";
    case "STAFF_LINK":
      return `Order link${by}`;
    case "QUICK_LINK":
      return `Quick link${by}, no order`;
    default:
      return null;
  }
};
