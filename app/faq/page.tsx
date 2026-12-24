import type { Metadata } from "next";
import Link from "next/link";
import InfoPage from "@/components/info/InfoPage";
import { getShippingMethods } from "@/app/actions/shippingMethods";
import { formatRs, getFreeDeliveryThreshold } from "@/lib/shipping";
import { DELIVERY_CITY_LIST, STANDARD_DELIVERY_DAYS, STORE } from "@/lib/business";
import { WHATSAPP_MESSAGES, whatsAppUrl } from "@/lib/whatsapp";

export const revalidate = 3600; // spec 047: hourly (was 5 minutes)

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Answers to common questions about ordering, delivery, payment, returns and bulk orders at Iqbal Book Depot.",
  alternates: { canonical: "/faq" },
};

interface Faq {
  q: string;
  a: string;
  /** Optional link shown under the answer. */
  link?: { href: string; label: string };
}

export default async function FaqPage() {
  let threshold: number | null = null;
  let regionalDelivery = false; // spec 060
  try {
    const res = await getShippingMethods();
    threshold = getFreeDeliveryThreshold(res.data?.shippingMethods);
    regionalDelivery = res.data?.regionalDelivery === true;
  } catch {
    threshold = null;
  }

  const faqs: Faq[] = [
    {
      q: "Where do you deliver?",
      a: `We deliver all over Pakistan, including ${DELIVERY_CITY_LIST}. If you live in a rural area, please message us on WhatsApp before ordering, to check delivery availability and payment options.`,
      link: {
        href: whatsAppUrl(WHATSAPP_MESSAGES.ruralDelivery),
        label: "Ask about your area on WhatsApp",
      },
    },
    {
      q: "How long does delivery take?",
      ...(regionalDelivery
        ? {
            a: "It depends on your province. The time for yours is shown at checkout once you select it.",
            link: {
              href: "/shipping-and-returns#delivery",
              label: "See delivery times by province",
            },
          }
        : {
            a: `Standard delivery usually takes ${STANDARD_DELIVERY_DAYS} business days in Karachi. For other cities the time depends on your location.`,
          }),
    },
    {
      q: "Is delivery free?",
      a: regionalDelivery
        ? `${threshold !== null ? `In Karachi, yes, on orders over ${formatRs(threshold)}. ` : ""}Charges for each province are shown at checkout before you pay.`
        : threshold !== null
          ? `Yes, on orders over ${formatRs(threshold)}. Below that, the delivery charge is shown at checkout before you pay.`
          : "The delivery charge is shown at checkout before you pay.",
    },
    {
      q: "How can I pay?",
      a: "Cash on delivery, bank transfer (upload your receipt at checkout), or cards and JazzCash online.",
    },
    {
      q: "Is it safe to pay by card?",
      a: "Yes. Card details are entered into a secure payment frame provided by our payment partner, XPay by PostEX, and go straight to them. We never see or store your card number, expiry date or CVV.",
    },
    {
      q: "Can I return something?",
      a: "Yes, within 3 days of delivery, if it is unused, undamaged and in its original packaging. Customized items, items with broken seals, used or damaged items, and sale or clearance items can’t be returned unless they are faulty. Gift-wrapped items can’t be returned once we have wrapped them; if you cancel before we wrap an item, the gift wrap fee is refunded.",
      link: { href: "/shipping-and-returns#returns", label: "Read the return details" },
    },
    {
      q: "How do I track my order?",
      a: "Use the order number from your confirmation email on the track-your-order page. You don’t need an account.",
      link: { href: "/track-order", label: "Track your order" },
    },
    {
      q: "Can I order in bulk or for a whole school class?",
      a: "Yes. Message us on WhatsApp with what you need — for school lists you can send a photo or PDF of the list — and we will reply with a quote. If you prefer, you can use the request form on our website.",
    },
    {
      q: "Where is your shop and when are you open?",
      a: `${STORE.addressLines.join(", ")}. ${STORE.hours.join("; ")}. We have been serving Landhi since ${STORE.foundedYear}.`,
      link: { href: "/contact", label: "See the map and directions" },
    },
    {
      q: "How do I contact you?",
      a: `WhatsApp or call ${STORE.phoneDisplay}, or email ${STORE.email}.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <InfoPage
      eyebrow="Help"
      title="Frequently asked questions"
      intro="Quick answers about ordering, delivery, payment and returns. Can’t find yours? Message us on WhatsApp."
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="divide-y divide-gray-100 rounded-3xl bg-white shadow-sm">
        {faqs.map((f) => (
          <details key={f.q} className="group px-6 py-1 md:px-8">
            <summary className="font-heading flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg text-ibd-dark marker:hidden [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ibd-navy">
              {f.q}
              <span
                aria-hidden="true"
                className="shrink-0 text-2xl leading-none text-ibd-navy transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <div className="font-body pb-5 text-base leading-relaxed text-gray-700">
              <p className="m-0">{f.a}</p>
              {f.link && (
                <p className="mt-2 mb-0">
                  <Link href={f.link.href} className="font-semibold text-ibd-navy underline">
                    {f.link.label}
                  </Link>
                </p>
              )}
            </div>
          </details>
        ))}
      </div>
    </InfoPage>
  );
}
