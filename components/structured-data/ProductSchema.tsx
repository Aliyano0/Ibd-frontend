import type { Product, ShippingMethod } from "@/types/api";
import { getStandardDelivery } from "@/lib/shipping";

interface ProductSchemaProps {
  product: Product;
  /** Active shipping methods; without them the markup says nothing about delivery. */
  shippingMethods?: ShippingMethod[] | null;
}

/**
 * Google reads this as a claim about the offer, so every value must match what a shopper is really charged.
 * Delivery comes from the standard method in the database for a one-item order of this product; the admin can change
 * it at any time, so nothing about it is written into this file. There is no `priceValidUntil`: prices have no
 * scheduled end, and a date that passes can stop the listing from showing.
 */
function shippingDetails(price: number, methods: ShippingMethod[] | null | undefined) {
  const delivery = getStandardDelivery(price, methods);
  if (!delivery) return undefined;

  return {
    "@type": "OfferShippingDetails",
    shippingRate: {
      "@type": "MonetaryAmount",
      value: delivery.cost,
      currency: "PKR",
    },
    shippingDestination: {
      "@type": "DefinedRegion",
      addressCountry: "PK",
      addressRegion: "Sindh",
      addressLocality: "Karachi",
    },
    ...(delivery.days && {
      deliveryTime: {
        "@type": "ShippingDeliveryTime",
        // The storefront quotes order-to-door days, and Google adds handling to transit, so handling is 0
        // here to keep the total equal to what the site promises.
        handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 0, unitCode: "DAY" },
        transitTime: {
          "@type": "QuantitativeValue",
          minValue: delivery.days.min,
          maxValue: delivery.days.max,
          unitCode: "DAY",
        },
      },
    }),
  };
}

export default function ProductSchema({ product, shippingMethods }: ProductSchemaProps) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images?.map((img) => img.url) || [],
    sku: product.id,
    brand: {
      "@type": "Brand",
      name: "Iqbal Book Depot",
    },
    offers: {
      "@type": "Offer",
      url: `https://iqbalbookdepot.com/product/${product.slug}`,
      priceCurrency: "PKR",
      price: product.price,
      validFrom: product.updatedAt
        ? new Date(product.updatedAt).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0],
      availability: product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: "Iqbal Book Depot",
      },
      shippingDetails: shippingDetails(Number(product.price), shippingMethods),
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "PK",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 3,
        // returnMethod / returnFees omitted on purpose: the policy doesn't promise free or mail returns (Terms §7.6)
        url: "https://iqbalbookdepot.com/terms-and-conditions#returns",
      },
    },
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
