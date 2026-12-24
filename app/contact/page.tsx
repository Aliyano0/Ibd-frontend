import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/HoverPrefetchLink";
import { FaWhatsapp } from "react-icons/fa";
import { Mail, Phone } from "lucide-react";
import VisitStore from "@/components/home/VisitStore";
import BreadcrumbSchema from "@/components/structured-data/BreadcrumbSchema";
import LocalBusinessSchema from "@/components/structured-data/LocalBusinessSchema";
import { DELIVERY_CITY_LIST, SHOP_FRONT, STORE } from "@/lib/business";
import { SITE_URL } from "@/lib/campaigns";
import { categoryPath } from "@/lib/collections";
import { OG_IMAGE_URL } from "@/lib/seo";
import { WHATSAPP_MESSAGES, whatsAppUrl } from "@/lib/whatsapp";

/**
 * The physical shop (spec 069 P3): where it is, when it is open, how to reach it and what it sells. One page for the
 * one real shop; pages per neighbourhood would be doorway pages to Google.
 */
const TITLE = "Stationery & Book Shop in Landhi, Karachi";
const DESCRIPTION =
  "Visit Iqbal Book Depot in Landhi 6, Karachi: address, map, opening hours, phone and WhatsApp. Stationery, books and office supplies since 1975.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/contact" },
  openGraph: {
    title: `${TITLE} | ${STORE.name}`,
    description: DESCRIPTION,
    url: `${SITE_URL}/contact`,
    images: [{ url: OG_IMAGE_URL, width: 1200, height: 630, alt: STORE.name }],
  },
};

const WAYS = [
  { label: "WhatsApp", text: STORE.phoneDisplay, href: whatsAppUrl(), icon: FaWhatsapp },
  { label: "Call us", text: STORE.phoneDisplay, href: `tel:${STORE.phoneTel}`, icon: Phone },
  { label: "Email", text: STORE.email, href: `mailto:${STORE.email}`, icon: Mail },
];

const SOLD = [
  { name: "Notebooks & Registers", slug: "notebooks-registers" },
  { name: "Office Registers", slug: "office-registers" },
  { name: "Writing Instruments", slug: "writing-instruments" },
  { name: "Office Supplies", slug: "office-supplies" },
  { name: "School Supplies", slug: "school-supplies" },
  { name: "Art Supplies", slug: "art-supplies" },
  { name: "Calculators", slug: "calculators" },
  { name: "Books & Reading", slug: "books-reading" },
];

export default function ContactPage() {
  return (
    <>
      <LocalBusinessSchema />
      <BreadcrumbSchema
        items={[
          { name: "Home", url: SITE_URL },
          { name: "Contact", url: `${SITE_URL}/contact` },
        ]}
      />
      <div className="bg-ibd-navy py-10 md:py-14">
        <div className="mx-auto max-w-300 px-6">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex items-center gap-2 font-body text-xs text-white/60 [&_a]:tap-link"
          >
            <Link href="/" className="transition-colors hover:text-white">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-white">Contact</span>
          </nav>
          <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
            <div>
              <h1 className="mb-3 font-heading text-3xl leading-tight text-white md:text-5xl">
                Stationery and book shop in Landhi, Karachi
              </h1>
              <p className="max-w-2xl font-body text-base leading-relaxed text-white/80">
                {STORE.name} has been in Landhi 6 since {STORE.foundedYear}. Come in for school,
                office and art supplies, or send us a message and we will help you find what you
                need.
              </p>
            </div>
            <Image
              {...SHOP_FRONT}
              alt={SHOP_FRONT.alt}
              loading="eager"
              sizes="(max-width: 1024px) 100vw, 576px"
              className="h-auto w-full rounded-2xl"
            />
          </div>
        </div>
      </div>

      <section aria-labelledby="reach-heading" className="bg-white py-12 md:py-16">
        <div className="mx-auto max-w-300 px-6">
          <h2 id="reach-heading" className="mb-6 font-heading text-2xl text-ibd-dark md:text-3xl">
            Contact us
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WAYS.map(({ label, text, href, icon: Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  {...(href.startsWith("https:")
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className="flex h-full items-center gap-4 rounded-2xl border border-gray-200 p-5 font-body transition-colors hover:border-ibd-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ibd-navy"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ibd-navy/10 text-ibd-navy">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold text-ibd-dark">{label}</span>
                    <span className="block text-sm break-words text-gray-600">{text}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-2xl font-body text-base leading-relaxed text-gray-700">
            Buying for an office or a whole class?{" "}
            <a
              href={whatsAppUrl(WHATSAPP_MESSAGES.bulk)}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-ibd-navy underline"
            >
              Ask for a bulk price on WhatsApp
            </a>
            .
          </p>
        </div>
      </section>

      <VisitStore />

      <section aria-labelledby="sold-heading" className="bg-white py-12 md:py-16">
        <div className="mx-auto max-w-300 px-6">
          <h2 id="sold-heading" className="mb-3 font-heading text-2xl text-ibd-dark md:text-3xl">
            What we sell
          </h2>
          <p className="mb-6 max-w-2xl font-body text-base leading-relaxed text-gray-700">
            The shop is in Landhi Town, with Korangi and Malir nearby. If you cannot visit, order
            online: we deliver to {DELIVERY_CITY_LIST}, and all over Pakistan.
          </p>
          <ul className="flex flex-wrap gap-2.5">
            {SOLD.map(({ name, slug }) => (
              <li key={slug}>
                <Link
                  href={categoryPath({ slug })}
                  className="inline-flex min-h-11 items-center rounded-full border border-ibd-navy/30 px-5 font-body text-sm text-ibd-navy transition-colors hover:bg-ibd-navy hover:text-white"
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/products" className="btn-primary mt-7 inline-flex min-h-11 items-center">
            See all products
          </Link>
        </div>
      </section>
    </>
  );
}
