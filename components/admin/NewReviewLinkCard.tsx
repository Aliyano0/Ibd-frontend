"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { reviewLinkMessage } from "@/lib/reviewLinks";
import { customerWhatsAppUrl } from "@/lib/whatsapp";
import type { NewReviewLink } from "@/types/api";

/**
 * A link that was just made (spec 074 §3). A second press, on a real link, opens WhatsApp: phones block a window that
 * opens by itself after waiting for the server. The link is kept nowhere else, so this is the only time it is shown.
 */
export default function NewReviewLinkCard({
  link,
  phone,
  about,
}: {
  link: NewReviewLink;
  /** Empty when the customer's number is not known: only "Copy" is offered */
  phone: string;
  about: "order" | "purchase";
}) {
  const heading = useRef<HTMLParagraphElement>(null);
  const { copied, copy } = useCopyToClipboard();

  // The button that was pressed is gone: take the focus to the result, which also reads it out
  useEffect(() => {
    heading.current?.focus();
  }, [link.url]);

  const button =
    "inline-flex min-h-11 flex-1 items-center justify-center rounded-xl px-4 py-2 font-body text-sm font-bold transition-colors";

  return (
    <div className="space-y-3 rounded-xl border border-green-200 bg-green-50 p-4">
      <p
        ref={heading}
        tabIndex={-1}
        className="font-body text-sm font-bold text-green-800 focus:outline-none"
      >
        The review link is ready{link.customerName ? ` for ${link.customerName}` : ""}.
      </p>
      <p className="break-all rounded-lg border border-green-200 bg-white p-3 font-body text-xs text-gray-700">
        {link.url}
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        {phone && (
          <a
            href={customerWhatsAppUrl(phone, reviewLinkMessage(link, about))}
            target="_blank"
            rel="noopener noreferrer"
            className={`${button} bg-green-700 text-white hover:bg-green-800`}
          >
            Open WhatsApp
          </a>
        )}
        <button
          type="button"
          onClick={() =>
            void copy(link.url, { onError: () => toast.error("Could not copy the link") })
          }
          className={`${button} border border-gray-300 bg-white text-ibd-dark hover:bg-gray-50`}
        >
          {copied ? "Copied!" : "Copy link"}
        </button>
      </div>
      <p className="font-body text-xs text-green-900">
        Send it now: for safety the link is shown only this once.
      </p>
    </div>
  );
}
