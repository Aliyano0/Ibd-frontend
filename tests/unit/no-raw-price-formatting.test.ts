import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Guard: a rupee amount is only ever written through lib/currency.ts (formatRs / formatPrice / formatNumber).
 * Hand-built "Rs. {value}" text prints raw API decimals ("1250.00") or, with a bare toLocaleString(),
 * takes the server's or the browser's locale and can fail hydration. See lib/currency.ts.
 */
const ROOT = path.resolve(__dirname, "../..");
const SCAN = ["app", "components", "lib"];
const SKIP = new Set(["lib/currency.ts"]);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

const files = SCAN.flatMap((dir) => sourceFiles(path.join(ROOT, dir))).filter(
  (file) => !SKIP.has(path.relative(ROOT, file).split(path.sep).join("/")),
);

describe("price formatting guard", () => {
  it("scans the storefront and admin sources", () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it('no "Rs." followed by an interpolated value', () => {
    const offenders = files.flatMap((file) =>
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .flatMap((line, i) =>
          /Rs\.\s*(\$\{|\{(?!" "\}))/.test(line) ? [`${path.relative(ROOT, file)}:${i + 1}`] : [],
        ),
    );
    expect(offenders).toEqual([]);
  });

  it("no argument-less toLocaleString() on an amount", () => {
    const offenders = files.flatMap((file) =>
      readFileSync(file, "utf8")
        .split(/\r?\n/)
        .flatMap((line, i) =>
          // Dates are a separate concern (they always pass a locale or are built from `new Date`).
          /\.toLocaleString\(\)/.test(line) && !/Date/.test(line)
            ? [`${path.relative(ROOT, file)}:${i + 1}`]
            : [],
        ),
    );
    expect(offenders).toEqual([]);
  });
});
