/**
 * Product badge colours (spec 043 D3): calm, eye-pleasing tones instead of saturated
 * red / orange / green / purple. One map shared by every card and the product page.
 * Classes are written out in full so Tailwind can detect them.
 */
const BADGE_CLASSES: Record<string, string> = {
  SALE: "bg-ibd-clay",
  HOT: "bg-ibd-amber",
  NEW: "bg-ibd-sage",
  LIMITED: "bg-ibd-plum",
};

export function badgeColorClass(badge: string): string {
  return BADGE_CLASSES[badge] ?? "bg-ibd-navy";
}
