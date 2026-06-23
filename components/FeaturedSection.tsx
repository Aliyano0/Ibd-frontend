"use client";
import { motion } from "motion/react";
import ProductGridCard from "@/components/ProductGridCard";
import { getFeaturedProducts } from "@/app/actions/products";
import { useEffect, useState } from "react";
import type { Product as ApiProduct } from "@/types/api";
import type { Product as FrontendProduct } from "@/types";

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

export default function FeaturedSection() {
  const [products, setProducts] = useState<FrontendProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchProducts() {
      try {
        const response = await getFeaturedProducts(8);
        if (response.success && response.data) {
          setProducts(response.data.map(mapApiProductToFrontend));
        }
      } catch (error) {
        console.error('Failed to fetch featured products:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchProducts();
  }, []);

  return (
    <section className="bg-white py-16" id="featured">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="max-w-300 mx-auto px-6"
      >
        {/* Heading */}
        <div className="text-center mb-10">
          <h2 className="section-title">Featured Products</h2>
          <div className="title-underline" />
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-ibd-cream rounded-2xl overflow-hidden animate-pulse">
                <div className="aspect-4/3 bg-gray-200" />
                <div className="p-4 space-y-2">
                  <div className="h-3 w-16 bg-gray-200 rounded" />
                  <div className="h-4 w-3/4 bg-gray-200 rounded" />
                  <div className="h-3 w-24 bg-gray-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.slice(0, 4).map((product, index) => (
              <ProductGridCard key={product.id} product={product} index={index} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="font-jaldi text-gray-500">No featured products available at the moment.</p>
          </div>
        )}

        {/* CTA */}
        <div className="text-center mt-10 ">
          <a href="/products">
          <button className="view-all-btn">View All</button>
          </a>
        </div>
      </motion.div>
    </section>
  );
}