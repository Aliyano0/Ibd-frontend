import Link from "next/link";
import { Award, RotateCcw, Truck, Wallet, type LucideIcon } from "lucide-react";
import { formatRs } from "@/lib/shipping";

interface TrustItem {
  icon: LucideIcon;
  title: string;
  sub: string;
  href?: string;
}

/**
 * Trust bar (spec 043 D11). All claims were confirmed by the owner. The free-delivery amount is
 * passed in from the active `standard` shipping method — when there is none, the claim is replaced
 * by the plain delivery line instead of inventing a number.
 */
export default function TrustBar({
  freeDeliveryThreshold,
  regionalDelivery = false,
}: {
  freeDeliveryThreshold: number | null;
  /** Delivery is priced by region (spec 060): the amount is Karachi's */
  regionalDelivery?: boolean;
}) {
  const items: TrustItem[] = [
    { icon: Wallet, title: "Cash on delivery", sub: "Pay when your order arrives" },
    {
      icon: RotateCcw,
      title: "3-day returns",
      sub: "For unused items in original packaging",
      href: "/terms-and-conditions#returns",
    },
    freeDeliveryThreshold
      ? {
          icon: Truck,
          title: regionalDelivery ? "Free delivery in Karachi" : "Free delivery",
          sub: `On orders over ${formatRs(freeDeliveryThreshold)}`,
        }
      : { icon: Truck, title: "Nationwide delivery", sub: "All over Pakistan" },
    { icon: Award, title: "Since 1975", sub: "Landhi 6, Karachi" },
  ];

  return (
    <section aria-label="Why shop with us" className="bg-ibd-cream py-6 md:py-7">
      <ul className="mx-auto grid max-w-300 grid-cols-2 gap-x-4 gap-y-5 px-6 lg:grid-cols-4">
        {items.map(({ icon: Icon, title, sub, href }) => {
          const body = (
            <>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-ibd-navy md:h-11 md:w-11">
                <Icon className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="font-body block text-sm font-bold text-ibd-dark">{title}</span>
                <span className="font-body block text-[13px] leading-snug text-gray-600">
                  {sub}
                </span>
              </span>
            </>
          );
          return (
            <li key={title}>
              {href ? (
                <Link
                  href={href}
                  className="flex items-center gap-3 rounded-lg hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ibd-navy"
                >
                  {body}
                </Link>
              ) : (
                <div className="flex items-center gap-3">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
