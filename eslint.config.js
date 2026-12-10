/*
 * ESLint's settings: the automatic checks "npm run lint" makes on the code.
 * Why: it finds mistakes that still run, such as an unused variable or a React effect that misses a change.
 */

import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "playwright-report", "test-results"] },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // A component file that exports other things makes the page reload fully on every edit.
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      // Destructuring a field away to drop it (e.g. imagePath before export) is intentional.
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", ignoreRestSiblings: true }],
    },
  },
  {
    // Test files and configs run in Node.
    files: ["e2e/**/*.ts", "src/**/*.test.ts", "*.config.ts"],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
);
