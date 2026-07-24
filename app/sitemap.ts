import type { MetadataRoute } from 'next';
import { getProducts, getCategories } from '@/app/actions/products';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://iqbalbookdepot.com';

  // Static pages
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
      url: `${baseUrl}/cart`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.6,
    },
  ];

  // Fetch all products
  const productsResponse = await getProducts({ limit: 1000 });
  const products = productsResponse.success && productsResponse.data
    ? productsResponse.data.products
    : [];

  // Product pages
  const productPages: MetadataRoute.Sitemap = products
    .filter(product => product.isActive)
    .map(product => ({
      url: `${baseUrl}/product/${product.slug}`,
      lastModified: new Date(product.updatedAt || new Date()),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
      images: product.images?.[0]?.url ? [`${product.images[0].url}`] : [],
    }));

  // Fetch all categories
  const categoriesResponse = await getCategories();
  const categories = categoriesResponse.success && categoriesResponse.data
    ? categoriesResponse.data.categories
    : [];

  // Category pages
  const categoryPages: MetadataRoute.Sitemap = categories
    .filter(category => category.isActive)
    .map(category => ({
      url: `${baseUrl}/products?category=${encodeURIComponent(category.name)}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.8,
    }));

  return [...staticPages, ...productPages, ...categoryPages];
}
