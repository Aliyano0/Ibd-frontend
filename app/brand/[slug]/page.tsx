import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductsPageClient from "@/app/products/ProductsPageClient";
import BreadcrumbSchema from "@/components/structured-data/BreadcrumbSchema";
import ItemListSchema from "@/components/structured-data/ItemListSchema";
import { CataloguePageSkeleton } from "@/components/ui/skeleton";
import { getCategoryTreeView } from "@/app/actions/products";
import { SITE_URL } from "@/lib/campaigns";
import { brandPath } from "@/lib/collections";
import { PAGE_HIDDEN, onPage, readListAddress, type Param } from "@/lib/listAddress";
import { loadBrandPlace } from "@/lib/listPlaces";
import { loadCatalogue } from "@/lib/loadCatalogue";
import { listDescription, priceTitle } from "@/lib/seo";
import { MIN_LISTED_PRODUCTS } from "@/lib/sitemap";
import type { BrandOption } from "@/types/api";

/** A brand's or publisher's own page (spec 065 phase 7), made like a category's */
interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, Param>>;
}

const about = (brand: BrandOption) =>
  brand.type === "PUBLISHER"
    ? `Books published by ${brand.name}, at Iqbal Book Depot.`
    : `${brand.name} products at Iqbal Book Depot.`;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const brand = await loadBrandPlace(slug);
  if (!brand) return { title: "Brand not found", ...PAGE_HIDDEN };

  const address = readListAddress(await searchParams, [], { brand: slug });
  const paged = onPage(address.page);
  const path = paged.path(brandPath(slug));
  const catalogue = await loadCatalogue(address);
  const list = catalogue?.products.data;
  const hidden =
    address.filtered ||
    brand.count < MIN_LISTED_PRODUCTS ||
    (list && address.page > list.pagination.totalPages);
  const description = listDescription(
    about(brand),
    list?.products.length
      ? `${list.products
          .slice(0, 3)
          .map((product) => product.name.trim())
          .join(", ")} and more.`
      : null,
  );

  return {
    title: {
      absolute: paged.title(
        priceTitle(`${brand.name} ${brand.type === "PUBLISHER" ? "Books" : "Products"}`),
      ),
    },
    description,
    ...(hidden ? PAGE_HIDDEN : { alternates: { canonical: path } }),
    openGraph: {
      title: `${brand.name} — Iqbal Book Depot`,
      description,
      type: "website",
      url: `${SITE_URL}${path}`,
    },
  };
}

export default async function BrandPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const brand = await loadBrandPlace(slug);
  if (!brand) notFound();

  const tree = (await getCategoryTreeView()).data?.categories;
  const catalogue = await loadCatalogue(readListAddress(await searchParams, [], { brand: slug }));
  if (!catalogue) throw new Error(`The products of "${slug}" could not be loaded`);

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", url: SITE_URL },
          { name: brand.name, url: `${SITE_URL}${brandPath(slug)}` },
        ]}
      />
      <ItemListSchema products={catalogue.products.data?.products ?? []} />
      <Suspense fallback={<CataloguePageSkeleton />}>
        <ProductsPageClient
          initialCategories={tree}
          initialCatalogue={catalogue}
          brandIntro={{ slug, name: brand.name, text: about(brand) }}
        />
      </Suspense>
    </>
  );
}
