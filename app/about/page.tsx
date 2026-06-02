import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About Us — IBD Stationery",
  description:
    "Learn about IBD — our story, our values, and the team behind every handmade notebook and stationery piece.",
};

const TEAM = [
  {
    name: "Ayesha Malik",
    role: "Founder & Creative Director",
    bio: "With a lifelong passion for paper and penmanship, Ayesha started IBD from her home studio in 2018. She personally oversees every product design.",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop&crop=face",
  },
  {
    name: "Bilal Raza",
    role: "Head of Production",
    bio: "Bilal brings 10 years of bookbinding craft to the team, ensuring every notebook that leaves the workshop meets IBD's quality standards.",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face",
  },
  {
    name: "Sara Ahmed",
    role: "Customer Experience Lead",
    bio: "Sara makes sure every IBD customer feels heard. From order queries to custom requests, she's your go-to person.",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop&crop=face",
  },
];

const VALUES = [
  {
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15M14.25 3.104c.251.023.501.05.75.082M19.8 15l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23-.607L5 14.5m14.8.5l-1.57.393M5 14.5l-1.57.393"/>
      </svg>
    ),
    title: "Handcrafted Quality",
    desc: "Every product is made by hand with carefully sourced materials — no mass production shortcuts.",
  },
  {
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1M4.22 4.22l.707.707m12.02 12.02l.707.707M1 12h2m18 0h2M4.22 19.78l.707-.707M18.95 5.05l.707-.707M12 6a6 6 0 100 12A6 6 0 0012 6z"/>
      </svg>
    ),
    title: "Sustainable Materials",
    desc: "We use eco-friendly, responsibly sourced paper and inks to keep our environmental footprint light.",
  },
  {
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"/>
      </svg>
    ),
    title: "Made with Love",
    desc: "Each item carries the care and attention of the person who made it — that human touch is what sets IBD apart.",
  },
  {
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z"/>
      </svg>
    ),
    title: "Community First",
    desc: "IBD supports local artisans and runs workshops to keep traditional bookbinding arts alive.",
  },
];

const STATS = [
  { value: "6+",   label: "Years of crafting" },
  { value: "12K+", label: "Happy customers" },
  { value: "200+", label: "Products" },
  { value: "4.9★", label: "Average rating" },
];

