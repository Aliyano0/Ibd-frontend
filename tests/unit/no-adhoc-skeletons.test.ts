import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Guard: loading placeholders come from components/ui/skeleton.tsx. A hand-built `animate-pulse` block skips
 * the shared rules (reduced motion, one labelled status region, matching shapes) and is how the older
 * skeletons drifted apart. The only pulses allowed outside the shared file are not placeholders:
 * a deliberate "low stock" blink and the Google sign-in "working" icon.
 */
const ROOT = path.resolve(__dirname, "../..");
const ALLOWED = new Set([
  "components/ui/skeleton.tsx",
  "components/product/StockIndicator.tsx",
  "app/auth/google/callback/page.tsx",
]);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return name.endsWith(".tsx") ? [full] : [];
  });
}

describe("shared skeleton guard", () => {
  it("no component builds its own animate-pulse placeholder", () => {
    const offenders = ["app", "components"]
      .flatMap((dir) => sourceFiles(path.join(ROOT, dir)))
      .filter((file) => !ALLOWED.has(path.relative(ROOT, file).split(path.sep).join("/")))
      .filter((file) => readFileSync(file, "utf8").includes("animate-pulse"))
      .map((file) => path.relative(ROOT, file));
    expect(offenders).toEqual([]);
  });
});
