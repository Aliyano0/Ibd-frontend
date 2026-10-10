export default function LocalBusinessSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": "https://iqbalbookdepot.com/#business",
    "name": "Iqbal Book Depot",
    "alternateName": "IBD",
    "image": "https://iqbalbookdepot.com/opengraph-image.png",
    "url": "https://iqbalbookdepot.com",
    "priceRange": "$$",
    "telephone": "+92-333-2359864",
    "email": "info@iqbalbookdepot.com",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "QTR 43/1 4/D Landhi 6",
      "addressLocality": "Karachi",
      "addressRegion": "Sindh",
      "postalCode": "75160",
      "addressCountry": "PK"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": "24.8514",
      "longitude": "67.2168"
    },
    "openingHoursSpecification": [
      {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Saturday", "Sunday"],
        "opens": "10:00",
        "closes": "22:00"
      },
      {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": "Friday",
        "opens": "12:00",
        "closes": "18:00"
      }
    ],
    // No aggregateRating: the owner's own site can't self-serve a LocalBusiness rating (spec 043 H-17).
    // The real Google rating is shown as visible copy only — see lib/googleReviews.ts.
    "paymentAccepted": "Cash, Credit Card, Debit Card, Bank Transfer",
    "currenciesAccepted": "PKR"
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
