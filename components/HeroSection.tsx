import Image from "next/image";
import Link from "next/link";
import HeroPen from "./HeroPen";

const HERO_BG =
  "/homepage/hero-section-image.jpg";

export default function HeroSection() {
  return (
    <section className="relative w-full min-h-105 flex items-center overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 z-0">
        <Image
          src={HERO_BG}
          alt="Stationery background"
          fill
          priority
          loading="eager"
          className="object-cover -scale-x-100 opacity-[0.72]"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-linear-to-r from-white/20 to-ibd-dark/40" />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-300 mx-auto px-6 py-16 w-full flex items-center justify-between gap-10">
        {/* Text Card */}
        <div
          className="bg-[rgba(245,245,240,0.92)]  rounded-lg p-10 max-w-105 shrink-0"
          style={{
            transform: "rotate(-1.5deg)",
            boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
          }}
        >
          <p className="font-jacques text-[0.7rem] tracking-[3px] text-ibd-navy mb-3 uppercase">
            New Arrivals 2024
          </p>
          <h1
            className="font-italianno text-ibd-dark mb-7 font-normal leading-[1.3]"
            style={{ fontSize: "clamp(1.8rem, 4vw, 2.6rem)" }}
          >
            Handmade Notebooks &amp; Every Tool You Need to Bring Ideas to
            Life.
          </h1>
          <div className="flex gap-3 mt-6 flex-wrap">
            <Link href="#featured" className="btn-primary">
              Shop Now
            </Link>
            <Link href="#categories" className="btn-secondary">
              Browse Categories
            </Link>
          </div>
          {/* Floating Pen — hidden on mobile */}
          <HeroPen/>
        </div>

        {/* Floating Pen — hidden on mobile
        <div className="hidden md:flex flex-1 items-center justify-end max-w-85">
          <Image
            src={HERO_PEN}
            alt="Featured pen"
            width={320}
            height={220}
            className="object-contain hero-pen-float"
            style={{ filter: "drop-shadow(0 12px 32px rgba(0,0,0,0.22))" }}
            priority
          />
        </div> */}
      </div>
    </section>
  );
}