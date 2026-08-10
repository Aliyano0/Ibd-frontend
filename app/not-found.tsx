import type { Metadata } from 'next';
import Link from 'next/link';

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

export const metadata: Metadata = {
  title: 'Page Not Found — Iqbal Book Depot',
  description: 'The page you are looking for could not be found. Browse our stationery products, office supplies, and handmade notebooks.',
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFound() {
  return (
    <div className="min-h-screen bg-ibd-cream flex items-center justify-center px-6">
      <div className="max-w-150 text-center">
        {/* 404 Illustration */}
        <div className="mb-8">
          <span className="text-8xl md:text-9xl font-jacquesShadow text-ibd-navy/20">404</span>
        </div>

        {/* Main heading */}
        <h1 className="font-jacquesShadow text-3xl md:text-4xl text-ibd-dark mb-4 uppercase tracking-wide">
          Page Not Found
        </h1>

        {/* Description */}
        <p className="font-jaldi text-gray-600 text-base md:text-lg mb-8 max-w-120 mx-auto">
          Sorry, the page you're looking for doesn't exist or has been moved.
          Let's get you back on track.
        </p>

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
          <Link href="/" className="btn-primary">
            Go to Homepage
          </Link>
          <Link href="/products" className="btn-secondary">
            Browse Products
          </Link>
        </div>

        {/* Popular links */}
        <div className="border-t border-gray-200 pt-8">
          <p className="font-jaldi text-xs text-gray-400 uppercase tracking-widest mb-4">
            Popular Pages
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <Link
              href="/products?category=Notebooks"
              className="font-jaldi text-sm text-ibd-navy hover:underline"
            >
              Notebooks
            </Link>
            <Link
              href="/products?category=Office"
              className="font-jaldi text-sm text-ibd-navy hover:underline"
            >
              Office Supplies
            </Link>
            <Link
              href="/products?category=Art"
              className="font-jaldi text-sm text-ibd-navy hover:underline"
            >
              Art Supplies
            </Link>
            <Link
              href="/about"
              className="font-jaldi text-sm text-ibd-navy hover:underline"
            >
              About Us
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
