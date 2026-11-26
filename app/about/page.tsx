import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import LocalBusinessSchema from "@/components/structured-data/LocalBusinessSchema";
import BreadcrumbSchema from "@/components/structured-data/BreadcrumbSchema";
import { GOOGLE_REVIEWS } from "@/lib/googleReviews";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

export const metadata: Metadata = {
  title: "About Us — Our Story & Values",
  description:
    "Learn about Iqbal Book Depot (IBD) — trusted since 1975, serving Karachi for 51 years. Now online with premium stationery, notebooks, and office supplies. Quality products, decades of trust.",
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: "About Iqbal Book Depot — Our Story & Values",
    description:
      "Learn about IBD — our story, values, and the passionate team behind every handmade stationery piece.",
    url: "https://iqbalbookdepot.com/about",
  },
};

const TEAM = [
  {
    name: "Iqbal",
    role: "Founder & Owner",
    bio: "Founded Iqbal Book Depot in 1975, Iqbal has dedicated over five decades to serving the Landhi community with quality stationery and office supplies.",
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face",
  },
  {
    name: "Muhammad Ali",
    role: "Store Manager",
    bio: "With 15 years at IBD, Ali ensures every customer receives personalized service and expert product recommendations.",
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face",
  },
  {
    name: "Fatima Khan",
    role: "Customer Service Lead",
    bio: "Fatima handles all customer inquiries and orders, ensuring a smooth shopping experience both in-store and online.",
    avatar:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop&crop=face",
  },
];

const VALUES = [
  {
    icon: (
      <svg
        className="w-6 h-6"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
    title: "51 Years of Trust",
    desc: "Since 1975, we've been the reliable source for quality stationery in Landhi 6, serving generations of students and professionals.",
  },
  {
    icon: (
      <svg
        className="w-6 h-6"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
        />
      </svg>
    ),
    title: "Quality Products",
    desc: "We carefully select every item in our store, from premium notebooks to professional office supplies, ensuring only the best for our customers.",
  },
  {
    icon: (
      <svg
        className="w-6 h-6"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
        />
      </svg>
    ),
    title: "Customer First",
    desc: "Every customer is family to us. Our personalized service and expert advice have built lasting relationships across generations.",
  },
  {
    icon: (
      <svg
        className="w-6 h-6"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12.75 3.03v.568c0 .334.148.65.405.864l1.068.89c.442.369.535 1.01.216 1.49l-.51.766a2.25 2.25 0 01-1.161.886l-.143.048a1.107 1.107 0 00-.57 1.664c.369.555.169 1.307-.427 1.605L9 13.125l.423 1.059a.956.956 0 01-1.652.928l-.679-.906a1.125 1.125 0 00-1.906.172L4.5 15.75l-.612.153M12.75 3.031a9 9 0 00-8.862 12.872M12.75 3.031a9 9 0 016.69 14.036m0 0l-.177-.529A2.25 2.25 0 0017.128 15H16.5l-.324-.324a1.453 1.453 0 00-2.328.377l-.036.073a1.586 1.586 0 01-.982.816l-.99.282c-.55.157-.894.702-.8 1.267l.073.438c.08.474.49.821.97.821.846 0 1.598.542 1.865 1.345l.215.643m5.276-3.67a9.012 9.012 0 01-5.276 3.67m0 0a9 9 0 01-10.275-4.835M15.75 9c0 .896-.393 1.7-1.016 2.25"
        />
      </svg>
    ),
    title: "Community Rooted",
    desc: "Proud to be part of the Landhi 6 community, we support local schools, businesses, and families with their stationery needs.",
  },
];

// Only claims the owner can prove (spec 043 H-17): the shop's age and its real Google Maps rating.
const STATS = [
  { value: "51+", label: "Years of trust" },
  { value: `${GOOGLE_REVIEWS.rating}★`, label: "Google rating" },
  { value: String(GOOGLE_REVIEWS.count), label: "Google reviews" },
];

const CONTACT = [
  {
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
        />
      </svg>
    ),
    label: "Visit Us",
    value:
      "QTR 43/1 4/D Landhi No.6, AlamghirMarket, Karachi, Landhi Rd, Sector 36 C Landhi Town, Karachi, Pakistan  (On Google Maps)",
  },
  {
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
        />
      </svg>
    ),
    label: "Email Us",
    value: "info@iqbalbookdepot.com",
  },
  {
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
        />
      </svg>
    ),
    label: "Call Us",
    value: `+92 333 2359864`,
  },
  {
    icon: (
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
    label: "Store Hours",
    value: "Mon – Sun: 10am – 10pm\nFriday: 12pm – 6pm",
  },
];

