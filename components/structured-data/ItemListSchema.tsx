import { SITE_URL } from "@/lib/campaigns";
import { jsonLd } from "@/lib/seo";
import type { Product } from "@/types/api";

/** The products a list page shows, in order (spec 065 §4.1) */
export default function ItemListSchema({ products }: { products: Product[] }) {
  if (!products.length) return null;
  const schema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${SITE_URL}/product/${product.slug}`,
      name: product.name,
    })),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />;
}
