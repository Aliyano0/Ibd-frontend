import type { Metadata, Viewport } from "next";
import { Fraunces, DM_Sans, Jacques_Francois, Italianno } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AnnouncementBanner from "@/components/AnnouncementBanner";
import HideOnFocusPages from "@/components/HideOnFocusPages";
import HideOnAdmin from "@/components/HideOnAdmin";
import { AuthSync } from "@/components/AuthSync";
import { SessionProvider } from "@/components/SessionProvider";
import { SessionErrorHandler } from "@/components/SessionErrorHandler";
import OrganizationSchema from "@/components/structured-data/OrganizationSchema";
import { DELIVERY_CITIES } from "@/lib/business";
import WebSiteSchema from "@/components/structured-data/WebSiteSchema";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Toaster } from "sonner";
import { getCategoryTreeView } from "@/app/actions/products";
import { getStoreSettings } from "@/app/actions/storeSettings";
import { getKits } from "@/app/actions/kits";
import { StoreSettingsProvider } from "@/hooks/useStoreSettings";
import MetaPixel from "@/components/analytics/MetaPixel";
import { META_PIXEL_ENABLED, META_PIXEL_ID } from "@/lib/metaPixel";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

// Site fonts (spec 043 D2): Fraunces for headings, DM Sans for everything else.
// Both are variable fonts, so a single file per font covers every weight.
const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["opsz"], // optical size: finer letterforms at display sizes, sturdier when small
  variable: "--font-fraunces",
  display: "swap",
  preload: true,
  fallback: ["Georgia", "serif"],
  adjustFontFallback: true,
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
  preload: true,
  fallback: ["system-ui", "sans-serif"],
  adjustFontFallback: true,
});

// The hero card keeps its original fonts (spec 043 D2). They are used on the homepage hero only,
// so they are not preloaded on every page; they load on demand where they are used.
const jacquesFrancois = Jacques_Francois({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-jacques",
  display: "swap",
  preload: false,
  fallback: ["serif"],
  adjustFontFallback: true,
});

const italianno = Italianno({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-italianno",
  display: "swap",
  preload: false,
  fallback: ["cursive"],
  adjustFontFallback: true,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#2d3473" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://iqbalbookdepot.com"),
  title: {
    default: "Premium Stationery & Office Supplies in Pakistan",
    template: "%s | Iqbal Book Depot",
  },
  description:
    "Shop premium stationery, office supplies, notebooks, pens, art supplies, and school essentials in Pakistan. Trusted since 1975 with 51 years of quality service. Delivering all over Pakistan from Landhi 6, Karachi.",
  keywords: [
    "stationery Pakistan",
    "office supplies Pakistan",
    "notebooks Pakistan",
    "handmade notebooks",
    "pens Pakistan",
    "art supplies",
    "school supplies",
    "office equipment",
    "stationery shop",
    "Iqbal Book Depot",
    "student supplies",
    "writing instruments",
    "desk accessories",
    "paper products",
    "business stationery",
    ...DELIVERY_CITIES.map((city) => `stationery in ${city}`),
  ],
  authors: [{ name: "Iqbal Book Depot" }],
  creator: "Iqbal Book Depot",
  publisher: "Iqbal Book Depot",
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_PK",
    url: "https://iqbalbookdepot.com",
    siteName: "Iqbal Book Depot",
    title: "Iqbal Book Depot - Premium Stationery & Office Supplies",
    description:
      "Shop premium stationery, office supplies, and school essentials in Pakistan. Quality products delivered all over Pakistan.",
    images: [
      {
        url: "/ibd-logo-main.png",
        width: 1415,
        height: 367,
        alt: "Iqbal Book Depot Logo",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Iqbal Book Depot - Premium Stationery & Office Supplies",
    description: "Shop premium stationery, office supplies, and school essentials in Pakistan.",
    images: ["/ibd-logo-main.png"],
  },
  // No `alternates.canonical` here: every page would inherit it and name the homepage as its real address (spec 065 I5)
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  // verification: {
  //   // Add your verification codes here after setting up:
  //   google: 'your-google-verification-code',
  //   yandex: 'your-yandex-verification-code',
  // },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Spec 047: loaded once on the server from Vercel's cache (cleared by admin edits) and handed down.
  // The header and the gift-wrap option used to ask for these from the browser on every page load,
  // and each of those calls was a separate function invocation.
  const [categories, settings, kits] = await Promise.all([
    getCategoryTreeView(),
    getStoreSettings(),
    // Cached with the catalogue; empty while the Kits switch is off. A failed read just hides the link.
    getKits(),
  ]);
  const hasKits = kits.success && (kits.data?.kits.length ?? 0) > 0;

  return (
    <html lang="en">
      <head>
        <OrganizationSchema />
        <WebSiteSchema />
        {process.env.NODE_ENV === "production" && <SpeedInsights />}
      </head>
      <body
        className={`${fraunces.variable} ${dmSans.variable} ${jacquesFrancois.variable} ${italianno.variable}`}
      >
        {/* Meta Pixel fallback for browsers with JavaScript off (spec 071 §1) */}
        {META_PIXEL_ENABLED && (
          <noscript>
            {/* eslint-disable-next-line @next/next/no-img-element -- a 1x1 tracking image, not content */}
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              alt=""
              src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
            />
          </noscript>
        )}
        <SessionProvider>
          <StoreSettingsProvider
            settings={settings.success && settings.data ? settings.data : null}
          >
            <SessionErrorHandler />
            {/* Meta Pixel + site-wide events, never on /admin (spec 071) */}
            <MetaPixel />
            <AuthSync />
            <Toaster position="top-right" richColors />
            {/* Skip link (spec 043 H-10): first focusable element on every page. */}
            <a
              href="#main-content"
              className="font-body sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-ibd-navy focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
            >
              Skip to main content
            </a>
            <HideOnAdmin>
              <HideOnFocusPages>
                <AnnouncementBanner />
              </HideOnFocusPages>
              <Header
                hasKits={hasKits}
                initialCategories={
                  categories.success && categories.data ? categories.data.categories : undefined
                }
              />
            </HideOnAdmin>
            <main id="main-content" tabIndex={-1} className="outline-none">
              {children}
            </main>
            <HideOnAdmin>
              <HideOnFocusPages>
                <Footer />
              </HideOnFocusPages>
            </HideOnAdmin>
          </StoreSettingsProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
