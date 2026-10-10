export default function WebSiteSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Iqbal Book Depot",
    "url": "https://iqbalbookdepot.com",
    "description": "Shop premium stationery, office supplies, notebooks, pens, art supplies, and school essentials in Pakistan. Quality products delivered across Karachi, with nationwide delivery coming soon.",
    "potentialAction": {
      "@type": "SearchAction",
      "target": {
        "@type": "EntryPoint",
        "urlTemplate": "https://iqbalbookdepot.com/products?search={search_term_string}"
      },
      "query-input": "required name=search_term_string"
    },
    "inLanguage": "en-PK"
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
