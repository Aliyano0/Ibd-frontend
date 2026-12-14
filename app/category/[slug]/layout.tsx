import { notFound } from "next/navigation";
import { readListAddress } from "@/lib/listAddress";
import { loadCatalogue } from "@/lib/loadCatalogue";
import { loadCategoryPlace } from "@/lib/listPlaces";

/**
 * Checked here, above `loading.tsx`: once a loading screen is sent the answer is a 200, and an unknown category must be
 * a real 404 (spec 065 §4.1). The first products are read here for the same reason: in an outage the answer must be an
 * error, so search engines keep the page they have. The page reads the same cached list again.
 */
export default async function CategoryLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { tree, chain } = await loadCategoryPlace(slug);
  if (!chain.length) notFound();
  if (!(await loadCatalogue(readListAddress({}, tree, { category: slug })))) {
    throw new Error(`The products of "${slug}" could not be loaded`);
  }
  return <>{children}</>;
}
