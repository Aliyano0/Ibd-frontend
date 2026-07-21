import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Iqbal Book Depot - Stationery & Office Supplies',
    short_name: 'IBD',
    description: 'Premium stationery, office supplies, and school essentials in Pakistan. Quality notebooks, pens, art supplies, and more.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#2d3473',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    categories: ['shopping', 'lifestyle', 'business'],
    lang: 'en',
    dir: 'ltr',
  };
}
