import Image from "next/image";
import { ExternalLink, Star } from "lucide-react";
import { GOOGLE_REVIEWS } from "@/lib/googleReviews";

/**
 * Testimonials (spec 043 D9): four Google Maps review screenshots supplied by the owner, hosted on
 * Cloudinary. No Places API. Images are shown at their natural width — scaling them down would
 * shrink their text — so they sit 2 × 2 on desktop and swipe one-by-one on phones.
 * Re-capture them now and then: the "x months ago" line inside each image goes stale.
 */
const BASE = "https://res.cloudinary.com/dcfbribvg/image/upload";

const REVIEWS = [
  {
    src: `${BASE}/v1791595904/map-review-1_vtfujc.png`,
    width: 390,
    height: 155,
    name: "Khizar Jan",
    text: "you get every stationery items in one shop with wholesale rate",
  },
  {
    src: `${BASE}/v1791595904/map-review-2_yprybq.png`,
    width: 380,
    height: 149,
    name: "Bahauelddin Sarwar",
    text: "The best wholesale shop for books and stationery items in Landhi.",
  },
  {
    src: `${BASE}/v1791595904/map-review-3_o0sqn1.png`,
    width: 382,
    height: 245,
    name: "khizar abbasi",
    text: "Iqbal Book Depot is very Good Hole sale Shop and All counter staff is well mannered, discipline and Honest. Also Owner of this shop very nice person. They also sale School,College,and university's books very economical prices . I have very good experience to buy stationers from here.",
  },
  {
    src: `${BASE}/v1791595905/map-review-4_mz4zv1.png`,
    width: 379,
    height: 225,
    name: "Kamran Ahmed",
    text: "They are having all types of stationery ,copies, books for school,college and offices . This book shop is working since 90s and covered all LANDHI and korangi areas big stationery suppliers with quality good and trained staff help the people for buy with reasonable cost.",
  },
] as const;

export default function Testimonials() {
  return (
    <section aria-labelledby="testimonials-heading" className="bg-ibd-cream py-14 md:py-20">
      <div className="mx-auto grid max-w-300 gap-8 px-6 lg:grid-cols-[minmax(0,300px)_1fr] lg:gap-12">
        <div className="lg:pt-4">
          <p className="font-body mb-3 text-xs font-bold uppercase tracking-[0.18em] text-ibd-navy">
            What customers say
          </p>
          <h2
            id="testimonials-heading"
            className="font-heading mb-4 text-[1.7rem] leading-tight text-ibd-dark md:text-4xl"
          >
            Loved on Google Maps
          </h2>
          <p className="font-body mb-6 flex items-center gap-2 text-base text-gray-700">
            <Star className="h-5 w-5 fill-amber-500 text-amber-500" aria-hidden="true" />
            <span>
              <strong className="font-bold text-ibd-dark">{GOOGLE_REVIEWS.rating}</strong> from{" "}
              {GOOGLE_REVIEWS.count} Google reviews
            </span>
          </p>
          <a
            href={GOOGLE_REVIEWS.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-body inline-flex min-h-11 items-center gap-2 rounded-full border border-ibd-dark px-5 text-sm font-semibold text-ibd-dark transition hover:bg-ibd-dark hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ibd-navy"
          >
            See all reviews on Google Maps
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <ul className="category-scroll -mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 sm:mx-0 sm:block sm:columns-2 sm:gap-5 sm:overflow-visible sm:px-0">
          {REVIEWS.map((r) => (
            <li
              key={r.name}
              className="w-[88%] max-w-97.5 shrink-0 snap-center self-start sm:mb-5 sm:w-full sm:break-inside-avoid"
            >
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <Image
                  src={r.src}
                  alt={`5-star Google review by ${r.name}: "${r.text}"`}
                  width={r.width}
                  height={r.height}
                  sizes="(min-width: 640px) 390px, 88vw"
                  className="h-auto w-full"
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
