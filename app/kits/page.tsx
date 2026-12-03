import type { Metadata } from "next";
import BreadcrumbSchema from "@/components/structured-data/BreadcrumbSchema";
import KitsListClient from "@/components/kits/KitsListClient";
import { getKits } from "@/app/actions/kits";
import { SITE_URL } from "@/lib/campaigns";

/**
 * Kit list at `/kits` (frontend spec 054 FE 5b). Built on first visit and cached like product pages: a kit write,
 * an order moving stock, or the signed call when a kit starts or ends clears the `catalog` tag it was built from.
 * With the Kits switch off the API lists nothing, and the page says so (it is not linked from anywhere then).
 */
export const revalidate = 86400;

const TITLE = "Ready-made kits";
const DESCRIPTION =
  "Stationery kits at one set price: everything for school or the office in a single order, from Iqbal Book Depot.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/kits" },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: `${SITE_URL}/kits` },
};

export default async function KitsPage() {
  const response = await getKits();
  if (!response.success || !response.data) {
    // While the site is being built the page is prerendered once; a backend that is asleep or unreachable then
    // must not fail the whole deploy, so it is built empty (any kit write, or a kit starting, rebuilds it).
    if (process.env.NEXT_PHASE === "phase-production-build") {
      return <KitsListClient kits={[]} />;
    }
    // At run time a timeout or a 5xx throws, so the last good page keeps being served instead of an empty list
    // cached for a day.
    throw new Error(`Kits could not be loaded (${response.error?.code ?? "unknown error"})`);
  }

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", url: SITE_URL },
          { name: "Kits", url: `${SITE_URL}/kits` },
        ]}
      />
      <KitsListClient kits={response.data.kits} />
    </>
  );
}
