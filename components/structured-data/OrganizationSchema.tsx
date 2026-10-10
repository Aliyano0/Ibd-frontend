export default function OrganizationSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Iqbal Book Depot",
    "alternateName": "IBD",
    "url": "https://iqbalbookdepot.com",
    "logo": "https://iqbalbookdepot.com/icon-512.png",
    "description": "Trusted stationery and office supplies shop serving Pakistan since 1975. Over 51 years of quality notebooks, pens, art supplies, and school essentials. Now offering online shopping with delivery across Karachi and nationwide delivery coming soon.",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "QTR 43/1 4/D Landhi 6",
      "addressLocality": "Karachi",
      "addressRegion": "Sindh",
      "postalCode": "75160",
      "addressCountry": "PK"
    },
    "contactPoint": {
      "@type": "ContactPoint",
      "telephone": "+92-333-2359864",
      "contactType": "customer service",
      "email": "info@iqbalbookdepot.com",
      "availableLanguage": ["English", "Urdu"]
    },
    "founder": {
      "@type": "Person",
      "name": "Iqbal"
    },
    "foundingDate": "1975",
    "slogan": "51 years of trust and quality"
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
