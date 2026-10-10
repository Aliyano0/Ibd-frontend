import { WHATSAPP_MESSAGES } from "@/lib/whatsapp";

/**
 * Homepage hero slides (spec 043 D4).
 *
 * Slides are data so the planned changes are config edits, not rewrites:
 *   - once expiring discounts ship, slide 2 becomes "Sale offers"
 *   - Bulk + School lists then merge into slide 3
 * Set `enabled: false` to hide a slide without deleting it.
 */

export interface BrandSlide {
  id: string;
  kind: "brand";
  enabled: boolean;
}

export interface PromoSlide {
  id: string;
  kind: "promo";
  enabled: boolean;
  eyebrow: string;
  title: string;
  body: string;
  /** Photo for the slide. When absent, a calm decorative panel is shown (e.g. until shop photos arrive). */
  image?: { src: string; alt: string };
  whatsappLabel: string;
  whatsappMessage: string;
  /** Secondary "Request a quote" action — only rendered when QUOTE_FORM_ENABLED is true. */
  quote?: { label: string; href: string };
}

export type HeroSlide = BrandSlide | PromoSlide;

// The quote-form switch lives in lib/features.ts (shared with the homepage bulk band).
export { QUOTE_FORM_ENABLED } from "@/lib/features";

// The BLC banner on Cloudinary has marketing text on its left half. This transformation crops
// just the paper pack (x 460–1200, y 25–640 of the 1200×800 original) so our own copy sits on top.
const BLC_PACK_CROP =
  "https://res.cloudinary.com/dcfbribvg/image/upload/c_crop,x_460,y_25,w_740,h_615/f_auto/q_auto/v1784558436/ibd/products/gg6mr40kwhtxlgfrdj3k.jpg";

export const HERO_SLIDES: HeroSlide[] = [
  { id: "brand", kind: "brand", enabled: true },
  {
    id: "bulk",
    kind: "promo",
    enabled: true,
    eyebrow: "Bulk orders",
    title: "Paper and stationery in bulk, for offices, schools and businesses",
    body: "A4 paper, registers, files and more. Tell us what you need and we'll send you a quote.",
    image: { src: BLC_PACK_CROP, alt: "A ream of Brilliant Laser Copy A4 paper" },
    whatsappLabel: "Chat on WhatsApp",
    whatsappMessage: WHATSAPP_MESSAGES.bulk,
    quote: { label: "Request a quote", href: "/bulk-order" },
  },
  {
    id: "school-lists",
    kind: "promo",
    enabled: true,
    eyebrow: "School lists",
    title: "Send us your school list and we'll pack it for you",
    body: "Share the class list on WhatsApp. We confirm items, prices and delivery with you.",
    whatsappLabel: "Send your list on WhatsApp",
    whatsappMessage: WHATSAPP_MESSAGES.schoolList,
    quote: { label: "Request a quote", href: "/bulk-order?type=school-list" },
  },
];
