/**
 * What search results and shared links say (spec 065 §4.5).
 */
import { SITE_URL } from "@/lib/campaigns";
import { mentionsBrand, productTitleName } from "@/lib/brands";
import { cardPriceView } from "@/lib/saleDisplay";
import { formatRs } from "@/lib/shipping";
import type { Product } from "@/types/api";

/** The shop's picture for pages without one of their own. The file route has no `.png`: that address is a 404 */
export const OG_IMAGE_URL = `${SITE_URL}/opengraph-image`;

/** About what Google shows before it cuts */
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 155;

const PRICE_WORDS = "Price in Pakistan";
const SHOP = "Iqbal Book Depot";
const DELIVERY = "Delivery all over Pakistan.";

/** One line without emoji or double spaces */
export function plainText(text: string): string {
  return text
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u{FE0F}\u{200D}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Cut at a word, with an ellipsis */
function cutAtWord(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > 0 ? cut.slice(0, space) : cut).replace(/[\s.,;:–—-]+$/, "")}…`;
}

/**
 * "Osaka Tape Price in Pakistan | Iqbal Book Depot". People search for the price, and Google shows the shop's name
 * beside the result anyway, so a long name loses the shop first, then a note in brackets, then the price words. The
 * name itself is never cut.
 */
export function productSeoTitle(product: Pick<Product, "name" | "brand">): string {
  const name = plainText(productTitleName(product.name, product.brand));
  const priced = (text: string) => (/\bprice\b/i.test(text) ? text : `${text} ${PRICE_WORDS}`);
  const short = name.replace(/\s*\([^)]*\)\s*$/, "") || name;
  return (
    [`${priced(name)} | ${SHOP}`, priced(name), priced(short)].find(
      (title) => title.length <= TITLE_MAX,
    ) ?? name
  );
}

/** A first sentence shorter than this says too little ("DOLLAR Pointer WOW!"), so the text after it is kept */
const SENTENCE_MIN = 40;

/**
 * The first real sentence of a description. Admin descriptions often open with a heading on its own line ("Dux Smiley
 * Eraser – 48 Pcs"), which would run into the sentence after it.
 */
export function openingSentence(description: string): string {
  const lines = description
    .split(/\r?\n/)
    .map((line) => plainText(line).replace(/^product (name|description)\s*[:–-]\s*/i, ""))
    .filter(Boolean);
  const start = lines.findIndex((line) => /[.!?؟۔]/.test(line) && line.length >= SENTENCE_MIN);
  const text = lines.slice(Math.max(start, 0)).join(" ");
  const ends = [...text.matchAll(/[.!?؟۔](?=\s|$)/g)].map((match) => match.index + 1);
  const end = ends.find((index) => index >= SENTENCE_MIN);
  return end ? text.slice(0, end) : text;
}

/** "Rs. 650, in stock. <what it is>. Delivery all over Pakistan.": the price first, so it is never cut off */
export function productSeoDescription(product: Product, now: number = Date.now()): string {
  const price = cardPriceView(product, now);
  const opening = `${price.from ? "From " : ""}${formatRs(price.amount)}, ${
    product.inStock ? "in stock" : "out of stock"
  }.`;
  const { brand } = product;
  const sentence = openingSentence(product.description ?? "") || plainText(product.name);
  const named = !brand || mentionsBrand(`${product.name} ${sentence}`, brand.name);
  const room = DESCRIPTION_MAX - opening.length - DELIVERY.length - 2;
  const middle = cutAtWord(named ? sentence : `${brand.name}: ${sentence}`, room);
  return `${opening} ${/[.!?…؟۔]$/.test(middle) ? middle : `${middle}.`} ${DELIVERY}`;
}

/** "Calculators Price in Pakistan | Iqbal Book Depot", shortened like a product's title */
export const priceTitle = (name: string): string => productSeoTitle({ name, brand: null });

/** "Pens: Ballpoint and gel pens", or the first sentence alone when it opens with the category's name (spec 069) */
export function categoryAbout(name: string, description?: string | null): string {
  const sentence = openingSentence(description ?? "") || "stationery and office supplies";
  const plain = (text: string) => plainText(text).toLowerCase().replace(/&/g, "and");
  return plain(sentence).startsWith(plain(name)) ? sentence : `${name}: ${sentence}`;
}

/** A list page's description: what it is, one more sentence if there is room, and the delivery */
export function listDescription(about: string, more: string | null): string {
  const room = DESCRIPTION_MAX - DELIVERY.length - 1;
  const first = cutAtWord(plainText(about), room - 1);
  const text = /[.!?…]$/.test(first) ? first : `${first}.`;
  const both = more ? `${text} ${more}` : text;
  return `${both.length <= room ? both : text} ${DELIVERY}`;
}

/** JSON for a `<script type="application/ld+json">`: `<` is escaped, so text from the admin cannot close the tag */
export function jsonLd(schema: unknown): string {
  return JSON.stringify(schema).replace(/</g, "\\u003c");
}
