import Link from "next/link";
import type { FooterColumn } from "@/types";

const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: "Product",
    links: [
      { label: "Home", href: "#" },
      { label: "A4 Papers", href: "#" },
      { label: "Web-design", href: "#" },
      { label: "Content", href: "#" },
      { label: "Integrations", href: "#" },
    ],
  },
  {
    title: "Use Cases",
    links: [
      { label: "Web-designers", href: "#" },
      { label: "Marketers", href: "#" },
      { label: "Small Business", href: "#" },
      { label: "Website Builder", href: "#" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Academy", href: "#" },
      { label: "Blog", href: "#" },
      { label: "Themes", href: "#" },
      { label: "Hosting", href: "#" },
      { label: "Developers", href: "#" },
      { label: "Support", href: "#" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Careers", href: "#" },
      { label: "FAQs", href: "#" },
      { label: "Teams", href: "#" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
];

const BOTTOM_LINKS = [
  { label: "Privacy Policy", href: "#" },
  { label: "Terms of Use", href: "#" },
  { label: "Sales and Refunds", href: "#" },
  { label: "Legal", href: "#" },
  { label: "Site Map", href: "#" },
];

const SOCIAL_LINKS = [
  { label: "Facebook", Icon: FacebookIcon },
  { label: "Twitter", Icon: TwitterIcon },
  { label: "Instagram", Icon: InstagramIcon },
  { label: "YouTube", Icon: YoutubeIcon },
];

export default function Footer() {
  return (
    <footer className="bg-[#fafafa] border-t border-ibd-border pt-16">
      <div className="max-w-300 mx-auto px-6">
        {/* Top Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-[repeat(4,1fr)_1.5fr] gap-8 pb-10">
          {/* Link columns */}
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <h4 className="font-bold text-base text-ibd-dark mb-4">
                {col.title}
              </h4>
              <ul className="list-none m-0 p-0 flex flex-col gap-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-gray-500 hover:text-ibd-navy transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Contact + Social */}
          <div className="col-span-2 lg:col-span-1">
            <h4 className="font-bold text-base text-ibd-dark mb-4">Contact</h4>

            <div className="flex items-start gap-2.5 mb-3.5">
              <LocationIcon />
              <p className="text-sm text-gray-500 leading-normal m-0">
                Landhi No.6, AlamghirMarket, Karachi. 
                <br/>
                Landhi Rd, Sector 36 C Landhi Town, Karachi, Pakistan.
              </p>
            </div>

            <div className="flex items-start gap-2.5 mb-5">
              <MailIcon />
              <p className="text-sm text-gray-500 m-0">support@ibd.com</p>
            </div>

            <h4 className="font-bold text-base text-ibd-dark mb-3">
              Follow Us
            </h4>
            <div className="flex gap-2.5 flex-wrap">
              {SOCIAL_LINKS.map(({ label, Icon }) => (
                <Link
                  key={label}
                  href="#"
                  aria-label={label}
                  className="w-8.5 h-8.5 rounded-full bg-white border border-ibd-border flex items-center justify-center transition-all duration-200 hover:bg-ibd-navy hover:border-ibd-navy group shadow-[0_2px_6px_rgba(24,39,75,0.08)]"
                >
                  <Icon />
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Divider */}
        <hr className="border-none border-t border-ibd-border" />

        {/* Bottom Bar */}
        <div className="flex flex-col items-center gap-3 py-5">
          <div className="flex gap-6 flex-wrap justify-center">
            {BOTTOM_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="text-[0.8rem] text-gray-500 hover:text-ibd-navy transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <p className="text-[0.8rem] text-gray-400 m-0">
            © {new Date().getFullYear()} IBD. All Rights Reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

/* ── Icon Components ── */

function LocationIcon() {
  return (
    <svg
      className="w-4.5 h-4.5 shrink-0 text-ibd-navy mt-0.5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg
      className="w-4.5 h-4.5 shrink-0 text-ibd-navy mt-0.5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg
      className="w-3.75 h-3.75 stroke-gray-500 group-hover:stroke-white transition-colors"
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function TwitterIcon() {
  return (
    <svg
      className="w-3.75 h-3.75 stroke-gray-500 group-hover:stroke-white transition-colors"
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg
      className="w-3.75 h-3.75 stroke-gray-500 group-hover:stroke-white transition-colors"
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function YoutubeIcon() {
  return (
    <svg
      className="w-3.75 h-3.75 stroke-gray-500 group-hover:stroke-white transition-colors"
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46a2.78 2.78 0 0 0-1.95 1.96A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58A2.78 2.78 0 0 0 3.41 19.6C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.95A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z" />
      <polygon points="9.75,15.02 15.5,12 9.75,8.98 9.75,15.02" />
    </svg>
  );
}