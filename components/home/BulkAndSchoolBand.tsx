import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";
import { Backpack, Package, type LucideIcon } from "lucide-react";
import { QUOTE_FORM_ENABLED } from "@/lib/features";
import { WHATSAPP_MESSAGES, whatsAppUrl } from "@/lib/whatsapp";

interface Option {
  icon: LucideIcon;
  title: string;
  text: string;
  cta: string;
  message: string;
}

const OPTIONS: Option[] = [
  {
    icon: Package,
    title: "Bulk orders",
    text: "Offices, schools and businesses: tell us the items and quantities and we'll send a quote.",
    cta: "Ask on WhatsApp",
    message: WHATSAPP_MESSAGES.bulk,
  },
  {
    icon: Backpack,
    title: "School lists",
    text: "Send the class list as a photo or PDF. We confirm items, prices and delivery with you.",
    cta: "Send your list",
    message: WHATSAPP_MESSAGES.schoolList,
  },
];

/**
 * Bulk & school lists band (spec 043 D12). WhatsApp is the primary route (most customers use it);
 * the quote form is the quieter secondary one and only shows once it exists.
 */
export default function BulkAndSchoolBand() {
  return (
    <section
      id="bulk-orders"
      aria-labelledby="bulk-heading"
      className="scroll-mt-24 bg-ibd-navy-deep py-14 text-white md:py-16"
    >
      <div className="mx-auto grid max-w-300 items-center gap-10 px-6 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <p className="font-body mb-3 text-xs font-bold uppercase tracking-[0.18em] text-ibd-light/80">
            Bulk &amp; school lists
          </p>
          <h2
            id="bulk-heading"
            className="font-heading mb-4 text-[1.7rem] leading-tight md:text-4xl"
          >
            Ordering in bulk, or for a whole class?
          </h2>
          <p className="font-body max-w-md text-base leading-relaxed text-white/85 md:text-lg">
            Message us on WhatsApp with what you need. It is the fastest way, and we reply during
            store hours.
          </p>
          {QUOTE_FORM_ENABLED && (
            <Link
              href="/bulk-order"
              className="font-body mt-5 inline-flex min-h-11 items-center text-sm font-semibold text-white underline underline-offset-4 hover:text-ibd-light"
            >
              Prefer a form? Request a quote
            </Link>
          )}
        </div>

        <ul className="grid gap-4 sm:grid-cols-2">
          {OPTIONS.map(({ icon: Icon, title, text, cta, message }) => (
            <li key={title} className="flex flex-col rounded-2xl bg-white p-6 text-ibd-dark">
              <Icon className="mb-3 h-7 w-7 text-ibd-navy" strokeWidth={1.6} aria-hidden="true" />
              <h3 className="font-heading mb-1.5 text-xl">{title}</h3>
              <p className="font-body mb-5 flex-1 text-sm leading-relaxed text-gray-600">{text}</p>
              <a
                href={whatsAppUrl(message)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-body inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ibd-whatsapp px-5 text-sm font-semibold text-white transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ibd-navy"
              >
                <FaWhatsapp className="h-5 w-5" aria-hidden="true" />
                {cta}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
