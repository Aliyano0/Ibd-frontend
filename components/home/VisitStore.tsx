import { Clock, MapPin, Navigation, Phone } from "lucide-react";
import { GOOGLE_REVIEWS } from "@/lib/googleReviews";
import { STORE } from "@/lib/business";

/**
 * Visit the store (spec 043). Address, hours, phone, a link to the Google Maps listing and, on the
 * right, the embedded map. The embed is allowed by `frame-src` in `lib/csp.ts`; the button stays
 * as the way to get directions in the Maps app.
 */
export default function VisitStore() {
  return (
    <section aria-labelledby="visit-heading" className="bg-ibd-light py-14 md:py-20">
      <div className="mx-auto grid max-w-300 items-stretch gap-6 px-6 lg:grid-cols-[minmax(0,480px)_1fr]">
        <div className="rounded-3xl bg-white p-6 shadow-sm md:p-8">
          <h2
            id="visit-heading"
            className="font-heading mb-6 text-[1.7rem] leading-tight text-ibd-dark md:text-3xl"
          >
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

        {/* The map fills the right column on desktop and sits under the details on phones/tablets. */}
        <div className="relative min-h-80 overflow-hidden rounded-3xl bg-white shadow-sm lg:min-h-0">
          <iframe
            src={STORE.mapEmbedUrl}
            title="Map showing the location of Iqbal Book Depot, Landhi, Karachi"
            className="absolute inset-0 h-full w-full border-0"
            loading="lazy"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      </div>
    </section>
  );
}
