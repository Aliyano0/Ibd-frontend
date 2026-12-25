import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductsPageClient from "@/app/products/ProductsPageClient";
import BreadcrumbSchema from "@/components/structured-data/BreadcrumbSchema";
import ItemListSchema from "@/components/structured-data/ItemListSchema";
import { getCategoryTreeView } from "@/app/actions/products";
import { SITE_URL } from "@/lib/campaigns";
import { brandPath } from "@/lib/collections";
import { PAGE_HIDDEN, listAddress, onPage, pagedQuery, readPageSegment } from "@/lib/listAddress";
import { loadBrandPlace } from "@/lib/listPlaces";
import { loadCatalogue } from "@/lib/loadCatalogue";
import { listDescription, priceTitle } from "@/lib/seo";
import { MIN_LISTED_PRODUCTS } from "@/lib/categoryListing";
import type { BrandOption } from "@/types/api";

/** A brand's or publisher's own page (spec 065 phase 7), made and cached like a category's */
export const revalidate = 86400;

/** No pages at build time, so a sleeping API cannot fail a deploy */
export async function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ slug: string; page: string }>;
}

const about = (brand: BrandOption) =>
  brand.type === "PUBLISHER"
    ? `Books published by ${brand.name}, at Iqbal Book Depot.`
    : `${brand.name} products at Iqbal Book Depot.`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, page } = await params;
  const brand = await loadBrandPlace(slug);
  if (!brand) return { title: "Brand not found", ...PAGE_HIDDEN };

  const address = listAddress({ page: readPageSegment(page), brands: [slug] });
  const paged = onPage(address.page);
  const path = paged.path(brandPath(slug));
  const catalogue = await loadCatalogue(address);
  const list = catalogue?.products.data;
  const hidden =
    brand.count < MIN_LISTED_PRODUCTS || (list && address.page > list.pagination.totalPages);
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

export default async function BrandPage({ params }: Props) {
  const { slug, page } = await params;
  const brand = await loadBrandPlace(slug);
  if (!brand) notFound();

  const tree = (await getCategoryTreeView()).data?.categories;
  const address = listAddress({ page: readPageSegment(page), brands: [slug] });
  const catalogue = await loadCatalogue(address);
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
      <ProductsPageClient
        served={{ pathname: brandPath(slug), query: pagedQuery(address.page) }}
        initialCategories={tree}
        initialCatalogue={catalogue}
        brandIntro={{ slug, name: brand.name, text: about(brand) }}
      />
    </>
  );
}
