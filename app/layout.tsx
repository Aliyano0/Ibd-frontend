import type { Metadata } from "next";
import { Jacques_Francois, Jacques_Francois_Shadow, Italianno, Jaldi } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { AuthSync } from "@/components/AuthSync";
import { SessionProvider } from "@/components/SessionProvider";
import { SessionErrorHandler } from "@/components/SessionErrorHandler";
import { RecaptchaProvider } from "@/components/RecaptchaProvider";

const jacquesFrancois = Jacques_Francois({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-jacques",
  display: "swap",
});

const jacquesFrancoisShadow = Jacques_Francois_Shadow({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-jacques-shadow",
  display: "swap",
});

const italianno = Italianno({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-italianno",
  display: "swap",
});

const jaldi = Jaldi({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-jaldi",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Iqbal Book Depot — Handmade Notebooks & Stationery",
  description:
    "Handmade notebooks, pens, stationery, and every tool you need to bring ideas to life.",
  keywords: ["notebooks", "stationery", "pens", "handmade", "IBD"],
  openGraph: {
    title: "Iqbal Book Depot — Handmade Notebooks & Stationery",
    description: "Every tool you need to bring ideas to life.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${jacquesFrancois.variable} ${jacquesFrancoisShadow.variable} ${italianno.variable} ${jaldi.variable}`}
      >
        <RecaptchaProvider>
          <SessionProvider>
            <SessionErrorHandler />
            <AuthSync />
            <Header/>
            {children}
            <Footer/>
          </SessionProvider>
        </RecaptchaProvider>
      </body>
    </html>
  );
};