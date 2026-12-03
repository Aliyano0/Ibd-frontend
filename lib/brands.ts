/**
 * Brand and publisher rules shared by the screens (spec 049).
 */
import type { Brand, BrandType, ProductBrand, ProductFilters } from "@/types/api";

export const BRAND_NAME_MAX = 60;

export const BRAND_TYPE_LABELS: Record<BrandType, string> = {
  BRAND: "Brand",
  PUBLISHER: "Publisher",
};

/** The same rules the API applies, so the form can say what is wrong before sending. `null` = fine */
export function brandNameProblem(name: string): string | null {
  const cleaned = name.trim().replace(/\s+/g, " ");
  if (!cleaned) return "Enter a name";
  if (cleaned.length > BRAND_NAME_MAX) return `Use at most ${BRAND_NAME_MAX} characters`;
  if (!/[a-z0-9]/i.test(cleaned)) return "Include at least one English letter or number";
  return null;
}

export interface BrandChoice {
  id: string;
  label: string;
}

/**
 * What the product form offers: visible brands, grouped, in the admin's order. A product's current brand stays in
 * the list when it is hidden, marked "(hidden)", so saving the form does not silently drop it.
 */
export function brandChoices(
  brands: Brand[],
  current: ProductBrand | null,
): Record<BrandType, BrandChoice[]> {
  const groups: Record<BrandType, BrandChoice[]> = { BRAND: [], PUBLISHER: [] };
  for (const brand of brands) {
    if (brand.isActive) groups[brand.type].push({ id: brand.id, label: brand.name });
    else if (brand.id === current?.id)
      groups[brand.type].push({ id: brand.id, label: `${brand.name} (hidden)` });
  }
  return groups;
}

/**
 * The brand part of a product save. Empty when the choice was not changed, so a form that could not load the brands
 * (or an API that does not send them yet) never clears a product's brand. `null` removes the brand.
 */
export function brandPatch(savedId: string, chosenId: string): { brandId?: string | null } {
  if (chosenId === savedId) return {};
  return { brandId: chosenId || null };
}

/**
 * The filters the brand counts follow: the product request without paging and sorting, which cannot change a count.
 */
export function brandOptionFilters({
  page: _page,
  limit: _limit,
  sortBy: _sortBy,
  ...filters
}: ProductFilters): Record<string, string | number | boolean> {
  return filters as Record<string, string | number | boolean>;
}

// ── Search engines (spec 049 §7) ──────────────────────────────────────

/** Whether `text` already names the brand, as whole words in any case ("Piano" is not found in "Pianola") */
export function mentionsBrand(text: string, brandName: string): boolean {
  const flat = (value: string) => value.toLowerCase().replace(/\s+/g, " ").trim();
  const escaped = flat(brandName).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(flat(text));
}

/** The name for page titles: a brand goes in front when the name does not already say it. Publishers do not */
export function productTitleName(name: string, brand?: ProductBrand | null): string {
  if (brand?.type !== "BRAND" || mentionsBrand(name, brand.name)) return name;
  return `${brand.name} ${name}`;
}

/** The opening of the search description: names the brand or publisher first when that text does not */
export function productDescriptionOpening(opening: string, brand?: ProductBrand | null): string {
  if (!brand || mentionsBrand(opening, brand.name)) return opening;
  return `${BRAND_TYPE_LABELS[brand.type]}: ${brand.name}. ${opening}`;
}

/** How many brands a category page names */
export const CATEGORY_BRANDS_NAMED = 5;

const listInWords = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

/** One plain sentence naming a category's brands, or `null` when it has none */
export function categoryBrandSentence(
  categoryName: string,
  options: Array<{ name: string; type: BrandType }>,
): string | null {
  if (!options.length) return null;
  const named = options.slice(0, CATEGORY_BRANDS_NAMED);
  const publishers = named.filter((option) => option.type === "PUBLISHER").length;
  const kind =
    publishers === 0
      ? "brands"
      : publishers === named.length
        ? "publishers"
        : "brands and publishers";
  const names = named.map((option) => option.name);
  const list = options.length > named.length ? `${names.join(", ")} and more` : listInWords(names);
  return `Our ${categoryName} range includes these ${kind}: ${list}.`;
}
