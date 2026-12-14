"use client";

import {
  DELIVERY_REGIONS,
  SELECT_PROVINCE,
  addressForRegion,
  resolveRegion,
} from "@/lib/deliveryRegions";

/**
 * The province list of every address form (spec 060 §3.2). Nothing is preselected: the first entry is a prompt, so a
 * wrong province is never sent just because nobody looked at it. The choice shown is always read back from the
 * address, and picking one sets its province (and the city, for Karachi).
 */
export default function RegionSelect({
  id,
  province,
  city,
  onChange,
  className,
  invalid = false,
  required = false,
  describedBy,
}: {
  id: string;
  province: string;
  city: string;
  onChange: (address: { province: string; city: string }) => void;
  className?: string;
  invalid?: boolean;
  required?: boolean;
  describedBy?: string;
}) {
  return (
    <select
      id={id}
      value={resolveRegion(province, city) ?? ""}
      onChange={(event) => onChange(addressForRegion(event.target.value, city))}
      className={className}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      required={required}
    >
      <option value="">{SELECT_PROVINCE}</option>
      {DELIVERY_REGIONS.map((region) => (
        <option key={region.code} value={region.code}>
          {region.label}
        </option>
      ))}
    </select>
  );
}
