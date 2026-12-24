import type { Product, ShippingMethod } from "@/types/api";
import { getStandardDelivery } from "@/lib/shipping";
import { saleHasEnded } from "@/lib/saleDisplay";
import { jsonLd } from "@/lib/seo";

interface ProductSchemaProps {
  product: Product;
  /** Active shipping methods; without them the markup says nothing about delivery. */
  shippingMethods?: ShippingMethod[] | null;
}

/**
 * Google reads this as a claim about the offer, so every value must match what a shopper is really charged.
 * Delivery comes from the standard method in the database for a one-item order of this product; the admin can change
 * it at any time, so nothing about it is written into this file. The price is the sale price while a timed sale is
 * live, else the normal price (spec 054 FE 2). There is no `priceValidUntil`, even for a sale with an end date
 * (an end date once stopped a listing from showing; add it only if the owner asks). When a sale starts or ends,
 * the API clears this page's cache, so the markup follows the price.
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

/**
 * Who made it, only when the shop knows (spec 049 §7). A publisher's product is a book: Google's merchant listing
 * guide says to give it both types, so it stays a product, and `publisher` belongs to the Book type.
 */
function maker(brand: Product["brand"]) {
  if (brand?.type === "PUBLISHER") {
    return {
      "@type": ["Product", "Book"],
      publisher: { "@type": "Organization", name: brand.name },
    };
  }
  return {
    "@type": "Product",
    ...(brand && { brand: { "@type": "Brand", name: brand.name } }),
  };
}

/** What a shopper is charged for the product itself right now. */
export function currentOfferPrice(product: Product, now: number = Date.now()): string | number {
  const sale = product.salePrice;
  if (
    sale != null &&
    Number(sale) < Number(product.price) &&
    !saleHasEnded(product.saleEndsAt, now)
  ) {
    return Number(sale);
  }
  return product.price; // as the API sent it, so the markup is unchanged while nothing is on sale
}

export default function ProductSchema({ product, shippingMethods }: ProductSchemaProps) {
  const price = currentOfferPrice(product);
  const schema = {
    "@context": "https://schema.org",
    ...maker(product.brand),
    name: product.name,
    ...(product.description ? { description: product.description } : {}),
    image: product.images?.map((img) => img.url) || [],
    sku: product.sku,
    offers: {
      "@type": "Offer",
      url: `https://iqbalbookdepot.com/product/${product.slug}`,
      priceCurrency: "PKR",
      price,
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
      shippingDetails: shippingDetails(Number(price), shippingMethods),
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "PK",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 3,
        // returnMethod / returnFees omitted on purpose: the policy doesn't promise free or mail returns (Terms §7.6)
        url: "https://iqbalbookdepot.com/terms-and-conditions#returns",
      },
    },
    // Spec 053 §2 — only real approved-review aggregates, never a hard-coded rating.
    ...(Number(product.totalReviews) > 0 && product.averageRating != null
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(product.averageRating),
            reviewCount: Number(product.totalReviews),
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  // Add category if available
  if (product.categories && product.categories.length > 0) {
    Object.assign(schema, { category: product.categories[0].category.name });
  }

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />;
}
