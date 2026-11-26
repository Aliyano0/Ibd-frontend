import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { features } from "@/lib/features";
import BulkOrderForm from "./BulkOrderForm";

// The form needs the backend's POST /inquiries endpoint (backend spec 045). Until the owner turns
// NEXT_PUBLIC_ENABLE_QUOTE_FORM on, this page does not exist — a 404, not a dead form.
export const metadata: Metadata = {
  title: "Request a Quote — Bulk Orders & School Lists",
  description:
    "Ask Iqbal Book Depot for a quote on bulk stationery and school supply lists. Prefer WhatsApp? Message us directly.",
  alternates: { canonical: "/bulk-order" },
};

type Props = { searchParams: Promise<{ type?: string }> };

export default async function BulkOrderPage({ searchParams }: Props) {
  if (!features.quoteForm) notFound();
  const { type } = await searchParams;

  return (
    <div className="bg-ibd-cream py-10 md:py-16">
      <div className="mx-auto max-w-2xl px-6">
        <p className="font-body mb-3 text-xs font-bold uppercase tracking-[0.18em] text-ibd-navy">
          Bulk &amp; school lists
        </p>
        <h1 className="font-heading mb-3 text-3xl leading-tight text-ibd-dark md:text-4xl">
          Request a quote
        </h1>
        <p className="font-body mb-8 text-base leading-relaxed text-gray-600">
          Tell us what you need and we&rsquo;ll reply on WhatsApp or by email. It&rsquo;s quicker to
          message us on WhatsApp directly &mdash; the form is here if you&rsquo;d rather write it
          down.
        </p>
        <BulkOrderForm initialType={type === "school-list" ? "SCHOOL_LIST" : "BULK_ORDER"} />
      </div>
    </div>
  );
}
