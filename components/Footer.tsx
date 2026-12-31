import Link from "@/components/HoverPrefetchLink";
import { FaFacebook, FaInstagram, FaWhatsapp } from "react-icons/fa";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { SITE_CREDIT, STORE } from "@/lib/business";
import { categoryPath } from "@/lib/collections";
import { whatsAppUrl } from "@/lib/whatsapp";
import { getXpayAvailability } from "@/app/actions/payment";
import { CACHE_TAGS, CATALOG_SECONDS } from "@/lib/cache";
import { footerOnlineLabel } from "@/lib/securePayments";

const COLUMNS: ReadonlyArray<{
  title: string;
  links: ReadonlyArray<{ label: string; href: string }>;
}> = [
  {
    title: "Shop",
    links: [
      { label: "All products", href: "/products" },
      { label: "Notebooks & Registers", href: categoryPath({ slug: "notebooks-registers" }) },
      { label: "Writing Instruments", href: categoryPath({ slug: "writing-instruments" }) },
      { label: "Office Supplies", href: categoryPath({ slug: "office-supplies" }) },
      { label: "School Supplies", href: categoryPath({ slug: "school-supplies" }) },
      { label: "Art Supplies", href: categoryPath({ slug: "art-supplies" }) },
      { label: "Calculators", href: categoryPath({ slug: "calculators" }) },
      { label: "Pencils", href: categoryPath({ slug: "pencils" }) },
      { label: "Office Registers", href: categoryPath({ slug: "office-registers" }) },
      { label: "Staplers & Punches", href: categoryPath({ slug: "staplers-punches" }) },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Shipping & returns", href: "/shipping-and-returns" },
      { label: "FAQ", href: "/faq" },
      { label: "Track your order", href: "/track-order" },
      { label: "Contact us", href: "/contact" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: "/about" },
      { label: "Terms & conditions", href: "/terms-and-conditions" },
      { label: "Privacy policy", href: "/privacy-policy" },
    ],
  },
];

const SOCIAL = [
  { label: "Facebook", icon: FaFacebook, href: "https://www.facebook.com/ibd06/" },
  { label: "Instagram", icon: FaInstagram, href: "https://www.instagram.com/iqbalbookdepot.pk" },
  { label: "WhatsApp", icon: FaWhatsapp, href: whatsAppUrl() },
];

const PAYMENTS = ["Cash on delivery", "Bank transfer"];

/**
 * Site footer (spec 043 Phase 6). Static server markup: no scroll animations, nothing to hydrate.
 *
 * Online payment is listed only while the backend has it switched on. The answer is cached for a day, because a
 * page refreshes as often as its shortest-lived read and the footer is on all of them; saving any switch in
 * Admin → Features asks again at once.
 */
export default async function Footer() {
  const online = footerOnlineLabel(
    await getXpayAvailability(CATALOG_SECONDS, [CACHE_TAGS.storeSettings]),
  );
  const payments = online ? [...PAYMENTS, online] : PAYMENTS;
  return (
    <footer className="bg-ibd-navy-deep text-white/80">
      <div className="mx-auto max-w-300 px-6 pt-14 pb-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[repeat(3,1fr)_1.5fr]">
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title} className="min-w-0">
              <h2 className="font-heading mb-4 text-base text-white">{col.title}</h2>
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="font-body inline-flex min-h-11 min-w-11 items-center text-sm text-white/75 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2 lg:col-span-1">
            <h2 className="font-heading mb-4 text-base text-white">Visit or call us</h2>
            <ul className="font-body m-0 flex list-none flex-col gap-3 p-0 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ibd-amber" aria-hidden="true" />
                <address className="not-italic text-white/75">
                  {STORE.addressLines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </address>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-ibd-amber" aria-hidden="true" />
                <span className="text-white/75">
                  {STORE.hours.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-ibd-amber" aria-hidden="true" />
                <a
                  href={`tel:${STORE.phoneTel}`}
                  className="inline-flex min-h-9 items-center text-white/75 hover:text-white"
                >
                  {STORE.phoneDisplay}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-ibd-amber" aria-hidden="true" />
                <a
                  href={`mailto:${STORE.email}`}
                  className="inline-flex min-h-9 items-center break-all text-white/75 hover:text-white"
                >
                  {STORE.email}
                </a>
              </li>
            </ul>
            <div className="mt-4 flex gap-2.5">
              {SOCIAL.map(({ label, icon: Icon, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-white/80 transition-colors hover:border-white hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="font-body mt-10 flex flex-col gap-4 border-t border-white/15 pt-6 text-xs text-white/60 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-white/70">We accept</span>
            {payments.map((p) => (
              <span key={p} className="rounded-full border border-white/25 px-3 py-1 text-white/80">
                {p}
              </span>
            ))}
          </div>
          {/* The right padding keeps the credit link clear of the floating WhatsApp button */}
          <div className="flex flex-col pr-10 md:items-end md:pr-12 lg:flex-row lg:items-center lg:gap-1.5 min-[85rem]:pr-0">
            <p className="m-0">
              © {new Date().getFullYear()} {STORE.name}. All rights reserved.
            </p>
            <span className="hidden lg:inline" aria-hidden="true">
              ·
            </span>
            <p className="m-0">
              Designed and developed by{" "}
              <a
                href={SITE_CREDIT.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center text-white/80 underline-offset-4 hover:text-white hover:underline"
              >
                {SITE_CREDIT.name}
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
