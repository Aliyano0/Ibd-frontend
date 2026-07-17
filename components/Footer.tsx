import Link from "next/link";
import type { FooterColumn } from "@/types";
import { LocationIcon, MailIcon, FacebookIcon, TwitterIcon, InstagramIcon } from "@/components/SVGs";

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
  { label: "Facebook", Icon: FacebookIcon, hexColor: "#1877F2", link: "#" },
  { label: "Twitter", Icon: TwitterIcon, hexColor: "#1DA1F2", link: "#" },
  { label: "Instagram", Icon: InstagramIcon, hexColor: "#E1306C", link: "#" },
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
              <p className="text-sm text-gray-500 m-0">support@iqbalbookdepot.com</p>
            </div>

            <h4 className="font-bold text-base text-ibd-dark mb-3">
              Follow Us
            </h4>
            <div className="flex gap-2.5 flex-wrap">
              {SOCIAL_LINKS.map(({ label, Icon, link, hexColor }) => (
                <Link
                  key={label}
                  href={link}
                  aria-label={label}
                  className={`w-8.5 h-8.5 rounded-full bg-white border border-ibd-border flex items-center justify-center transition-all duration-200 hover:bg-[${hexColor}] hover:border-[${hexColor}] group shadow-[0_2px_6px_rgba(24,39,75,0.08)]`}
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

