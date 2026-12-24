import { BUSINESS_ID, SHOP_FRONT, STORE } from "@/lib/business";
import { GOOGLE_REVIEWS } from "@/lib/googleReviews";
import { OG_IMAGE_URL } from "@/lib/seo";

/** The physical shop, on the homepage, `/contact` and `/about` (spec 069 P2) */
export default function LocalBusinessSchema() {
  const schema = {
    "@context": "https://schema.org",
    // schema.org has no type for a stationery shop; these are its nearest kinds of LocalBusiness
    "@type": ["BookStore", "OfficeEquipmentStore"],
    "@id": BUSINESS_ID,
    name: "Iqbal Book Depot",
    alternateName: "IBD",
    image: [SHOP_FRONT.src, OG_IMAGE_URL],
    url: "https://iqbalbookdepot.com",
    priceRange: "$$",
    telephone: "+92-333-2359864",
    email: "info@iqbalbookdepot.com",
    address: { "@type": "PostalAddress", ...STORE.postalAddress },
    hasMap: GOOGLE_REVIEWS.url,
    geo: { "@type": "GeoCoordinates", ...STORE.geo },
    openingHoursSpecification: STORE.openingHours.map((entry) => ({
      "@type": "OpeningHoursSpecification",
      ...entry,
    })),
    // No aggregateRating: the owner's own site can't self-serve a LocalBusiness rating (spec 043 H-17).
    // The real Google rating is shown as visible copy only — see lib/googleReviews.ts.
    paymentAccepted: "Cash, Credit Card, Debit Card, Bank Transfer",
    currenciesAccepted: "PKR",
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
