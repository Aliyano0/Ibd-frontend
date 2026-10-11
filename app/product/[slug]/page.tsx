import type { Metadata } from "next";
import { categoryPath } from "@/lib/collections";
import { notFound } from "next/navigation";
import { getProductBySlug, getProducts } from "@/app/actions/products";
import { getShippingMethods } from "@/app/actions/shippingMethods";
import { getFreeDeliveryThreshold } from "@/lib/shipping";
import ProductDetailClient from "./ProductDetailClient";
import ProductSchema from "@/components/structured-data/ProductSchema";
import BreadcrumbSchema from "@/components/structured-data/BreadcrumbSchema";
import type { Product } from "@/types/api";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

interface Props {
  params: Promise<{ slug: string }>;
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

    return {
      title: `${product.name} — Buy Online at Best Price`,
      description: `${product.description.slice(0, 155)}. ${product.inStock ? 'In stock' : 'Out of stock'} • PKR ${price} • Delivery across Karachi, nationwide coming soon • ${category}`,
      keywords: [
        product.name,
        category,
        `${product.name} Pakistan`,
        `buy ${product.name}`,
        `${category} Pakistan`,
        "Iqbal Book Depot",
        "stationery Pakistan"
      ],
      openGraph: {
        title: `${product.name} — Iqbal Book Depot`,
        description: product.description,
        images: product.images?.[0]?.url ? [{
          url: product.images[0].url,
          width: 800,
          height: 600,
          alt: product.name
        }] : [],
        type: "website",
        url: `https://iqbalbookdepot.com/product/${product.slug}`
      },
      twitter: {
        card: "summary_large_image",
        title: product.name,
        description: product.description,
        images: product.images?.[0]?.url ? [product.images[0].url] : []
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

  try {
    const response = await getProductBySlug(slug);
    if (!response.success || !response.data) {
      notFound();
    }

    const product = response.data;

    // Related products from the same category (first one if several) and the free-delivery amount, fetched together
    const [relatedResponse, shipping] = await Promise.all([
      getProducts({
        categoryId: product.categories && product.categories.length > 0
          ? product.categories[0].category.id
          : undefined,
        limit: 5,
      }),
      getShippingMethods(300),
    ]);
    const freeDeliveryThreshold = getFreeDeliveryThreshold(shipping.success ? shipping.data?.shippingMethods : null);

    const related = relatedResponse.success && relatedResponse.data
      ? relatedResponse.data.products
          .filter(p => p.id !== product.id)
          .slice(0, 4)
      : [];

    // Build breadcrumbs
    const categoryName = product.categories?.[0]?.category.name || "Products";
    const breadcrumbs = [
      { name: "Home", url: "https://iqbalbookdepot.com" },
      { name: "Products", url: "https://iqbalbookdepot.com/products" },
      { name: categoryName, url: `https://iqbalbookdepot.com${categoryPath(categoryName)}` },
      { name: product.name, url: `https://iqbalbookdepot.com/product/${product.slug}` }
    ];

    return (
      <>
        <ProductSchema product={product} />
        <BreadcrumbSchema items={breadcrumbs} />
        <ProductDetailClient product={product} related={related} freeDeliveryThreshold={freeDeliveryThreshold} />
      </>
    );
  } catch (error) {
    console.error('Failed to fetch product:', error);
    notFound();
  }
}