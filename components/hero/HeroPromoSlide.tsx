"use client";

import Image from "next/image";
import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";
import { whatsAppUrl } from "@/lib/whatsapp";
import { QUOTE_FORM_ENABLED, type PromoSlide } from "./slides";

/**
 * Promo slide (Bulk orders, School lists — spec 043 D4).
 * Phones: photo on top, copy below on navy. md+: photo fills the right half and fades into the
 * navy copy panel. WhatsApp is the primary action; the quote form is the quieter secondary one.
 */
export default function HeroPromoSlide({
  slide,
  active,
  first = false,
}: {
  slide: PromoSlide;
  active: boolean;
  /** The carousel's first slide: its photo is the page's largest paint, so it loads eagerly. */
  first?: boolean;
}) {
  const showQuote = QUOTE_FORM_ENABLED && Boolean(slide.quote);

  return (
    <div className="absolute inset-0 flex flex-col bg-ibd-navy-deep md:block">
      {/* Media */}
      <div className="relative h-[36%] shrink-0 overflow-hidden md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-1/2">
        {slide.image ? (
          <Image
            src={slide.image.src}
            alt={slide.image.alt}
            fill
            loading={first ? "eager" : undefined}
            fetchPriority={first ? "high" : undefined}
            sizes="(min-width: 768px) 50vw, 100vw"
            className={`object-cover ${
              slide.id === "shop-quality"
                ? "object-[30%_40%]"
                : slide.id === "school-lists"
                  ? "object-[70%_30%]"
                  : "object-center"
            }`}
          />
        ) : (
          <SchoolArtwork />
        )}
        {/* Fade the photo into the navy copy panel */}
        <div className="pointer-events-none absolute inset-0 hidden bg-linear-to-r from-ibd-navy-deep via-ibd-navy-deep/10 to-transparent md:block" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-ibd-navy-deep to-transparent md:hidden" />
      </div>

      {/* Copy */}
      <div className="relative z-10 flex flex-1 items-center pb-11 md:absolute md:inset-0 md:pb-0">
        <div className="mx-auto w-full max-w-300 px-6 md:px-8">
          <div
            className={`max-w-xl md:max-w-[52%] md:pl-10 lg:max-w-xl lg:pl-0 transition duration-700 ease-out motion-reduce:transition-none ${
              active ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
            }`}
          >
            <p className="font-body mb-2 text-xs font-bold uppercase tracking-[0.18em] text-ibd-light/80 md:mb-3">
              {slide.eyebrow}
            </p>
            <h2 className="font-heading mb-2 text-[1.6rem] leading-[1.15] text-white md:mb-4 md:text-4xl lg:text-5xl">
              {slide.title}
            </h2>
            <p className="font-body mb-4 max-w-md text-sm leading-relaxed text-white/85 md:mb-7 md:text-lg">
              {slide.body}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {slide.cta && (
                <Link
                  href={slide.cta.href}
                  className="font-body inline-flex items-center rounded-full bg-white px-5 py-3 text-sm font-semibold text-ibd-navy shadow-md transition hover:bg-ibd-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:px-6"
                >
                  {slide.cta.label}
                </Link>
              )}
              {slide.whatsappLabel && (
                <a
                  href={whatsAppUrl(slide.whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  // Phones: when the slide has its own primary button the WhatsApp one is dropped (the floating
                  // WhatsApp button is always on screen) — two stacked buttons collide with the slide dots.
                  className={`font-body items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:px-6 ${
                    slide.cta
                      ? "hidden border border-white/50 hover:bg-white/10 lg:inline-flex"
                      : "inline-flex bg-ibd-whatsapp shadow-md hover:brightness-110"
                  }`}
                >
                  <FaWhatsapp className="h-5 w-5 shrink-0" aria-hidden="true" />
                  {slide.whatsappLabel}
                </a>
              )}
              {showQuote && slide.quote && (
                <Link
                  href={slide.quote.href}
                  className="font-body inline-flex items-center rounded-full border border-white/50 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:px-6"
                >
                  {slide.quote.label}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Calm decorative panel used until a real school-supplies photo is added to the slide config. */
function SchoolArtwork() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-ibd-light via-ibd-cream to-ibd-light"
    >
      <div className="absolute h-[70%] aspect-square rounded-full bg-ibd-navy/5" />
      <div className="relative flex items-center gap-4 md:gap-6">
        <ArtCard className="h-14 w-14 -rotate-6 md:h-20 md:w-20">
          <path d="M12 7v14" />
          <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
        </ArtCard>
        <ArtCard className="h-20 w-20 md:h-28 md:w-28">
          <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
          <path d="M22 10v6" />
          <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
        </ArtCard>
        <ArtCard className="h-14 w-14 rotate-6 md:h-20 md:w-20">
          <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
          <path d="m15 5 4 4" />
        </ArtCard>
      </div>
    </div>
  );
}

function ArtCard({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <div
      className={`flex items-center justify-center rounded-2xl bg-white shadow-[0_8px_24px_rgba(45,52,115,0.12)] ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="#2d3473"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-1/2 w-1/2"
      >
        {children}
      </svg>
    </div>
  );
}
