import Link from "next/link";
import type { ReactNode } from "react";

/**
 * The frame of a legal page (spec 058 F4): title bar with the update date, the contents list on wide screens,
 * the white card that holds the sections, and the closing note with its links. Privacy Policy and Terms and
 * Conditions both use it; each page keeps only its own wording. A server component: nothing is sent to the browser.
 */

export interface LegalContentsItem {
  /** The `id` of the `Section` this entry jumps to */
  id: string;
  label: string;
}

export interface LegalFooterLink {
  href: string;
  label: string;
  /** Gives the link the larger touch area (`tap-link`) */
  tapLink?: boolean;
  /** Smaller text */
  small?: boolean;
}

interface LegalPageProps {
  title: string;
  /** Shown under the title and again in the closing note, e.g. "July 25, 2026" */
  lastUpdated: string;
  contents: LegalContentsItem[];
  /** The sentence above the date in the closing note */
  acknowledgement: string;
  /** Space between the last section and the closing note */
  footerGap: "tight" | "loose";
  footerLinks: LegalFooterLink[];
  /** The `Section`s of the page */
  children: ReactNode;
}

const FOOTER_GAP = { tight: "mt-8", loose: "mt-12" } as const;

export function LegalPage({
  title,
  lastUpdated,
  contents,
  acknowledgement,
  footerGap,
  footerLinks,
  children,
}: LegalPageProps) {
  return (
    <div className="min-h-screen bg-ibd-cream">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-300 mx-auto px-6 py-8 md:py-10">
          <h1 className="font-heading text-3xl md:text-4xl text-ibd-dark">{title}</h1>
          <p className="mt-2 text-sm text-gray-600">
            Last Updated: <span className="font-medium">{lastUpdated}</span>
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-300 mx-auto px-6 py-8 lg:py-12">
        <div className="lg:grid lg:grid-cols-12 lg:gap-8">
          {/* Sidebar Navigation - Desktop */}
          <aside className="hidden lg:block lg:col-span-3">
            <nav className="sticky top-8 space-y-1">
              {contents.map((item) => (
                <NavLink key={item.id} href={`#${item.id}`}>
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </aside>

          {/* Main Content Area */}
          <div className="lg:col-span-9">
            <div className="bg-white rounded-3xl shadow-sm p-6 md:p-8 lg:p-10 space-y-10">
              {children}

              {/* Footer Note */}
              <div className={`${FOOTER_GAP[footerGap]} pt-8 border-t border-gray-200`}>
                <p className="text-sm text-gray-600 text-center">{acknowledgement}</p>
                <p className="text-sm text-gray-600 text-center mt-2">
                  Last Updated: {lastUpdated}
                </p>
                <div className="mt-6 text-center space-x-6">
                  {footerLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`${link.tapLink ? "tap-link " : ""}text-primary hover:text-primary-dark font-medium transition-colors${link.small ? " text-sm" : ""}`}
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Navigation Link Component
function NavLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className="block px-3 py-2 text-sm font-medium text-gray-700 hover:text-ibd-navy hover:bg-white rounded-md transition-colors"
    >
      {children}
    </a>
  );
}

// Section Component
export function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-8">
      <h2 className="font-heading text-2xl md:text-3xl text-ibd-dark mb-4">{title}</h2>
      <div className="space-y-4 text-gray-700 leading-relaxed">{children}</div>
    </section>
  );
}

// Subsection Component
export function Subsection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-6">
      <h3 className="text-lg md:text-xl font-semibold text-gray-800 mb-3">{title}</h3>
      <div className="space-y-3 text-gray-700 leading-relaxed">{children}</div>
    </div>
  );
}

// Contact Info Component
export function ContactInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col sm:flex-row sm:gap-2">
      <span className="font-semibold text-gray-900 min-w-35">{label}:</span>
      <span className="text-gray-700">{value}</span>
    </div>
  );
}
