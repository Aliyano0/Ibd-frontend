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
  /** Primary on-site action (white button), e.g. "Shop the Quality range". */
  cta?: { label: string; href: string };
  /** WhatsApp action — the primary one on the bulk / school-list slides, a secondary one elsewhere. */
  whatsappLabel?: string;
  whatsappMessage?: string;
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

// The shop front in Landhi 6 (owner's photo, also kept in specs/044-assets/ibd-shop-image.png).
const SHOP_FRONT =
  "https://res.cloudinary.com/dcfbribvg/image/upload/f_auto,q_auto/v1791734334/ibd-shop-image_urvydp.jpg";

// School supplies flat-lay (was the background of the old "Handmade Notebooks" brand slide). Mirrored (a_hflip) so the
// supplies sit on the right and the empty white corner falls under the navy fade, as the brand slide showed it.
const SCHOOL_SUPPLIES =
  "https://res.cloudinary.com/dcfbribvg/image/upload/a_hflip/w_1200,q_auto:good,f_auto,c_limit/ibd-frontend/homepage/hero-section-optimized.jpg";

export const HERO_SLIDES: HeroSlide[] = [
  // The "Handmade Notebooks" brand slide was removed by the owner (spec 070). Kept switched off so it can come back.
  { id: "brand", kind: "brand", enabled: false },
  // Now the first slide (spec 070). Copy is only claims the owner confirmed: our own workshop makes the "Quality"
  // registers, generals, notebooks and school copies; open since 1975.
  {
    id: "shop-quality",
    kind: "promo",
    enabled: true,
    eyebrow: "IBD Quality · Since 1975",
    title: "Made in our workshop. Sold at our counter.",
    body: "Registers, generals, notebooks and school copies of our own Quality range, made in Landhi, Karachi, with everything else your school or office needs.",
    image: { src: SHOP_FRONT, alt: "The Iqbal Book Depot shop front in Landhi 6, Karachi" },
    cta: { label: "Shop the Quality range", href: "/products?collection=locally-made" },
    whatsappLabel: "Chat on WhatsApp",
    whatsappMessage:
      "Assalam o Alaikum! I'd like to know more about your Quality registers and notebooks.",
  },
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
    image: {
      src: SCHOOL_SUPPLIES,
      alt: "Notebooks, coloured pencils, markers and a calculator for school",
    },
    whatsappLabel: "Send your list on WhatsApp",
    whatsappMessage: WHATSAPP_MESSAGES.schoolList,
    quote: { label: "Request a quote", href: "/bulk-order?type=school-list" },
  },
];
