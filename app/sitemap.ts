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
    {
      url: `${baseUrl}/cart`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.6,
    },
  ];

  // Try to fetch dynamic pages, but don't fail if API is unavailable
  let productPages: MetadataRoute.Sitemap = [];
  let categoryPages: MetadataRoute.Sitemap = [];

  try {
    // Fetch all products with timeout
    const productsResponse = await Promise.race([
      getProducts({ limit: 1000 }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Products fetch timeout')), 5000)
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
  } catch (error) {
    console.error('Failed to fetch products for sitemap:', error);
    // Continue with empty product pages
  }

  try {
    // Fetch all categories with timeout
    const categoriesResponse = await Promise.race([
      getCategories(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Categories fetch timeout')), 5000)
      )
    ]) as Awaited<ReturnType<typeof getCategories>>;

    const categories = categoriesResponse.success && categoriesResponse.data
      ? categoriesResponse.data.categories
      : [];

    // Category pages
    categoryPages = categories
      .filter(category => category.isActive)
      .map(category => ({
        url: `${baseUrl}/products?category=${encodeURIComponent(category.name)}`,
        lastModified: new Date(),
        changeFrequency: 'daily' as const,
        priority: 0.8,
      }));
  } catch (error) {
    console.error('Failed to fetch categories for sitemap:', error);
    // Continue with empty category pages
  }

  // Always return at least static pages
  return [...staticPages, ...productPages, ...categoryPages];
}
