import { Lock, ShieldCheck, UserRoundCheck } from "lucide-react";
import Link from "next/link";
import type { OnlineMethod } from "@/lib/securePayments";

/**
 * "Pay online, safely" (spec 047). A small reassurance band for shoppers deciding whether to pay by card or
 * JazzCash. Every statement mirrors wording the owner already approved on the FAQ, About and Privacy pages
 * (XPay by PostEX; card fields are served by XPay in its own frame; we never receive or store card details).
 *
 * The parent only renders it when online payment is switched on (see `onlineMethodsToShow`), so it never
 * advertises a method checkout cannot take. Renders nothing for an empty list, as a second safeguard.
 */
export default function SecurePayments({ methods }: { methods: OnlineMethod[] }) {
  if (methods.length === 0) return null;

  const points = [
    { icon: ShieldCheck, text: "You type your details into XPay’s secure form, not ours." },
    { icon: Lock, text: "We never see or store your card details." },
    { icon: UserRoundCheck, text: "Your bank may ask you to confirm the payment (3-D Secure)." },
  ];

  return (
    <section aria-labelledby="secure-payments-heading" className="bg-white py-10 md:py-14">
      <div className="mx-auto max-w-300 px-6">
        <div className="grid gap-6 rounded-3xl bg-ibd-cream p-6 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-10 md:p-10">
          <div>
            <p className="font-body mb-2 text-xs font-bold uppercase tracking-[0.18em] text-ibd-navy/70">
              Secure payments
            </p>
            <h2
              id="secure-payments-heading"
              className="font-heading mb-3 text-2xl leading-tight text-ibd-dark md:text-3xl"
            >
              Pay online, safely
            </h2>
            <p className="font-body mb-4 max-w-prose text-sm leading-relaxed text-gray-700 md:text-base">
              Pay by {methods.map((m) => m.phrase).join(" or ")} through{" "}
              <strong className="text-ibd-dark">XPay by PostEX</strong>, a PCI-DSS certified payment
              gateway in Pakistan. Prefer cash? Cash on delivery and bank transfer are always
              available.
            </p>
            <ul className="mb-5 flex flex-wrap gap-2" aria-label="Online payment methods">
              {methods.map((m) => (
                <li
                  key={m.value}
                  title={m.hint}
                  className="font-body rounded-full border border-ibd-navy/15 bg-white px-4 py-2 text-sm font-semibold text-ibd-navy"
                >
                  {m.label}
                </li>
              ))}
            </ul>
            <Link
              href="/faq"
              className="font-body inline-flex min-h-11 items-center text-sm font-semibold text-ibd-navy underline underline-offset-4 hover:text-ibd-dark"
            >
              How payment works
            </Link>
          </div>

          <ul className="space-y-3">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 rounded-2xl bg-white p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ibd-cream text-ibd-navy">
                  <Icon className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
                </span>
                <span className="font-body pt-2 text-sm font-semibold leading-snug text-ibd-dark">
                  {text}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
