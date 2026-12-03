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
 * The legacy warnings were cleared in spec 055, so the rules are errors. CI runs `eslint . --max-warnings 0`
 * (package.json `lint:ci`), so the remaining warning-level rules fail it too.
 */
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      // Apostrophes and quotes in JSX text render identically; only `>` and `}` are real hazards.
      "react/no-unescaped-entities": ["error", { forbid: [">", "}"] }],
      "@typescript-eslint/no-unused-vars": [
        "error",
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
