import { SITE_URL } from "@/lib/campaigns";
import { kitPath } from "@/lib/kitDisplay";
import type { PublicKit } from "@/types/kits";

/**
 * A kit is one product with one set price (frontend spec 054 FE 5b). The value must match what a shopper is
 * charged: the kit price, in stock only while the API says the kit is available. No `priceValidUntil` (same reason
 * as sale prices: an end date once stopped a listing from showing). The page's cache is cleared when the kit
 * changes, so the markup follows the price.
 */
export default function KitSchema({ kit }: { kit: PublicKit }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: kit.name,
    ...(kit.description ? { description: kit.description } : {}),
    ...(kit.images.length > 0 ? { image: kit.images } : {}),
    url: `${SITE_URL}${kitPath(kit.slug)}`,
    brand: { "@type": "Brand", name: "Iqbal Book Depot" },
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}${kitPath(kit.slug)}`,
      priceCurrency: "PKR",
      price: kit.price,
      itemCondition: "https://schema.org/NewCondition",
      availability:
        kit.available && kit.availableQuantity > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
    />
  );
}
