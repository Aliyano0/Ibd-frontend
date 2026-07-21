import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug, getProducts } from "@/app/actions/products";
import ProductDetailClient from "./ProductDetailClient";
import type { Product } from "@/types/api";

interface Props {
  params: Promise<{ slug: string }>;
}

// Remove static params generation since products are dynamic from database
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  try {
    const response = await getProductBySlug(slug);
    if (!response.success || !response.data) {
      return { title: "Product Not Found — IBD" };
    }

    const product = response.data;
    return {
      title: `${product.name} — IBD Stationery`,
      description: product.description,
      openGraph: {
        title: product.name,
        description: product.description,
        images: product.images?.[0]?.url ? [{ url: product.images[0].url }] : [],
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

    // Fetch related products from the same category (using first category if multiple)
    const relatedResponse = await getProducts({
      categoryId: product.categories && product.categories.length > 0
        ? product.categories[0].category.id
        : undefined,
      limit: 5,
    });

    const related = relatedResponse.success && relatedResponse.data
      ? relatedResponse.data.products
          .filter(p => p.id !== product.id)
          .slice(0, 4)
      : [];

    return <ProductDetailClient product={product} related={related} />;
  } catch (error) {
    console.error('Failed to fetch product:', error);
    notFound();
  }
}