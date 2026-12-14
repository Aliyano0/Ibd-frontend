import { WHATSAPP_MESSAGES, whatsAppUrl } from "@/lib/whatsapp";

/** Owner's note (2026-12-14): couriers and payment options differ in rural areas, so ask before ordering. */
export default function RuralDeliveryNote({ className = "" }: { className?: string }) {
  return (
    <p className={className}>
      <strong>Rural area?</strong> Please{" "}
      <a
        href={whatsAppUrl(WHATSAPP_MESSAGES.ruralDelivery)}
        target="_blank"
        rel="noopener noreferrer"
        className="font-bold underline"
      >
        message us on WhatsApp
      </a>{" "}
      before ordering, to check delivery availability and payment options.
    </p>
  );
}
