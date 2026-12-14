import { notFound } from "next/navigation";
import { readListAddress } from "@/lib/listAddress";
import { loadCatalogue } from "@/lib/loadCatalogue";
import { loadBrandPlace } from "@/lib/listPlaces";

/**
 * Checked here, above `loading.tsx`: once a loading screen is sent the answer is a 200, and an unknown brand must be
 * a real 404 (spec 065 §4.1). The first products are read here for the same reason: in an outage the answer must be an
 * error, so search engines keep the page they have. The page reads the same cached list again.
 */
export default async function BrandLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!(await loadBrandPlace(slug))) notFound();
  if (!(await loadCatalogue(readListAddress({}, [], { brand: slug })))) {
    throw new Error(`The products of "${slug}" could not be loaded`);
  }
  return <>{children}</>;
}