const CONTACT = [
  {
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"/>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"/>
      </svg>
    ),
    label: "Visit Us",
    value: "Shop 12, Craft Lane, Clifton\nKarachi, Sindh 75600",
  },
  {
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"/>
      </svg>
    ),
    label: "Email Us",
    value: "hello@ibdstationery.pk",
  },
  {
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"/>
      </svg>
    ),
    label: "Call Us",
    value: "+92 300 123 4567",
  },
  {
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"/>
      </svg>
    ),
    label: "Store Hours",
    value: "Mon – Sun: 10am – 10pm\nFriday: 12pm – 6pm",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white">

      {/* ── Hero Banner ── */}
      <div className="bg-ibd-navy py-14">
        <div className="max-w-300 mx-auto px-6">
          <nav className="flex items-center gap-2 text-white/60 font-jaldi text-xs mb-4">
            <Link href="/" className="hover:text-white transition-colors duration-200">Home</Link>
            <span>/</span>
            <span className="text-white">About Us</span>
          </nav>
          <h1 className="font-jacquesShadow text-white text-3xl md:text-5xl tracking-widest uppercase mb-3">
            About IBD
          </h1>
          <p className="font-jaldi text-white/70 text-base max-w-xl leading-relaxed">
            Handcrafted stationery made with intention. Every notebook, pen, and paper product carries the soul of its maker.
          </p>
        </div>
      </div>

      {/* ── Our Story ── */}
      <section className="max-w-300 mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <p className="font-jaldi text-xs uppercase tracking-widest text-ibd-navy mb-3 font-bold">Our Story</p>
            <h2 className="font-jacquesShadow text-ibd-dark text-2xl md:text-3xl uppercase tracking-wide mb-5">
              Born from a love of paper
            </h2>
            <div className="space-y-4 font-jaldi text-gray-600 text-base leading-relaxed">
              <p>
                IBD started in 2018 as a small home project — Ayesha Malik hand-stitching notebooks at her kitchen table for friends and family. What began as a hobby quickly turned into something bigger when word spread about the quality and care that went into each piece.
              </p>
              <p>
                Today IBD is a small but passionate team based in Karachi, crafting notebooks, journals, pens, and stationery for people who believe that the tools you write with matter. We still make everything by hand, still source our materials carefully, and still care deeply about every order.
              </p>
              <p>
                We believe in the quiet power of putting pen to paper — and we're here to make that experience as beautiful as possible.
              </p>
            </div>
            <Link
              href="/products"
              className="inline-block mt-7 font-jacques text-sm bg-ibd-navy text-white px-7 py-3 rounded-full tracking-wide hover:bg-ibd-dark transition-colors duration-200"
            >
              Shop Our Collection
            </Link>
          </div>

          {/* Image grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="relative aspect-3/4 rounded-2xl overflow-hidden">
              <Image
                src="https://images.unsplash.com/photo-1455390582262-044cdead277a?w=400&h=500&fit=crop"
                alt="Writing in a notebook"
                fill
                className="object-cover"
                sizes="(max-width: 768px) 50vw, 25vw"
              />
            </div>
            <div className="relative aspect-3/4 rounded-2xl overflow-hidden mt-6">
              <Image
                src="https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=400&h=500&fit=crop"
                alt="Stationery flatlay"
                fill
                className="object-cover"
                sizes="(max-width: 768px) 50vw, 25vw"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="bg-ibd-navy py-12">
        <div className="max-w-300 mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {STATS.map((s) => (
              <div key={s.label}>
                <p className="font-jacquesShadow text-white text-3xl md:text-4xl mb-1">{s.value}</p>
                <p className="font-jaldi text-white/60 text-sm uppercase tracking-widest">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Our Values ── */}
      <section className="bg-ibd-cream py-16">
        <div className="max-w-300 mx-auto px-6">
          <div className="text-center mb-10">
            <p className="font-jaldi text-xs uppercase tracking-widest text-ibd-navy mb-2 font-bold">What We Stand For</p>
            <h2 className="font-jacquesShadow text-ibd-dark text-2xl md:text-3xl uppercase tracking-wide">
              Our Values
            </h2>
            <div className="w-14 h-0.5 bg-ibd-navy mx-auto mt-3 rounded-full" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((v) => (
              <div
                key={v.title}
                className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="w-12 h-12 rounded-xl bg-ibd-navy/10 text-ibd-navy flex items-center justify-center mb-4">
                  {v.icon}
                </div>
                <h3 className="font-jaldi font-bold text-ibd-dark text-base mb-2">{v.title}</h3>
                <p className="font-jaldi text-gray-500 text-sm leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Team ── */}
      <section className="max-w-300 mx-auto px-6 py-16">
        <div className="text-center mb-10">
          <p className="font-jaldi text-xs uppercase tracking-widest text-ibd-navy mb-2 font-bold">The People Behind IBD</p>
          <h2 className="font-jacquesShadow text-ibd-dark text-2xl md:text-3xl uppercase tracking-wide">
            Meet the Team
          </h2>
          <div className="w-14 h-0.5 bg-ibd-navy mx-auto mt-3 rounded-full" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 max-w-3xl mx-auto">
          {TEAM.map((member) => (
            <div key={member.name} className="text-center">
              <div className="relative w-24 h-24 rounded-full overflow-hidden mx-auto mb-4 ring-4 ring-ibd-navy/10">
                <Image
                  src={member.avatar}
                  alt={member.name}
                  fill
                  className="object-cover"
                  sizes="96px"
                />
              </div>
              <h3 className="font-jaldi font-bold text-ibd-dark text-base">{member.name}</h3>
              <p className="font-jaldi text-ibd-navy text-xs uppercase tracking-widest mb-2">{member.role}</p>
              <p className="font-jaldi text-gray-500 text-sm leading-relaxed">{member.bio}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Contact ── */}
      <section className="bg-ibd-cream py-16">
        <div className="max-w-300 mx-auto px-6">
          <div className="text-center mb-10">
            <p className="font-jaldi text-xs uppercase tracking-widest text-ibd-navy mb-2 font-bold">Get in Touch</p>
            <h2 className="font-jacquesShadow text-ibd-dark text-2xl md:text-3xl uppercase tracking-wide">
              Contact Us
            </h2>
            <div className="w-14 h-0.5 bg-ibd-navy mx-auto mt-3 rounded-full" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
            {CONTACT.map((c) => (
              <div
                key={c.label}
                className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm text-center hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="w-11 h-11 rounded-xl bg-ibd-navy/10 text-ibd-navy flex items-center justify-center mx-auto mb-3">
                  {c.icon}
                </div>
                <p className="font-jaldi font-bold text-ibd-dark text-sm mb-1">{c.label}</p>
                <p className="font-jaldi text-gray-500 text-sm leading-relaxed whitespace-pre-line">{c.value}</p>
              </div>
            ))}
          </div>

          {/* CTA */}
          <div className="bg-ibd-navy rounded-2xl p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="font-jacquesShadow text-white text-xl md:text-2xl uppercase tracking-wide mb-1">
                Have a custom order in mind?
              </h3>
              <p className="font-jaldi text-white/70 text-sm">
                We love working on bespoke notebooks, gift sets, and bulk stationery orders. Let's talk.
              </p>
            </div>
            <Link
              href="mailto:hello@ibdstationery.pk"
              className="shrink-0 font-jacques text-sm bg-white text-ibd-navy px-7 py-3 rounded-full tracking-wide hover:bg-ibd-cream transition-colors duration-200 whitespace-nowrap"
            >
              Send us a message
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}