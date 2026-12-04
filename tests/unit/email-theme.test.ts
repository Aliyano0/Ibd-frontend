/**
 * Spec 059: the shop's emails copy the site's colours, fonts and shop details. `tests/fixtures/email-theme.json` is a
 * byte-for-byte copy of the backend's `src/services/email/email-theme.json` (backend spec 062). A failure here means
 * the site changed: change the email theme in the backend, then copy the file back.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import theme from "../fixtures/email-theme.json";
import { STORE } from "@/lib/business";
import { WHATSAPP_NUMBER } from "@/lib/whatsapp";

const source = (path: string) => readFileSync(`${process.cwd()}/${path}`, "utf8");

describe("the email theme still matches the site", () => {
  it.each(Object.entries(theme.colors))("colour %s is %s", (name, value) => {
    expect(source("app/globals.css")).toContain(`--color-ibd-${name}: ${value};`);
  });

  it("uses the site's two fonts", () => {
    const rootLayout = source("app/layout.tsx");
    expect(rootLayout).toContain(theme.fonts.heading.replace(" ", "_"));
    expect(rootLayout).toContain(theme.fonts.body.replace(" ", "_"));
  });

  it("gives the same shop details", () => {
    const { name, addressLines, hours, phoneDisplay, phoneTel, email } = theme.store;
    expect(STORE).toMatchObject({ name, addressLines, hours, phoneDisplay, phoneTel, email });
    expect(WHATSAPP_NUMBER).toBe(theme.store.whatsappNumber);
  });

  it("links the same social pages and shows the same delivery line", () => {
    const footer = source("components/Footer.tsx");
    expect(footer).toContain(theme.store.facebook);
    expect(footer).toContain(theme.store.instagram);
    expect(source("components/AnnouncementBanner.tsx")).toContain(theme.store.delivering);
  });
});
