import type { MetadataRoute } from 'next';
import { getProducts, getCategories } from '@/app/actions/products';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://iqbalbookdepot.com';

  // Static pages - always return these
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/products`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/terms-and-conditions`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
  ];

  // Try to fetch dynamic pages, but don't fail if API is unavailable
  let productPages: MetadataRoute.Sitemap = [];
  let categoryPages: MetadataRoute.Sitemap = [];

  try {
    // Fetch all products with timeout (increased to 30s for reliability)
    const productsResponse = await Promise.race([
      getProducts({ limit: 5000 }), // Increased from 1000 to support larger product catalogs
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Products fetch timeout')), 30000) // Increased from 5s to 30s
      )
    ]) as Awaited<ReturnType<typeof getProducts>>;

    const products = productsResponse.success && productsResponse.data
      ? productsResponse.data.products
      : [];

    // Product pages
    productPages = products
      .filter(product => product.isActive)
      .map(product => ({
        url: `${baseUrl}/product/${product.slug}`,
        lastModified: new Date(product.updatedAt || new Date()),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
        images: product.images?.[0]?.url ? [`${product.images[0].url}`] : [],
      }));

    console.log(`[Sitemap] Successfully loaded ${products.length} products (${productPages.length} active)`);
  } catch (error) {
    console.error('[Sitemap ERROR] Failed to fetch products:', error);
    // Continue with empty product pages - at least static pages will be in sitemap
  }

  try {
    // Fetch all categories with timeout (increased to 30s for reliability)
    const categoriesResponse = await Promise.race([
      getCategories(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Categories fetch timeout')), 30000) // Increased from 5s to 30s
      )
    ]) as Awaited<ReturnType<typeof getCategories>>;

    const categories = categoriesResponse.success && categoriesResponse.data
      ? categoriesResponse.data.categories
      : [];

    // Category pages - normalize to lowercase to match canonical URLs
    categoryPages = categories
      .filter(category => category.isActive)
      .map(category => ({
        url: `${baseUrl}/products?category=${encodeURIComponent(category.name.toLowerCase())}`,
        lastModified: new Date(),
        changeFrequency: 'daily' as const,
        priority: 0.8,
      }));

    console.log(`[Sitemap] Successfully loaded ${categories.length} categories (${categoryPages.length} active)`);
  } catch (error) {
    console.error('[Sitemap ERROR] Failed to fetch categories:', error);
    // Continue with empty category pages - at least static pages will be in sitemap
  }

  // Always return at least static pages
  return [...staticPages, ...productPages, ...categoryPages];
}