export default function AboutPage() {
  const breadcrumbs = [
    { name: "Home", url: "https://iqbalbookdepot.com" },
    { name: "About Us", url: "https://iqbalbookdepot.com/about" },
  ];

  return (
    <>
      <LocalBusinessSchema />
      <BreadcrumbSchema items={breadcrumbs} />
      <div className="min-h-screen bg-white">
        {/* ── Hero Banner ── */}
        <div className="bg-ibd-navy py-14">
          <div className="max-w-300 mx-auto px-6">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 [&_a]:tap-link text-white/60 font-body text-xs mb-4"
            >
              <Link href="/" className="hover:text-white transition-colors duration-200">
                Home
              </Link>
              <span>/</span>
              <span className="text-white">About Us</span>
            </nav>
            <h1 className="font-heading text-white text-3xl md:text-5xl mb-3">About IBD</h1>
            <p className="font-body text-white/70 text-base max-w-xl leading-relaxed">
              Trusted since 1975. Over 51 years of quality stationery, now available online. Serving
              generations with premium notebooks, pens, and office supplies.
            </p>
          </div>
        </div>

        {/* ── Our Story ── */}
        <section className="max-w-300 mx-auto px-6 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <p className="font-body text-xs uppercase tracking-widest text-ibd-navy mb-3 font-bold">
                Our Story
              </p>
              <h2 className="font-heading text-ibd-dark text-2xl md:text-3xl mb-5">
                51 Years Serving Karachi
              </h2>
              <div className="space-y-4 font-body text-gray-600 text-base leading-relaxed">
                <p>
                  Iqbal Book Depot began its journey in 1975 in Landhi 6, Karachi, as a trusted
                  neighborhood stationery shop. For over five decades, we've been the go-to
                  destination for quality notebooks, pens, and office supplies for students,
                  professionals, and businesses across the community.
                </p>
                <p>
                  What started as a single shop has grown through word-of-mouth and a commitment to
                  quality that spans 51 years. Now, we're stepping into the digital age, bringing
                  our carefully curated collection of stationery and office supplies online — making
                  it easier for customers across Pakistan to access the same trusted products that
                  generations have relied on.
                </p>
                <p>
                  From handmade notebooks to premium writing instruments, every product we offer
                  reflects our decades of experience in understanding what makes quality stationery.
                  We believe in the power of putting pen to paper, and we're here to provide the
                  tools that make that experience special.
                </p>
              </div>
              <Link
                href="/products"
                className="inline-block mt-7 font-body text-sm bg-ibd-navy text-white px-7 py-3 rounded-full tracking-wide hover:bg-ibd-dark transition-colors duration-200"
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
                  loading="eager"
                  className="object-cover"
                  sizes="(max-width: 768px) 50vw, 25vw"
                />
              </div>
              <div className="relative aspect-3/4 rounded-2xl overflow-hidden mt-6">
                <Image
                  src="https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=400&h=500&fit=crop"
                  alt="Stationery flatlay"
                  fill
                  loading="eager"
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
            <div className="grid grid-cols-3 gap-4 md:gap-8 text-center max-w-3xl mx-auto">
              {STATS.map((s) => (
                <div key={s.label}>
                  <p className="font-heading text-white text-3xl md:text-4xl mb-1">{s.value}</p>
                  <p className="font-body text-white/60 text-sm uppercase tracking-widest">
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Our Values ── */}
        <section className="bg-ibd-cream py-16">
          <div className="max-w-300 mx-auto px-6">
            <div className="text-center mb-10">
              <p className="font-body text-xs uppercase tracking-widest text-ibd-navy mb-2 font-bold">
                What We Stand For
              </p>
              <h2 className="font-heading text-ibd-dark text-2xl md:text-3xl">Our Values</h2>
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
                  <h3 className="font-body font-bold text-ibd-dark text-base mb-2">{v.title}</h3>
                  <p className="font-body text-gray-500 text-sm leading-relaxed">{v.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        {/* ── Secure Payments ── */}
        <section className="max-w-300 mx-auto px-6 py-16">
          <div className="text-center mb-10">
            <p className="font-body text-xs uppercase tracking-widest text-ibd-navy mb-2 font-bold">
              Shop With Confidence
            </p>
            <h2 className="font-heading text-ibd-dark text-2xl md:text-3xl">
              Secure Online Payments
            </h2>
            <div className="w-14 h-0.5 bg-ibd-navy mx-auto mt-3 rounded-full" />
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 max-w-4xl mx-auto">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 shrink-0 rounded-xl bg-ibd-navy/10 text-ibd-navy flex items-center justify-center">
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
                  />
                </svg>
              </div>
              <div className="font-body text-gray-600 text-sm leading-relaxed space-y-3">
                <p>
                  Online payments are processed by{" "}
                  <strong className="text-ibd-dark">XPay by PostEX</strong>, a PCI-DSS certified
                  payment gateway operating in Pakistan and used by many of the country's leading
                  online brands — with tokenization, 3-D Secure authentication and XShield fraud
                  protection built in.
                </p>
                <p>
                  <strong className="text-ibd-dark">Your card details never reach us.</strong> Card
                  and wallet fields are served by XPay directly into our checkout inside its own
                  secure frame, so what you type is sent straight to the gateway. We never receive,
                  process or store your card number, expiry date or CVV — our records hold only the
                  payment result and its transaction reference, which is also all we need to refund
                  you.
                </p>
                <p className="text-xs text-gray-500">
                  Read the details in our{" "}
                  <Link href="/terms-and-conditions#orders" className="text-ibd-navy underline">
                    Terms &amp; Conditions (Section 5)
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy-policy#information-we-collect"
                    className="text-ibd-navy underline"
                  >
                    Privacy Policy (Section 2)
                  </Link>
                  . We will never ask for your card details or OTP by phone, email or WhatsApp.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Team ── */}
        {/* <section className="max-w-300 mx-auto px-6 py-16">
        <div className="text-center mb-10">
          <p className="font-body text-xs uppercase tracking-widest text-ibd-navy mb-2 font-bold">The People Behind IBD</p>
          <h2 className="font-heading text-ibd-dark text-2xl md:text-3xl">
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
              <h3 className="font-body font-bold text-ibd-dark text-base">{member.name}</h3>
              <p className="font-body text-ibd-navy text-xs uppercase tracking-widest mb-2">{member.role}</p>
              <p className="font-body text-gray-500 text-sm leading-relaxed">{member.bio}</p>
            </div>
          ))}
        </div>
      </section> */}

        {/* ── Contact ── */}
        <section className="bg-ibd-cream py-16">
          <div className="max-w-300 mx-auto px-6">
            <div className="text-center mb-10">
              <p className="font-body text-xs uppercase tracking-widest text-ibd-navy mb-2 font-bold">
                Get in Touch
              </p>
              <h2 className="font-heading text-ibd-dark text-2xl md:text-3xl">Contact Us</h2>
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
                  <p className="font-body font-bold text-ibd-dark text-sm mb-1">{c.label}</p>
                  <p className="font-body text-gray-500 text-sm leading-relaxed whitespace-pre-line">
                    {c.value}
                  </p>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="bg-ibd-navy rounded-2xl p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <h3 className="font-heading text-white text-xl md:text-2xl mb-1">
                  Have a custom order in mind?
                </h3>
                <p className="font-body text-white/70 text-sm">
                  We love working on bespoke notebooks, gift sets, and bulk stationery orders. Let's
                  talk.
                </p>
              </div>
              <Link
                href="mailto:info@iqbalbookdepot.com"
                className="shrink-0 font-body text-sm bg-white text-ibd-navy px-7 py-3 rounded-full tracking-wide hover:bg-ibd-cream transition-colors duration-200 whitespace-nowrap"
              >
                Send us a message
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
