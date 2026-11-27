import type { Metadata } from "next";
import { categoryPath } from "@/lib/collections";
import { productDescriptionOpening, productTitleName } from "@/lib/brands";
import { notFound } from "next/navigation";
import { getProductBySlug, getProducts } from "@/app/actions/products";
import { getShippingMethods } from "@/app/actions/shippingMethods";
import { getProductVariants } from "@/app/actions/variants";
import { getVariantImages, type VariantImage } from "@/app/actions/variant-images";
import { getFreeDeliveryThreshold } from "@/lib/shipping";
import ProductDetailClient from "./ProductDetailClient";
import ProductSchema from "@/components/structured-data/ProductSchema";
import BreadcrumbSchema from "@/components/structured-data/BreadcrumbSchema";
import type { ApiResponse, Product } from "@/types/api";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

// Spec 047 — each product page is rendered on its first visit and then served from Vercel's cache
// for up to a day, with no function call and no backend request. Every write that changes a product
// (admin edits, image uploads, orders moving stock) clears the `catalog` tag, which refreshes the page
// on its next visit, so the day is only a safety net.
export const revalidate = 86400;

/** No pages at build time: each one is built on its first visit, then cached (ISR). */
export async function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ slug: string }>;
}

/**
 * Not-found only when the backend says so. A timeout or a 5xx must throw instead: a cached 404 would
 * hide a real product for a day, while a thrown error keeps serving the last good page.
 */
const PERMANENT_ERRORS = new Set(["NOT_FOUND", "VALIDATION_ERROR"]);

function productOrThrow(response: ApiResponse<Product>): Product {
  if (response.success && response.data) return response.data;
  if (PERMANENT_ERRORS.has(response.error?.code ?? "")) notFound();
  throw new Error(`Product could not be loaded (${response.error?.code ?? "unknown error"})`);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  try {
    const response = await getProductBySlug(slug);
    if (!response.success || !response.data) {
      return { title: "Product Not Found — IBD" };
    }

    const product = response.data;
    const price = product.price;
    const category = product.categories?.[0]?.category.name || "Stationery";
    // Spec 049 §7: the brand is named once, and only where the product's own text does not already name it
    const titleName = productTitleName(product.name, product.brand);
    const opening = productDescriptionOpening(product.description.slice(0, 155), product.brand);

    return {
      title: `${titleName} — Buy Online at Best Price`,
      description: `${opening}. ${product.inStock ? "In stock" : "Out of stock"} • PKR ${price} • Delivery across Karachi, nationwide coming soon • ${category}`,
      keywords: [
        product.name,
        ...(product.brand ? [product.brand.name] : []),
        category,
        `${product.name} Pakistan`,
        `buy ${product.name}`,
        `${category} Pakistan`,
        "Iqbal Book Depot",
        "stationery Pakistan",
      ],
      openGraph: {
        title: `${titleName} — Iqbal Book Depot`,
        description: product.description,
        images: product.images?.[0]?.url
          ? [
              {
                url: product.images[0].url,
                width: 800,
                height: 600,
                alt: product.name,
              },
            ]
          : [],
        type: "website",
        url: `https://iqbalbookdepot.com/product/${product.slug}`,
      },
      twitter: {
        card: "summary_large_image",
        title: titleName,
        description: product.description,
        images: product.images?.[0]?.url ? [product.images[0].url] : [],
      },
      alternates: {
        canonical: `/product/${product.slug}`,
      },
    };
  } catch (error) {
    return { title: "Product Not Found — IBD" };
  }
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;

  const product = productOrThrow(await getProductBySlug(slug));

  // Related products, the free-delivery amount and the variants, fetched together. Variants used to
  // be fetched by the browser after load, which cost one more function call per product view.
  const [relatedResponse, shipping, variantsResponse] = await Promise.all([
    getProducts({
      categoryId:
        product.categories && product.categories.length > 0
          ? product.categories[0].category.id
          : undefined,
      limit: 5,
    }),
    getShippingMethods(),
    getProductVariants(product.id),
  ]);
  // `undefined` (not `[]`) when the request failed, so the page falls back to loading them itself.
  const initialVariants = variantsResponse.success
    ? (variantsResponse.data?.variants ?? [])
    : undefined;

  // Photos of the variants that have any (spec 047 Phase 10), loaded with the page and cached with it.
  // Variants whose `imageCount` is 0 are skipped, so most products make no extra request at all.
  const withPhotos = (initialVariants ?? []).filter((v) => (v.imageCount ?? 0) > 0);
  const photoResponses = await Promise.all(withPhotos.map((v) => getVariantImages(v.id)));
  const initialVariantImages: Record<string, VariantImage[]> = {};
  withPhotos.forEach((v, i) => {
    const res = photoResponses[i];
    if (res?.success && res.data) initialVariantImages[v.id] = res.data;
  });
  const freeDeliveryThreshold = getFreeDeliveryThreshold(
    shipping.success ? shipping.data?.shippingMethods : null,
  );

  const related =
    relatedResponse.success && relatedResponse.data
      ? relatedResponse.data.products.filter((p) => p.id !== product.id).slice(0, 4)
      : [];

  // Build breadcrumbs
  const categoryName = product.categories?.[0]?.category.name || "Products";
  const breadcrumbs = [
    { name: "Home", url: "https://iqbalbookdepot.com" },
    { name: "Products", url: "https://iqbalbookdepot.com/products" },
    { name: categoryName, url: `https://iqbalbookdepot.com${categoryPath(categoryName)}` },
    { name: product.name, url: `https://iqbalbookdepot.com/product/${product.slug}` },
  ];

  return (
    <>
      <ProductSchema
        product={product}
        shippingMethods={shipping.success ? shipping.data?.shippingMethods : null}
      />
      <BreadcrumbSchema items={breadcrumbs} />
      <ProductDetailClient
        product={product}
        related={related}
        freeDeliveryThreshold={freeDeliveryThreshold}
        initialVariants={initialVariants}
        initialVariantImages={initialVariantImages}
      />
    </>
  );
}
