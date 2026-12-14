/**
 * Category addresses before spec 065: `/products?category=<name>`. Search engines and shared links hold them, so they
 * lead to `/category/<slug>` for good (`proxy.ts`). The list is closed: a category made after 2026-12-14 never had such
 * an address. Slugs do not change (backend spec 067), so it needs no upkeep when a category is renamed.
 */
const SLUG_BY_NAME: Record<string, string> = {
  "writing instruments": "writing-instruments",
  pens: "pens",
  pencils: "pencils",
  "markers & highlighters": "markers-highlighters",
  "fountain pens": "fountain-pens",
  "office supplies": "office-supplies",
  "office registers": "office-registers",
  "staplers & punches": "staplers-punches",
  "paper clips & pins": "paper-clips-pins",
  "files & folders": "files-folders",
  "desk organizers": "desk-organizers",
  calculators: "calculators",
  "notebooks & registers": "notebooks-registers",
  "spiral notebooks": "spiral-notebooks",
  "hardbound registers": "hardbound-registers",
  "softbound registers": "softbound-registers",
  "single-line notebooks": "single-line-notebooks",
  "graph notebooks": "graph-notebooks",
  "school supplies": "school-supplies",
  "geometry sets": "geometry-sets",
  "erasers & sharpeners": "erasers-sharpeners",
  "rulers & scales": "rulers-scales",
  "pencil cases & bags": "pencil-cases-bags",
  "crayons & coloring": "crayons-coloring",
  "school bags": "school-bags",
  "art supplies": "art-supplies",
  "paints & colors": "paints-colors",
  brushes: "brushes",
  "sketch pads & drawing books": "sketch-pads-drawing",
  "coloring materials": "coloring-materials",
  "canvas & art paper": "canvas-art-paper",
  "adhesives & tapes": "adhesives-tapes",
  "glue guns/sticks & liquid glue": "glue-sticks-liquid",
  "pvc tapes": "pvc-tapes",
  "double-sided tapes": "double-sided-tapes",
  "correction tapes & fluid": "correction-tapes-fluid",
  "paper products": "paper-products",
  "a4 paper": "a4-paper",
  "photocopy paper": "photocopy-paper",
  "colored paper": "colored-paper",
  "chart paper": "chart-paper",
  "specialty paper": "specialty-paper",
  "gift wraps & decorative paper": "gift-wraps-decorative-paper",
  "books & reading": "books-reading",
  textbooks: "textbooks",
  "novels & fiction": "novels-fiction",
  "reference books": "reference-books",
  "educational books": "educational-books",
  // Names used before a rename, still held by Google in December 2026
  books: "books-reading",
  office: "office-supplies",
  art: "art-supplies",
  notebooks: "notebooks-registers",
  writing: "writing-instruments",
  "glue sticks & liquid glue": "glue-sticks-liquid",
};

/**
 * Where an old category address leads, or `null` to leave the request alone. Only an address with one category: several
 * are a filtered list. The other parameters (brand, search, page) are kept.
 */
export function legacyCategoryTarget(params: URLSearchParams): string | null {
  const names = params.getAll("category");
  if (names.length !== 1 || params.has("collection")) return null;
  const name = names[0]!.trim().replace(/\s+/g, " ").toLowerCase();
  const rest = new URLSearchParams(params);
  rest.delete("category");
  const query = rest.size ? `?${rest.toString()}` : "";
  if (name === "stationery") return `/products${query}`;
  const slug = Object.hasOwn(SLUG_BY_NAME, name)
    ? SLUG_BY_NAME[name]
    : Object.values(SLUG_BY_NAME).find((known) => known === name);
  return slug ? `/category/${slug}${query}` : null;
}
