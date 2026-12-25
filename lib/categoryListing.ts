/** Which categories and brands search engines may list. No server code here: the admin form uses it too. */

/** A category or brand with fewer products is thin for a search engine (D6). Its products are listed all the same */
export const MIN_LISTED_PRODUCTS = 3;

/** A smaller category is offered too, once its description in the admin has this many words (spec 069 P1) */
export const MIN_DESCRIPTION_WORDS = 40;

export const countWords = (text?: string | null): number =>
  text?.split(/\s+/).filter(Boolean).length ?? 0;

/** Whether search engines may list a category. The category's page and the sitemap both ask here, so they agree */
export function isCategoryListed(productCount: number, description?: string | null): boolean {
  if (productCount >= MIN_LISTED_PRODUCTS) return true;
  return productCount > 0 && countWords(description) >= MIN_DESCRIPTION_WORDS;
}
