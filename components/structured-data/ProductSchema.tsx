import type { Product } from "@/types/api";

interface ProductSchemaProps {
  product: Product;
}

export default function ProductSchema({ product }: ProductSchemaProps) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": product.name,
    "description": product.description,
    "image": product.images?.map(img => img.url) || [],
    "sku": product.id,
    "brand": {
      "@type": "Brand",
      "name": "Iqbal Book Depot"
    },
    "offers": {
      "@type": "Offer",
      "url": `https://iqbalbookdepot.com/product/${product.slug}`,
      "priceCurrency": "PKR",
      "price": product.price,
      "priceValidUntil": "2026-12-31",
      "availability": product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      "itemCondition": "https://schema.org/NewCondition",
      "seller": {
        "@type": "Organization",
        "name": "Iqbal Book Depot"
      }
    },
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": "4.9",
      "reviewCount": "12000",
      "bestRating": "5",
      "worstRating": "1"
    }
  };

  // Add category if available
  if (product.categories && product.categories.length > 0) {
    (schema as any).category = product.categories[0].category.name;
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
