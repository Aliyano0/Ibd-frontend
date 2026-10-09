import type { Metadata, Viewport } from "next";
import { Jacques_Francois, Jacques_Francois_Shadow, Italianno, Jaldi } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AnnouncementBanner from "@/components/AnnouncementBanner";
import { AuthSync } from "@/components/AuthSync";
import { SessionProvider } from "@/components/SessionProvider";
import { SessionErrorHandler } from "@/components/SessionErrorHandler";
import OrganizationSchema from "@/components/structured-data/OrganizationSchema";
import WebSiteSchema from "@/components/structured-data/WebSiteSchema";
import { SpeedInsights } from "@vercel/speed-insights/next"
import { Toaster } from "sonner";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

const jacquesFrancois = Jacques_Francois({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-jacques",
  display: "swap",
  preload: true,
  fallback: ['serif'],
  adjustFontFallback: true,
});

const jacquesFrancoisShadow = Jacques_Francois_Shadow({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-jacques-shadow",
  display: "swap",
  preload: false,
  fallback: ['serif'],
});

const italianno = Italianno({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-italianno",
  display: "swap",
  // Decorative script used in only a few places; preloading it on every page made the browser warn
  // that the preloaded file went unused. It still loads on demand where it is used.
  preload: false,
  fallback: ['cursive'],
  adjustFontFallback: true,
});

const jaldi = Jaldi({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-jaldi",
  display: "swap",
  preload: true,
  fallback: ['sans-serif'],
  adjustFontFallback: true,
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#2d3473' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL('https://iqbalbookdepot.com'),
  title: {
    default: 'Premium Stationery & Office Supplies in Pakistan',
    template: '%s | Iqbal Book Depot',
  },
  description:
    'Shop premium stationery, office supplies, notebooks, pens, art supplies, and school essentials in Pakistan. Trusted since 1975 with 51 years of quality service. Fast delivery nationwide from Landhi 6, Karachi.',
  keywords: [
    'stationery Pakistan',
    'office supplies Pakistan',
    'notebooks Pakistan',
    'handmade notebooks',
    'pens Pakistan',
    'art supplies',
    'school supplies',
    'office equipment',
    'stationery shop',
    'Iqbal Book Depot',
    'student supplies',
    'writing instruments',
    'desk accessories',
    'paper products',
    'business stationery',
  ],
  authors: [{ name: 'Iqbal Book Depot' }],
  creator: 'Iqbal Book Depot',
  publisher: 'Iqbal Book Depot',
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: 'website',
    locale: 'en_PK',
    url: 'https://iqbalbookdepot.com',
    siteName: 'Iqbal Book Depot',
    title: 'Iqbal Book Depot - Premium Stationery & Office Supplies',
    description: 'Shop premium stationery, office supplies, and school essentials in Pakistan. Quality products with fast nationwide delivery.',
    images: [
      {
        url: '/ibd-logo-main.png',
        width: 1415,
        height: 367,
        alt: 'Iqbal Book Depot Logo',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Iqbal Book Depot - Premium Stationery & Office Supplies',
    description: 'Shop premium stationery, office supplies, and school essentials in Pakistan.',
    images: ['/ibd-logo-main.png'],
  },
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true, 
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  // verification: {
  //   // Add your verification codes here after setting up:
  //   google: 'your-google-verification-code',
  //   yandex: 'your-yandex-verification-code',
  // },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <OrganizationSchema />
        <WebSiteSchema />
        <SpeedInsights />
      </head>
      <body
        className={`${jacquesFrancois.variable} ${jacquesFrancoisShadow.variable} ${italianno.variable} ${jaldi.variable}`}
      >
        <SessionProvider>
          <SessionErrorHandler />
          <AuthSync />
          <Toaster position="top-right" richColors />
          <AnnouncementBanner />
          <Header/>
          {children}
          <Footer/>
        </SessionProvider>
      </body>
    </html>
  );
}