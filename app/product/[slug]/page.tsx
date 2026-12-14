import type { Metadata } from "next";
import { categoryPath, mainCategoryChain } from "@/lib/collections";
import { relatedProducts } from "@/lib/relatedProducts";
import { productTitleName } from "@/lib/brands";
import { productSeoDescription, productSeoTitle } from "@/lib/seo";
import { notFound } from "next/navigation";
import { getCategoryTreeView, getProductBySlug, getProducts } from "@/app/actions/products";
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
    const category = product.categories?.[0]?.category.name || "Stationery";
    const description = productSeoDescription(product);

    return {
      // Complete as it is: the layout would add the shop's name to one that has no room for it
      title: { absolute: productSeoTitle(product) },
      description,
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
        title: `${productTitleName(product.name, product.brand)} — Iqbal Book Depot`,
        description,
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
        title: productTitleName(product.name, product.brand),
        description,
        images: product.images?.[0]?.url ? [product.images[0].url] : [],
      },
      alternates: {
        canonical: `/product/${product.slug}`,
      },
    };
  } catch {
    return { title: "Product Not Found — IBD" };
  }
}

/**
 * The products related ones are picked from: the category's, or its parent's when it has too few to fill the row. One
 * list serves every product of the category from the cache.
 */
async function relatedPool(chain: Array<{ id: string }>, product: Product): Promise<Product[]> {
  const ids = chain.length
    ? chain.map((entry) => entry.id).reverse()
    : [product.categories[0]?.category.id];
  let pool: Product[] = [];
  for (const categoryId of ids) {
    pool = (await getProducts({ categoryId, limit: 100 })).data?.products ?? pool;
    if (pool.length >= 5) break;
  }
  return pool;
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;

  const [answer, tree] = await Promise.all([getProductBySlug(slug), getCategoryTreeView()]);
  const loaded = productOrThrow(answer);
  // Its most exact category goes first: the breadcrumb, "View all" and the markup all use the first one (spec 065 §4.2)
  const chain = mainCategoryChain(
    (loaded.categories ?? []).map((entry) => entry.category.slug),
    tree.data?.categories ?? [],
  );
  const main = chain.at(-1);
  const product: Product = {
    ...loaded,
    categories: [...(loaded.categories ?? [])].sort(
      (a, b) => Number(b.category.slug === main?.slug) - Number(a.category.slug === main?.slug),
    ),
  };

  // Related products, the free-delivery amount and the variants, fetched together. Variants used to
  // be fetched by the browser after load, which cost one more function call per product view.
  const [pool, shipping, variantsResponse] = await Promise.all([
    relatedPool(chain, product),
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

  const related = relatedProducts(product, pool);

  // Build breadcrumbs
  const category = product.categories[0]?.category;
  const breadcrumbs = [
    { name: "Home", url: "https://iqbalbookdepot.com" },
    { name: "Products", url: "https://iqbalbookdepot.com/products" },
    ...(category
      ? [{ name: category.name, url: `https://iqbalbookdepot.com${categoryPath(category)}` }]
      : []),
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
        regionalDelivery={shipping.data?.regionalDelivery}
        initialVariants={initialVariants}
        initialVariantImages={initialVariantImages}
      />
    </>
  );
}
