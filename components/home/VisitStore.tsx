import { Clock, MapPin, Navigation, Phone } from "lucide-react";
import { GOOGLE_REVIEWS } from "@/lib/googleReviews";
import { STORE } from "@/lib/business";

/**
 * Visit the store (spec 043). Address, hours, phone and a link to the Google Maps listing.
 * There is deliberately no embedded map: an iframe would need the Content-Security-Policy opened to
 * Google, and the listing link is what customers actually use to navigate.
 */
export default function VisitStore() {
  return (
    <section aria-labelledby="visit-heading" className="bg-ibd-light py-14 md:py-20">
      <div className="mx-auto grid max-w-300 items-stretch gap-6 px-6 lg:grid-cols-[minmax(0,480px)_1fr]">
        <div className="rounded-3xl bg-white p-6 shadow-sm md:p-8">
          <h2 id="visit-heading" className="font-heading mb-6 text-[1.7rem] leading-tight text-ibd-dark md:text-3xl">
            Visit the store
          </h2>
          <ul className="font-body mb-7 space-y-4 text-base text-gray-700">
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-ibd-navy" aria-hidden="true" />
              <address className="not-italic">
                {STORE.addressLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>
            </li>
            <li className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-ibd-navy" aria-hidden="true" />
              <span>
                {STORE.hours.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </span>
            </li>
            <li className="flex items-center gap-3">
              <Phone className="h-5 w-5 shrink-0 text-ibd-navy" aria-hidden="true" />
              <a href={`tel:${STORE.phoneTel}`} className="hover:text-ibd-navy hover:underline">
                {STORE.phoneDisplay}
              </a>
            </li>
          </ul>
          <a
            href={GOOGLE_REVIEWS.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary inline-flex min-h-11 items-center gap-2"
          >
            <Navigation className="h-4 w-4" aria-hidden="true" />
            Open in Google Maps
          </a>
        </div>

        <a
          href={GOOGLE_REVIEWS.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open Iqbal Book Depot on Google Maps"
          className="group relative hidden min-h-64 overflow-hidden rounded-3xl bg-ibd-navy lg:block"
        >
          <div aria-hidden="true" className="absolute inset-0">
            <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-white/5" />
            <div className="absolute -bottom-24 -left-16 h-96 w-96 rounded-full bg-white/5" />
            <div className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/5" />
          </div>
          <div className="relative flex h-full flex-col items-center justify-center gap-3 p-8 text-center text-white">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-ibd-navy shadow-lg transition-transform duration-300 group-hover:-translate-y-1">
              <MapPin className="h-8 w-8" aria-hidden="true" />
            </span>
            <p className="font-heading text-2xl">Landhi 6, Karachi</p>
            <p className="font-body text-sm text-white/80">Tap to see the shop on Google Maps</p>
          </div>
        </a>
      </div>
    </section>
  );
}
