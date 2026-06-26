import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductById, getProducts } from "@/app/actions/products";
import ProductDetailClient from "./ProductDetailClient";
import type { Product as FrontendProduct } from "@/types";
import type { Product as ApiProduct } from "@/types/api";

interface Props {
  params: Promise<{ id: string }>;
}

// Remove static params generation since products are dynamic from database
export const dynamic = 'force-dynamic';

// Map API Product to Frontend Product
function mapApiProductToFrontend(apiProduct: ApiProduct): FrontendProduct {
  const firstImage = apiProduct.images?.[0]?.url || '/placeholder-product.jpg';
  const allImages = apiProduct.images?.map(img => img.url) || [firstImage];

  return {
    id: apiProduct.id, // Keep as string (backend uses CUID, not numeric ID)
    image: firstImage,
    images: allImages,
    name: apiProduct.name,
    price: typeof apiProduct.price === 'number' ? `Rs ${apiProduct.price.toLocaleString()}` : apiProduct.price.toString(),
    priceValue: typeof apiProduct.price === 'number' ? apiProduct.price : parseFloat(apiProduct.price.toString()),
    originalPrice: apiProduct.originalPrice ? (typeof apiProduct.originalPrice === 'number' ? apiProduct.originalPrice.toString() : apiProduct.originalPrice.toString()) : undefined,
    category: apiProduct.category.name,
    rating: apiProduct.averageRating ? (typeof apiProduct.averageRating === 'number' ? apiProduct.averageRating : parseFloat(apiProduct.averageRating)) : 0,
    reviewCount: apiProduct.totalReviews,
    stockCount: apiProduct.stockQuantity,
    sku: apiProduct.sku,
    description: apiProduct.description,
    details: apiProduct.specifications?.map(spec => ({ label: spec.key, value: spec.value })) || [],
    reviews: [],
    inStock: apiProduct.stockQuantity > 0,
    tags: [],
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;

  try {
    const response = await getProductById(id);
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
    };
  } catch (error) {
    return { title: "Product Not Found — IBD" };
  }
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;

  try {
    const response = await getProductById(id);
    if (!response.success || !response.data) {
      notFound();
    }

    const apiProduct = response.data;
    const product = mapApiProductToFrontend(apiProduct);

    // Fetch related products from the same category
    const relatedResponse = await getProducts({
      categoryId: apiProduct.category?.id,
      limit: 5,
    });

    const related = relatedResponse.success && relatedResponse.data
      ? relatedResponse.data.products
          .filter(p => p.id !== apiProduct.id)
          .slice(0, 4)
          .map(mapApiProductToFrontend)
      : [];

    return <ProductDetailClient product={product} related={related} />;
  } catch (error) {
    console.error('Failed to fetch product:', error);
    notFound();
  }
}