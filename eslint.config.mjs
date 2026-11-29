import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

/**
 * Lint policy (frontend spec 048).
 *
 * ESLint stays on v9: eslint-plugin-react 7.37.x (pulled in by eslint-config-next) still calls the
 * `context.getFilename()` API that ESLint 10 removed, so ESLint 10 crashes on the first React file.
 * Revisit when eslint-plugin-react ships ESLint 10 support (the Dependabot config ignores ESLint 10 until then).
 *
 * The first lint run on this codebase found ~400 errors, almost all in legacy code. The rules below are held at
 * "warn" so CI can gate on them without a flag-day rewrite: CI runs `eslint . --max-warnings <baseline>` (see
 * package.json `lint:ci`), so the warning count can only go down. Lower the baseline whenever a cleanup lands.
 * Everything not listed here stays an error.
 */
const LEGACY_WARN = {
  // ~300 untyped API payloads, mostly in server actions and admin screens.
  "@typescript-eslint/no-explicit-any": "warn",
  // React Compiler-era rules (react-hooks v7). They flag patterns that work today but block the compiler.
  "react-hooks/set-state-in-effect": "warn",
  "react-hooks/immutability": "warn",
  "react-hooks/refs": "warn",
  "react-hooks/static-components": "warn",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      ...LEGACY_WARN,
      // Apostrophes and quotes in JSX text render identically; only `>` and `}` are real hazards.
      "react/no-unescaped-entities": ["error", { forbid: [">", "}"] }],
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // One-off Node scripts are CommonJS.
    files: ["scripts/**/*.js"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "public/**",
    "next-env.d.ts",
    "*.tsbuildinfo",
  ]),
]);

export default eslintConfig;
