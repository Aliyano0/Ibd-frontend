import { MapPin } from "lucide-react";
import { getShippingMethods } from "@/app/actions/shippingMethods";
import { formatRs, getFreeDeliveryThreshold } from "@/lib/shipping";

/**
 * Top strip (spec 043 Phase 6): where we deliver and when delivery is free. The free-delivery
 * amount comes from the `standard` shipping method, so it changes when the owner changes it;
 * when no method offers free delivery the clause simply disappears. Server-rendered and static,
 * so it does not animate in or shift the page.
 */
export default async function AnnouncementBanner() {
  let threshold: number | null = null;
  try {
    const res = await getShippingMethods();
    threshold = getFreeDeliveryThreshold(res.data?.shippingMethods);
  } catch {
    threshold = null;
  }

  return (
    <div className="bg-ibd-navy-deep px-4 py-2.5 text-center text-white">
      <p className="font-body m-0 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[13px] md:text-sm">
        <MapPin className="h-4 w-4 shrink-0 text-ibd-amber" aria-hidden="true" />
        <span className="font-semibold">Delivering in Karachi</span>
        {threshold !== null && (
          <>
            <span className="hidden text-white/50 sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline">Free delivery over {formatRs(threshold)}</span>
          </>
        )}
        <span className="hidden text-white/50 md:inline" aria-hidden="true">
          ·
        </span>
        <span className="hidden text-white/80 md:inline">More cities coming soon</span>
      </p>
    </div>
  );
}
