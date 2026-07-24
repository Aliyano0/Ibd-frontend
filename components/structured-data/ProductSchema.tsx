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
        "merchantReturnDays": 5,
        "returnMethod": "https://schema.org/ReturnByMail",
        "returnFees": "https://schema.org/FreeReturn",
        "returnPolicySeasonalOverride": {
          "@type": "MerchantReturnPolicySeasonalOverride",
          "name": "Damaged Product Returns",
          "description": "Returns accepted within 5 days for products damaged during shipping"
        },
        "url": "https://iqbalbookdepot.com/terms-and-conditions#returns"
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
