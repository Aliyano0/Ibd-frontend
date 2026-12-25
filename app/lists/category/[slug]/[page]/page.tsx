import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductsPageClient, { type CategoryIntro } from "@/app/products/ProductsPageClient";
import BreadcrumbSchema from "@/components/structured-data/BreadcrumbSchema";
import ItemListSchema from "@/components/structured-data/ItemListSchema";
import { getBrandOptions } from "@/app/actions/brands";
import { categoryBrandSentence } from "@/lib/brands";
import { SITE_URL } from "@/lib/campaigns";
import { categoryPath, hasProducts } from "@/lib/collections";
import { PAGE_HIDDEN, listAddress, onPage, pagedQuery, readPageSegment } from "@/lib/listAddress";
import { loadCategoryPlace } from "@/lib/listPlaces";
import { loadCatalogue } from "@/lib/loadCatalogue";
import { categoryAbout, listDescription, priceTitle } from "@/lib/seo";
import { isCategoryListed } from "@/lib/categoryListing";
import type { Category } from "@/types/api";

/**
 * A category's own page (spec 065 phase 4): `/category/<slug>`, with its products in the HTML. The list, filters and
 * page links are the shop's; only the address makes the category part of them (`readPlace`). Reached through
 * `LIST_REWRITES`. Rendered on its first visit, then served from the cache for up to a day; every catalogue write clears
 * it (spec 072 §4.2).
 */
export const revalidate = 86400;

/** No pages at build time, so a sleeping API cannot fail a deploy */
export async function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ slug: string; page: string }>;
}

/** The sentence naming the category's brands (spec 049 §7), or `null` */
async function brandSentence(category: Category): Promise<string | null> {
  const options = await getBrandOptions({ categoryId: category.id }).catch(() => null);
  return categoryBrandSentence(category.name, options?.data?.brands ?? []);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, page } = await params;
  const { chain } = await loadCategoryPlace(slug);
  const category = chain.at(-1);
  if (!category) return { title: "Category not found", ...PAGE_HIDDEN };

  const address = listAddress({ page: readPageSegment(page), categories: [category.id] });
  const paged = onPage(address.page);
  const path = paged.path(categoryPath(category));
  const title = paged.title(priceTitle(category.name));
  const description = listDescription(
    categoryAbout(category.name, category.description),
    await brandSentence(category),
  );
  const pagination = (await loadCatalogue(address))?.products.data?.pagination;
  // Thin pages stay out of search until there is enough on them (spec 069 P1); their products are listed all the same
  const hidden =
    pagination &&
    (!isCategoryListed(pagination.total, category.description) ||
      address.page > pagination.totalPages);

  return {
    title: { absolute: title },
    description,
    ...(hidden ? PAGE_HIDDEN : { alternates: { canonical: path } }),
    openGraph: {
      title: `${category.name} — Iqbal Book Depot`,
      description,
      type: "website",
      url: `${SITE_URL}${path}`,
      ...(category.imageUrl ? { images: [{ url: category.imageUrl, alt: category.name }] } : {}),
    },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug, page } = await params;
  const { tree, chain } = await loadCategoryPlace(slug);
  const category = chain.at(-1);
  if (!category) notFound();

  const address = listAddress({ page: readPageSegment(page), categories: [category.id] });
  const catalogue = await loadCatalogue(address);
  // "0 items" would tell a search engine that the category is empty; an error makes it come back later
  if (!catalogue) throw new Error(`The products of "${slug}" could not be loaded`);

  const parent = chain.at(-2);
  const intro: CategoryIntro = {
    categoryId: category.id,
    description: category.description,
    text: await brandSentence(category),
    parent: parent ? { name: parent.name, href: categoryPath(parent) } : null,
    children: (category.children ?? [])
      .filter((child) => child.isActive && hasProducts(child))
      .map((child) => ({ name: child.name, href: categoryPath(child) })),
  };

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", url: SITE_URL },
          ...chain.map((entry) => ({ name: entry.name, url: `${SITE_URL}${categoryPath(entry)}` })),
        ]}
      />
      <ItemListSchema products={catalogue.products.data?.products ?? []} />
      <ProductsPageClient
        served={{ pathname: categoryPath(category), query: pagedQuery(address.page) }}
        initialCategories={tree}
        initialCatalogue={catalogue}
        categoryIntro={intro}
      />
    </>
  );
}
