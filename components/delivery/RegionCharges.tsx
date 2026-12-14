import { DELIVERY_REGIONS, methodsForRegion } from "@/lib/deliveryRegions";
import { deliveryCostFor, formatRs } from "@/lib/shipping";
import type { ShippingMethod } from "@/types/api";

/** What delivery costs and how long it takes in each region, from the shop's own settings (spec 060 §4). */
export default function RegionCharges({ methods }: { methods: ShippingMethod[] }) {
  const regions = DELIVERY_REGIONS.map((region) => ({
    ...region,
    methods: methodsForRegion(methods, region.code),
  })).filter((region) => region.methods.length > 0);

  return (
    <dl className="my-4 divide-y divide-gray-100 rounded-xl border border-gray-100">
      {regions.map((region) => (
        <div
          key={region.code}
          className="grid gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
        >
          <dt className="font-bold text-ibd-dark">{region.label}</dt>
          {region.methods.map((method) => {
            const charge = deliveryCostFor(method, 0);
            return (
              <dd key={method.id} className="m-0 sm:col-start-2">
                {region.methods.length > 1 && `${method.name}: `}
                <strong>{charge === 0 ? "Free" : formatRs(charge)}</strong>, {method.duration}
                {charge > 0 &&
                  method.freeShippingThreshold != null &&
                  `. Free from ${formatRs(method.freeShippingThreshold)}`}
              </dd>
            );
          })}
        </div>
      ))}
    </dl>
  );
}
