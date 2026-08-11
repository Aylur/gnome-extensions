import eslint from "@eslint/js"
import tseslint from "typescript-eslint"
import { defineConfig } from "eslint/config"

export default defineConfig({
  extends: [eslint.configs.recommended, ...tseslint.configs.recommended],
  rules: {
    "@typescript-eslint/no-namespace": ["off"],
    "@typescript-eslint/no-unused-vars": [
      "error",
      {
        caughtErrorsIgnorePattern: "^_",
        argsIgnorePattern: "^_",
      },
    ],
  },
})
