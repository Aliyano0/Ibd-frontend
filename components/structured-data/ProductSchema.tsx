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
      "validFrom": product.updatedAt ? new Date(product.updatedAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      "priceValidUntil": "2026-12-31",
      "availability": product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      "itemCondition": "https://schema.org/NewCondition",
      "seller": {
        "@type": "Organization",
        "name": "Iqbal Book Depot"
      },
      "shippingDetails": {
        "@type": "OfferShippingDetails",
        "shippingRate": {
          "@type": "MonetaryAmount",
          "value": "0",
          "currency": "PKR"
        },
        "shippingDestination": {
          "@type": "DefinedRegion",
          "addressCountry": "PK",
          "addressRegion": "Sindh",
          "addressLocality": "Karachi"
        },
        "deliveryTime": {
          "@type": "ShippingDeliveryTime",
          "handlingTime": {
            "@type": "QuantitativeValue",
            "minValue": 0,
            "maxValue": 1,
            "unitCode": "DAY"
          },
          "transitTime": {
            "@type": "QuantitativeValue",
            "minValue": 2,
            "maxValue": 3,
            "unitCode": "DAY"
          }
        }
      },
      "hasMerchantReturnPolicy": {
        "@type": "MerchantReturnPolicy",
        "applicableCountry": "PK",
        "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
        "merchantReturnDays": 3,
        // returnMethod / returnFees omitted on purpose: the policy doesn't promise free or mail returns (Terms §7.6)
        "url": "https://iqbalbookdepot.com/terms-and-conditions#returns"
      }
    }
    // No aggregateRating: products have no verified reviews yet. Add it from real review data only
    // (spec 043 H-17) — never a hard-coded value.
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
