"use client";

import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa";
import { whatsAppUrl } from "@/lib/whatsapp";

/**
 * Floating "chat on WhatsApp" button (spec 045 Phase 2).
 *
 * A compact 48 px round icon on every screen size — the old wide pill covered text and product
 * photos on desktop and titles on phones. Hidden where it would get in the way of the task:
 * checkout (payment forms) and the admin area.
 */
export default function WhatsAppFloat() {
  const pathname = usePathname();
  if (pathname.startsWith("/checkout") || pathname.startsWith("/admin")) return null;

  return (
    <a
      href={whatsAppUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp (opens in a new tab)"
      // On a product page the sticky Add to Cart bar sets `data-sticky-cta` on <body>; the icon lifts above it on phones.
      className="fixed bottom-4 right-4 [body[data-sticky-cta]_&]:max-md:bottom-24 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-ibd-whatsapp text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ibd-navy"
    >
      <FaWhatsapp className="h-6 w-6" aria-hidden="true" />
    </a>
  );
}
