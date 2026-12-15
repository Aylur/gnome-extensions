// Formatting rules applied to the bundled output in `dist/` to make it easier to review

import stylistic from "@stylistic/eslint-plugin";
import { defineConfig } from "eslint/config";
import inlineExports from "./transforms/inline-exports.ts";

export default defineConfig(
  { ignores: ["!**/node_modules/"] },
  {
    files: ["**/dist/**/*.js"],
    plugins: {
      "@stylistic": stylistic,
      dist: { rules: { "inline-exports": inlineExports } },
    },
    rules: {
      "dist/inline-exports": "error",
      "no-var": "warn",
      "prefer-const": "warn",
      curly: ["error", "all"],
      "@stylistic/brace-style": ["error", "1tbs", { allowSingleLine: false }],
      "@stylistic/padding-line-between-statements": [
        "error",
        { blankLine: "always", prev: "import", next: "*" },
        { blankLine: "never", prev: "import", next: "import" },
        {
          blankLine: "always",
          prev: "*",
          next: ["function", "class", "export", "block-like", "return"],
        },
        {
          blankLine: "always",
          prev: [
            "function",
            "class",
            "export",
            "block-like",
            "const",
            "let",
            "var",
          ],
          next: "*",
        },
        {
          blankLine: "any",
          prev: ["const", "let", "var"],
          next: ["const", "let", "var"],
        },
        {
          blankLine: "always",
          prev: "expression",
          next: ["const", "let", "var"],
        },
        { blankLine: "always", prev: "multiline-expression", next: "*" },
        { blankLine: "always", prev: "*", next: "multiline-expression" },
        {
          blankLine: "always",
          prev: ["multiline-const", "multiline-let", "multiline-var"],
          next: "*",
        },
        {
          blankLine: "always",
          prev: "*",
          next: ["multiline-const", "multiline-let", "multiline-var"],
        },
      ],
      "@stylistic/lines-between-class-members": [
        "error",
        "always",
        { exceptAfterSingleLine: true },
      ],
      "@stylistic/lines-around-comment": [
        "error",
        {
          beforeBlockComment: true,
          beforeLineComment: true,
          allowBlockStart: true,
          allowObjectStart: true,
          allowArrayStart: true,
          allowClassStart: true,
        },
      ],
    },
  },
);
