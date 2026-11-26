/**
 * Source locks for the signed channel (frontend spec 048). Both failures they guard against are invisible until production:
 * an unsigned call is refused only once the backend enforces signatures, and a cached read signed per request only
 * shows up as backend and database load.
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isServiceRead } from "@/lib/internal-signing";

const ROOT = process.cwd();
const sources = (dir: string): string[] =>
  fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return sources(rel);
    return /\.(ts|tsx)$/.test(entry.name) ? [rel] : [];
  });

const files = [
  ...["app", "lib", "components", "hooks", "store"]
    .filter((d) => fs.existsSync(d))
    .flatMap(sources),
  "auth.ts",
  "auth.config.ts",
  "proxy.ts",
];
const read = (file: string) => fs.readFileSync(path.join(ROOT, file), "utf8");

// Reading the whole source tree is slow on a cold or networked disk.
describe("signed backend calls", { timeout: 60_000 }, () => {
  it("makes every server-side call through backendFetch", () => {
    const offenders = files.filter(
      (file) => file !== "lib/backend-fetch.ts" && /(?<![\w.])fetch\(/.test(read(file)),
    );
    expect(offenders).toEqual([]);
  });

  it("only caches reads that are signed without a timestamp", () => {
    const cached: string[] = [];
    for (const file of files) {
      const source = read(file);
      for (const match of source.matchAll(/apiClient(?:<[^()]*?>)?\(/g)) {
        let end = match.index + match[0].length;
        for (let depth = 1; depth > 0 && end < source.length; end++) {
          if (source[end] === "(") depth++;
          if (source[end] === ")") depth--;
        }
        const call = source.slice(match.index + match[0].length, end - 1);
        if (!/cachedFetch\(|revalidate/.test(call)) continue;
        // The endpoint is a literal in the call, or the `endpoint` variable declared just above it.
        const literal =
          /^\s*[`"'](\/[^`"'?$]*)/.exec(call)?.[1] ??
          [...source.slice(0, match.index).matchAll(/const endpoint = `(\/[^`?$]*)/g)].at(-1)?.[1];
        expect(literal, `${file}: cannot tell which endpoint is cached`).toBeDefined();
        cached.push(literal!.replace(/\/$/, ""));
      }
    }
    expect(cached.length).toBeGreaterThanOrEqual(15);
    expect(cached.filter((endpoint) => !isServiceRead("GET", endpoint, false))).toEqual([]);
  });
});
