import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { STORE, yearsInBusiness } from "@/lib/business";

/**
 * Heritage story (spec 043 D8). Shown near the bottom, before the testimonials.
 * Until real shop photos exist the left panel is a typographic "1975" mark — a finished design in
 * its own right, not an empty box. Pass `photo` to swap it for a real image later.
 */
export default function HeritageSection({ photo }: { photo?: { src: string; alt: string } }) {
  const years = yearsInBusiness();

  return (
    <section aria-labelledby="heritage-heading" className="bg-ibd-cream py-14 md:py-20">
      <div className="mx-auto grid max-w-300 items-center gap-10 px-6 md:grid-cols-2 md:gap-16">
        <div className="relative aspect-4/3 overflow-hidden rounded-3xl bg-ibd-navy">
          {photo ? (
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 flex flex-col items-center justify-center text-white"
            >
              <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/5" />
              <div className="absolute -bottom-20 -left-10 h-72 w-72 rounded-full bg-white/5" />
              <p className="font-body relative mb-1 text-xs font-bold uppercase tracking-[0.3em] text-ibd-light/70">
                Since
              </p>
              <p className="font-heading relative text-7xl leading-none sm:text-8xl">
                {STORE.foundedYear}
              </p>
              <p className="font-body relative mt-3 text-sm text-white/80">Landhi 6, Karachi</p>
            </div>
          )}
        </div>

        <div>
          <p className="font-body mb-3 text-xs font-bold uppercase tracking-[0.18em] text-ibd-navy">
            Since {STORE.foundedYear}
          </p>
          <h2
            id="heritage-heading"
            className="font-heading mb-4 text-[1.7rem] leading-tight text-ibd-dark md:text-4xl"
          >
            {years} years of Landhi&rsquo;s stationery counter
          </h2>
          <p className="font-body mb-6 max-w-lg text-base leading-relaxed text-gray-600 md:text-lg">
            Iqbal Book Depot began in {STORE.foundedYear} in Landhi 6, Karachi, as a neighbourhood
            stationery shop. For over five decades it has been the place students, professionals and
            businesses come to for notebooks, pens and office supplies. Now the same shelves are
            online.
          </p>
          <Link
            href="/about"
            className="font-body inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ibd-navy hover:text-ibd-dark"
          >
            Read our story <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
