import type { ShippingMethod } from "@/types/api";

/**
 * Delivery regions (spec 060, backend 063). Every province, with Karachi priced apart from the rest of Sindh.
 *
 * An address keeps its plain province and city; its region is always worked out from those two. The server holds the
 * same list and reading rule (`ibd-backend/src/config/delivery-regions.ts`) and decides what is charged; this copy
 * chooses which methods to show. Change both together.
 */
export const DELIVERY_REGIONS = [
  { code: "KARACHI", label: "Karachi", province: "Sindh" },
  { code: "SINDH", label: "Sindh (outside Karachi)", province: "Sindh" },
  { code: "PUNJAB", label: "Punjab", province: "Punjab" },
  { code: "KPK", label: "Khyber Pakhtunkhwa", province: "Khyber Pakhtunkhwa" },
  { code: "BALOCHISTAN", label: "Balochistan", province: "Balochistan" },
  { code: "ISLAMABAD", label: "Islamabad", province: "Islamabad Capital Territory" },
  { code: "AJK", label: "Azad Kashmir", province: "Azad Kashmir" },
  { code: "GB", label: "Gilgit-Baltistan", province: "Gilgit-Baltistan" },
] as const;

export type DeliveryRegion = (typeof DELIVERY_REGIONS)[number]["code"];

export const SELECT_PROVINCE = "Select province";

const regionEntry = (code: string) => DELIVERY_REGIONS.find((region) => region.code === code);

/** "Sindh (outside Karachi)"; null for a code this storefront does not know */
export const regionLabel = (code: string | null | undefined): string | null =>
  (code && regionEntry(code)?.label) || null;

/** Every spelling accepted for a province, lower case with only letters kept. */
const PROVINCE_SPELLINGS = new Map<string, DeliveryRegion>([
  ["sindh", "SINDH"],
  ["sind", "SINDH"],
  ["sindhoutsidekarachi", "SINDH"],
  ["karachi", "KARACHI"],
  ["punjab", "PUNJAB"],
  ["panjab", "PUNJAB"],
  ["khyberpakhtunkhwa", "KPK"],
  ["khyberpakhtoonkhwa", "KPK"],
  ["kpk", "KPK"],
  ["kp", "KPK"],
  ["nwfp", "KPK"],
  ["balochistan", "BALOCHISTAN"],
  ["baluchistan", "BALOCHISTAN"],
  ["islamabad", "ISLAMABAD"],
  ["islamabadcapitalterritory", "ISLAMABAD"],
  ["ict", "ISLAMABAD"],
  ["azadkashmir", "AJK"],
  ["azadjammuandkashmir", "AJK"],
  ["azadjammukashmir", "AJK"],
  ["ajk", "AJK"],
  ["gilgitbaltistan", "GB"],
  ["gb", "GB"],
]);

const KARACHI_CITY = /\b(karachi|khi)\b/i;

/** The region of an address, or null when its province is not chosen or cannot be read. */
export function resolveRegion(
  province: string | null | undefined,
  city: string | null | undefined,
): DeliveryRegion | null {
  const region = PROVINCE_SPELLINGS.get((province ?? "").toLowerCase().replace(/[^a-z]/g, ""));
  if (!region) return null;
  return region === "SINDH" && KARACHI_CITY.test(city ?? "") ? "KARACHI" : region;
}

/** A province as the list spells it ("KPK" → "Khyber Pakhtunkhwa"); empty when it cannot be read, so it is asked for. */
export function readableProvince(province: string | null | undefined): string {
  const region = resolveRegion(province, "");
  return region ? regionEntry(region)!.province : "";
}

/**
 * The province and city after a region is picked from the list. Karachi fills the city itself, because the price hangs
 * on it: "Landhi" typed as the city would be charged as the rest of Sindh. Leaving Karachi clears it again.
 */
export function addressForRegion(
  code: string,
  currentCity: string,
): { province: string; city: string } {
  const region = regionEntry(code);
  if (region?.code === "KARACHI") return { province: region.province, city: "Karachi" };
  return {
    province: region?.province ?? "",
    city: KARACHI_CITY.test(currentCity) ? "" : currentCity,
  };
}

/** What a price quote is told about the address: the same for every city of a region, so typing a city asks nothing. */
export function quoteDestination(
  region: DeliveryRegion | null,
): { state: string; city?: string } | null {
  if (!region) return null;
  return {
    state: regionEntry(region)!.province,
    ...(region === "KARACHI" ? { city: "Karachi" } : {}),
  };
}

/**
 * The methods offered in a region, each carrying that region's charge, free-delivery amount and time, so everything
 * that shows or adds up a method needs to know nothing about regions. Karachi uses the method's own prices. A method
 * with no active rate in a region is not offered there.
 */
export function methodsForRegion(
  methods: ShippingMethod[],
  region: DeliveryRegion | null,
): ShippingMethod[] {
  if (!region) return [];
  if (region === "KARACHI") return methods.filter((method) => method.offeredInKarachi !== false);
  return methods.flatMap((method) => {
    const rate = method.karachiOnly
      ? undefined
      : method.rates?.find((entry) => entry.region === region && entry.isActive !== false);
    if (!rate) return [];
    return [
      {
        ...method,
        baseCost: rate.charge,
        conditionalCost: null,
        freeShippingThreshold: rate.freeShippingThreshold,
        duration: rate.duration,
      },
    ];
  });
}
