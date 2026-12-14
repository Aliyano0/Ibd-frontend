import { sitemapEntries, sitemapXml, staticEntries } from "@/lib/sitemap";

/**
 * `/sitemap.xml` (a rewrite in next.config.ts leads here). Not `app/sitemap.ts`, nor any route whose address ends in
 * `/sitemap.xml`: Next.js hands those to Vercel as a plain file, so they never refresh until the next deploy
 * (vercel/next.js#99055; spec 065 §4.4). An ordinary route is refreshed hourly and by the `catalog` tag, which every
 * product save clears.
 */
export const dynamic = "force-static";
export const revalidate = 3600;

export async function GET() {
  let entries;
  try {
    entries = await sitemapEntries();
  } catch (error) {
    // While the site is being built, an API that is asleep must not fail the deploy; the first refresh fills the list.
    // At run time the error is passed on, and the last good sitemap keeps being served.
    if (process.env.NEXT_PHASE !== "phase-production-build") throw error;
    console.error("[sitemap] built without products:", error);
    entries = staticEntries();
  }
  return new Response(sitemapXml(entries), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
