import { BUSINESS_ID, STORE } from "@/lib/business";

export default function OrganizationSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": BUSINESS_ID,
    name: "Iqbal Book Depot",
    alternateName: "IBD",
    url: "https://iqbalbookdepot.com",
    logo: "https://iqbalbookdepot.com/icon-512.png",
    description:
      "Trusted stationery and office supplies shop serving Pakistan since 1975. Over 51 years of quality notebooks, pens, art supplies, and school essentials. Now offering online shopping with delivery all over Pakistan.",
    address: { "@type": "PostalAddress", ...STORE.postalAddress },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+92-333-2359864",
      contactType: "customer service",
      email: "info@iqbalbookdepot.com",
      availableLanguage: ["English", "Urdu"],
    },
    founder: {
      "@type": "Person",
      name: "Iqbal",
    },
    foundingDate: "1975",
    slogan: "51 years of trust and quality",
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
